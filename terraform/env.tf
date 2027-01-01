locals {
  # NEXT_PUBLIC_* values are inlined at build time: a change reaches production with the next
  # release (or a CD rerun), and a preview with its next push.
  #
  # Without a form, the variable isn't created and scraped projects have no "Me interesa" button.
  interest_form = var.interest_form_url == "" ? {} : { NEXT_PUBLIC_INTEREST_FORM_URL = var.interest_form_url }
  environment_variables = {
    # The browser calls the API directly: www and api are the same site, so the cookies work.
    production = merge({
      NEXT_PUBLIC_BACKEND_HOST = var.api_url
      NEXT_PUBLIC_CONTACT      = var.contact_email
      NEXT_PUBLIC_SITE_URL     = "https://${local.www_domain}"
    }, local.interest_form)
    # A *.vercel.app host is another site than the API, so CORS and Safari would block direct
    # calls. Previews call /api on their own host instead, and the rewrite in next.config.js
    # forwards it to the API, so the login cookies belong to the preview's host.
    preview = merge({
      NEXT_PUBLIC_BACKEND_HOST = "/api"
      BACKEND_PROXY_TARGET     = var.api_url
      NEXT_PUBLIC_CONTACT      = var.contact_email
    }, local.interest_form)
  }
}

resource "vercel_project_environment_variables" "web" {
  project_id = vercel_project.web.id

  variables = flatten([
    for target, variables in local.environment_variables : [
      for key, value in variables : {
        key    = key
        value  = value
        target = [target]
        # None is secret: NEXT_PUBLIC_* values ship to the browser.
        sensitive = false
        comment   = "Managed by Terraform (terraform/env.tf)"
      }
    ]
  ])
}
