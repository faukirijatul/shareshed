# Infrastructure (Terraform) — ShareShed AWS layer

Provisions the optional AWS layer: S3 + CloudFront for tool images, a Lambda +
HTTP API for the AI-assist / image-presign / activity endpoints, DynamoDB for
automation activity and idempotency, SSM for the shared secret, CloudWatch logs
and alarms, and a monthly budget alert.

Everything stays on the AWS free tier. **Never provision a NAT Gateway or an RDS
instance** for this project.

## Prerequisites

- Terraform >= 1.6
- An AWS account and credentials in the environment
  (`AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`, or an SSO profile:
  `export AWS_PROFILE=...`)
- Node.js 22+ and pnpm (to build the Lambda bundle)

## Layout

| File | Contents |
|---|---|
| `versions.tf` | Terraform and provider versions, backend |
| `variables.tf` | Inputs and defaults |
| `main.tf` | Provider, tags, data sources |
| `s3.tf` | Private image bucket, encryption, CORS, CloudFront read policy |
| `cloudfront.tf` | CloudFront distribution with Origin Access Control |
| `dynamodb.tf` | `activity` table (`pk` + `sk`, TTL) |
| `ssm.tf` | Generated HMAC secret (SecureString) |
| `lambda.tf` | Lambda function, IAM role/policy, log group |
| `apigateway.tf` | HTTP API, routes, Lambda permission |
| `observability.tf` | SNS topic + CloudWatch alarms |
| `budget.tf` | Monthly cost budget with alerts |
| `outputs.tf` | Bucket, CloudFront domain, API endpoint, secret |

## Usage

```bash
# 1. Build the Lambda bundle (required before plan/apply)
pnpm build:lambda

# 2. Configure variables
cd infra
cp terraform.tfvars.example terraform.tfvars   # set budget_email and cors origins

# 3. Init, review, apply
terraform init
terraform fmt -recursive
terraform validate
terraform plan
terraform apply
```

## After apply

```bash
# Wire the generated secret into Convex (server-side HMAC between Convex and the Lambda)
npx convex env set SHARESHED_LAMBDA_SECRET "$(terraform output -raw lambda_hmac_secret)"
npx convex env set SHARESHED_AWS_API_URL "$(terraform output -raw api_endpoint)"

# Optional: enable the Bedrock model in the console (Model access) first
```

Images are served from `https://<cloudfront_domain>/<imagePrefix><key>`.

## Endpoints (all HMAC-protected, called by Convex actions)

| Method | Path | Purpose |
|---|---|---|
| POST | `/ai/assist` | Suggest a category and draft a description (Bedrock) |
| POST | `/images/presign` | Presigned S3 PUT URL for a tool image |
| POST | `/activity` | Idempotent write of automation activity |

The HMAC scheme matches [../docs/AUTOMATION.md](../docs/AUTOMATION.md) §5.

## Cost notes

- On-demand DynamoDB, S3, CloudFront (PriceClass_100), Lambda, and HTTP API all
  have free-tier allowances; a Lambda + HTTP API traffic pattern stays at $0.
- Bedrock usage is billed per request (cents at this scale).
- The budget alert emails you at 50/80/100 percent of `monthly_budget_usd`.
