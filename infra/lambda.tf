# Build the Lambda bundle first: `pnpm build:lambda` (writes aws/dist/index.mjs).
data "archive_file" "lambda" {
  type        = "zip"
  source_dir  = "${path.module}/../aws/dist"
  output_path = "${path.module}/.build/lambda.zip"
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda" {
  name               = "${local.name_prefix}-lambda"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

# Least privilege: logs, one DynamoDB table, one S3 prefix, one SSM parameter,
# one Bedrock model.
data "aws_iam_policy_document" "lambda" {
  statement {
    sid       = "Logs"
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.lambda.arn}:*"]
  }

  statement {
    sid       = "ActivityTable"
    actions   = ["dynamodb:PutItem", "dynamodb:GetItem", "dynamodb:UpdateItem"]
    resources = [aws_dynamodb_table.activity.arn]
  }

  statement {
    sid       = "ImagesWrite"
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.images.arn}/${var.image_prefix}*"]
  }

  statement {
    sid       = "HmacSecret"
    actions   = ["ssm:GetParameter"]
    resources = [aws_ssm_parameter.lambda_hmac_secret.arn]
  }

  statement {
    sid       = "BedrockInvoke"
    actions   = ["bedrock:InvokeModel"]
    resources = ["arn:aws:bedrock:${data.aws_region.current.name}::foundation-model/${var.bedrock_model_id}"]
  }
}

resource "aws_iam_role_policy" "lambda" {
  name   = "${local.name_prefix}-lambda"
  role   = aws_iam_role.lambda.id
  policy = data.aws_iam_policy_document.lambda.json
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${local.name_prefix}-api"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "api" {
  function_name    = "${local.name_prefix}-api"
  role             = aws_iam_role.lambda.arn
  handler          = "index.handler"
  runtime          = "nodejs20.x"
  filename         = data.archive_file.lambda.output_path
  source_code_hash = data.archive_file.lambda.output_base64sha256
  timeout          = 15
  memory_size      = 256

  environment {
    variables = {
      ACTIVITY_TABLE   = aws_dynamodb_table.activity.name
      IMAGE_BUCKET     = aws_s3_bucket.images.bucket
      IMAGE_PREFIX     = var.image_prefix
      SSM_SECRET_PARAM = aws_ssm_parameter.lambda_hmac_secret.name
      BEDROCK_MODEL_ID = var.bedrock_model_id
      ALLOWED_ORIGIN   = join(",", var.cors_allowed_origins)
      NODE_OPTIONS     = "--enable-source-maps"
    }
  }

  depends_on = [
    aws_iam_role_policy.lambda,
    aws_cloudwatch_log_group.lambda,
  ]
}
