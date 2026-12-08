# Production deployments get both domains. The DNS records that point them at Vercel are
# set outside Terraform, from the values on Vercel's domain card (see README).

resource "vercel_project_domain" "www" {
  project_id = vercel_project.web.id
  domain     = local.www_domain
}

# A permanent redirect that keeps the method, so the app has a single origin.
resource "vercel_project_domain" "apex" {
  project_id = vercel_project.web.id
  domain     = local.domain

  redirect             = vercel_project_domain.www.domain
  redirect_status_code = 308
}
