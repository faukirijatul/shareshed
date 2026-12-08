# The shared HMAC secret between Convex and the Lambda is generated here and
# stored as a SecureString. Read the value with:
#   terraform output -raw lambda_hmac_secret
# then set it on Convex: npx convex env set SHARESHED_LAMBDA_SECRET <value>
resource "random_password" "lambda_hmac_secret" {
  length  = 48
  special = false
}

resource "aws_ssm_parameter" "lambda_hmac_secret" {
  name        = "/${var.project}/${var.environment}/lambda_hmac_secret"
  description = "HMAC secret shared between Convex and the AI/image Lambda"
  type        = "SecureString"
  value       = random_password.lambda_hmac_secret.result
}
