terraform {
  # 1.12 added the native `oci` backend.
  required_version = ">= 1.12"

  required_providers {
    vercel = {
      source  = "vercel/vercel"
      version = "~> 5.30"
    }
  }

  # Partial configuration: copy backend.hcl.example to backend.hcl and run
  # `terraform init -backend-config=backend.hcl`.
  backend "oci" {}
}
