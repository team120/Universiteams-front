# Production calls the API directly. Previews call /api on their own host, which
# next.config.js forwards to the API, so their login cookies are first-party.

mock_provider "vercel" {}

run "production_calls_the_api_directly" {
  command = apply

  assert {
    condition = {
      for variable in vercel_project_environment_variables.web.variables :
      variable.key => nonsensitive(variable.value) if contains(variable.target, "production")
      } == {
      NEXT_PUBLIC_BACKEND_HOST = "https://api.universiteams.com"
      NEXT_PUBLIC_CONTACT      = "info@universiteams.com"
      NEXT_PUBLIC_SITE_URL     = "https://www.universiteams.com"
    }
    error_message = "Production must get exactly NEXT_PUBLIC_BACKEND_HOST (the API), NEXT_PUBLIC_CONTACT and NEXT_PUBLIC_SITE_URL (www); BACKEND_PROXY_TARGET must stay unset."
  }
}

run "previews_proxy_the_api" {
  command = apply

  assert {
    condition = {
      for variable in vercel_project_environment_variables.web.variables :
      variable.key => nonsensitive(variable.value) if contains(variable.target, "preview")
      } == {
      NEXT_PUBLIC_BACKEND_HOST = "/api"
      BACKEND_PROXY_TARGET     = "https://api.universiteams.com"
      NEXT_PUBLIC_CONTACT      = "info@universiteams.com"
    }
    error_message = "Previews must call /api and proxy it to the API through BACKEND_PROXY_TARGET."
  }
}

run "each_variable_has_one_target_and_none_is_sensitive" {
  command = apply

  assert {
    condition     = alltrue([for variable in vercel_project_environment_variables.web.variables : length(variable.target) == 1 && contains(["production", "preview"], one(variable.target))])
    error_message = "Each variable must target exactly production or preview."
  }

  assert {
    condition     = alltrue([for variable in vercel_project_environment_variables.web.variables : variable.sensitive == false])
    error_message = "No variable is secret: NEXT_PUBLIC_* values ship to the browser, and sensitive ones can't be read back."
  }
}

run "api_url_follows_the_variable" {
  command = apply

  variables {
    api_url = "https://qa-api.universiteams.com"
  }

  assert {
    condition = toset([
      for variable in vercel_project_environment_variables.web.variables :
      "${one(variable.target)} ${variable.key}" if nonsensitive(variable.value) == "https://qa-api.universiteams.com"
      ]) == toset([
      "production NEXT_PUBLIC_BACKEND_HOST",
      "preview BACKEND_PROXY_TARGET",
    ])
    error_message = "api_url must set production's NEXT_PUBLIC_BACKEND_HOST and the previews' BACKEND_PROXY_TARGET."
  }
}

run "api_url_must_be_an_https_origin" {
  command = plan

  variables {
    api_url = "http://api.universiteams.com"
  }

  expect_failures = [var.api_url]
}

run "api_url_must_not_end_in_a_slash" {
  command = plan

  variables {
    api_url = "https://api.universiteams.com/"
  }

  expect_failures = [var.api_url]
}

run "api_url_must_not_have_a_query" {
  command = plan

  variables {
    api_url = "https://api.universiteams.com?region=qa"
  }

  expect_failures = [var.api_url]
}

run "api_url_must_not_have_a_fragment" {
  command = plan

  variables {
    api_url = "https://api.universiteams.com#qa"
  }

  expect_failures = [var.api_url]
}

run "contact_email_must_be_an_address" {
  command = plan

  variables {
    contact_email = "universiteams"
  }

  expect_failures = [var.contact_email]
}

run "the_interest_form_reaches_production_and_previews" {
  command = apply

  variables {
    interest_form_url = "https://docs.google.com/forms/d/e/x/viewform?entry.1=PROJECT_CODE"
  }

  assert {
    condition = toset([
      for variable in vercel_project_environment_variables.web.variables :
      one(variable.target) if variable.key == "NEXT_PUBLIC_INTEREST_FORM_URL" && nonsensitive(variable.value) == var.interest_form_url
    ]) == toset(["production", "preview"])
    error_message = "Production and previews must get NEXT_PUBLIC_INTEREST_FORM_URL when there is a form."
  }
}

run "interest_form_url_must_have_the_code" {
  command = plan

  variables {
    interest_form_url = "https://docs.google.com/forms/d/e/x/viewform"
  }

  expect_failures = [var.interest_form_url]
}
