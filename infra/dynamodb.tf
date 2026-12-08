# Automation activity + idempotency keys. Writes with the same pk + sk
# overwrite instead of duplicating, so retries are naturally idempotent.
# See docs/DATABASE.md section 3.
resource "aws_dynamodb_table" "activity" {
  name         = "${local.name_prefix}-activity"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"
  range_key    = "sk"

  attribute {
    name = "pk"
    type = "S"
  }

  attribute {
    name = "sk"
    type = "S"
  }

  ttl {
    attribute_name = "ttl"
    enabled        = true
  }

  server_side_encryption {
    enabled = true
  }

  point_in_time_recovery {
    enabled = false
  }
}
