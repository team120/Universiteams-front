# www is the primary domain, because it's the API's only CORS origin, and the apex
# redirects to it.

mock_provider "vercel" {}

run "www_serves_the_app" {
  command = apply

  assert {
    condition     = vercel_project_domain.www.domain == "www.universiteams.com" && vercel_project_domain.www.redirect == null
    error_message = "www.universiteams.com must serve the app, not redirect."
  }

  assert {
    condition     = vercel_project_domain.www.git_branch == null
    error_message = "www.universiteams.com must follow production deployments, not a branch."
  }
}

run "apex_redirects_to_www" {
  command = apply

  assert {
    condition     = vercel_project_domain.apex.domain == "universiteams.com"
    error_message = "The apex must be a project domain."
  }

  assert {
    condition     = vercel_project_domain.apex.redirect == "www.universiteams.com" && vercel_project_domain.apex.redirect_status_code == 308
    error_message = "The apex must redirect to www.universiteams.com with a 308."
  }
}
