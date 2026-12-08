variable "region" {
  description = "Primary AWS region for regional resources (S3, DynamoDB, Lambda, API Gateway)."
  type        = string
  default     = "ap-southeast-2"
}

variable "project" {
  description = "Project name, used as a resource name prefix."
  type        = string
  default     = "shareshed"
}

variable "environment" {
  description = "Environment name (dev, staging, production)."
  type        = string
  default     = "dev"
}

variable "budget_email" {
  description = "Email address that receives AWS budget alerts. Required for the budget resource."
  type        = string
  default     = ""
}

variable "monthly_budget_usd" {
  description = "Monthly budget threshold in USD; alerts fire at 50/80/100 percent."
  type        = number
  default     = 5
}

variable "bedrock_model_id" {
  description = "Bedrock model used by the AI-assist endpoint."
  type        = string
  default     = "amazon.nova-micro-v1:0"
}

variable "image_prefix" {
  description = "Object key prefix for uploaded tool images."
  type        = string
  default     = "tools/"
}

variable "cors_allowed_origins" {
  description = "Browser origins allowed to PUT presigned images to the S3 bucket."
  type        = list(string)
  default     = ["http://localhost:3000"]
}

variable "log_retention_days" {
  description = "CloudWatch log retention for the Lambda."
  type        = number
  default     = 14
}
