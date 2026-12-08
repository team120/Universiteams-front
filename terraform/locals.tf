locals {
  repository = "team120/Universiteams-front"

  # www is the primary domain: it's the API's only CORS origin (FRONTEND_HOST in the API repo).
  domain     = "universiteams.com"
  www_domain = "www.${local.domain}"
}
