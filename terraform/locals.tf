locals {
  repository = "team120/Universiteams-front"

  # The Hobby team that owns the project (Vercel → Settings → General). An ID, not a secret.
  vercel_team_id = "team_JrDXgmJtvwAz51VN0a0g9W85"

  # www is the primary domain: it's the API's only CORS origin (FRONTEND_HOST in the API repo).
  domain     = "universiteams.com"
  www_domain = "www.${local.domain}"
}
