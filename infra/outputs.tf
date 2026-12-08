output "images_bucket" {
  description = "S3 bucket that stores tool images."
  value       = aws_s3_bucket.images.bucket
}

output "cloudfront_domain" {
  description = "CloudFront domain that serves the images over HTTPS."
  value       = aws_cloudfront_distribution.images.domain_name
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution id (for invalidations)."
  value       = aws_cloudfront_distribution.images.id
}

output "activity_table" {
  description = "DynamoDB table for automation activity and idempotency keys."
  value       = aws_dynamodb_table.activity.name
}

output "api_endpoint" {
  description = "Base URL of the HTTP API. POST /ai/assist, /images/presign, /activity."
  value       = aws_apigatewayv2_api.http.api_endpoint
}

output "lambda_function_name" {
  description = "Name of the Lambda function."
  value       = aws_lambda_function.api.function_name
}

output "lambda_hmac_secret" {
  description = "Shared HMAC secret; set it on Convex as SHARESHED_LAMBDA_SECRET."
  value       = random_password.lambda_hmac_secret.result
  sensitive   = true
}
