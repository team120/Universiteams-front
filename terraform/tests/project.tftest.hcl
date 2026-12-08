# The project: built from this repository, previews behind a Vercel login, and
# analytics on, because the app ships <Analytics /> and <SpeedInsights />.

mock_provider "vercel" {}

run "project_builds_this_repository" {
  command = apply

  assert {
    condition     = vercel_project.web.framework == "nextjs" && vercel_project.web.node_version == "24.x"
    error_message = "The project must build with the Next.js preset on Node 24.x, as package.json's engines require."
  }

  assert {
    condition     = vercel_project.web.git_repository.type == "github" && vercel_project.web.git_repository.repo == "team120/Universiteams-front"
    error_message = "The project must be linked to team120/Universiteams-front, which gives each pull request a preview."
  }

  assert {
    condition     = vercel_project.web.git_repository.production_branch == "main"
    error_message = "The production branch must be main: vercel.json turns off its Git deployments, so CD is the only way to production."
  }
}

run "previews_are_protected" {
  command = apply

  assert {
    condition     = vercel_project.web.vercel_authentication.deployment_type == "standard_protection_new"
    error_message = "Previews must need a Vercel login (Standard Protection): they reach the production API."
  }

  assert {
    condition     = vercel_project.web.git_fork_protection == true
    error_message = "A pull request from a fork must wait for approval before it builds."
  }
}

run "analytics_are_on" {
  command = apply

  assert {
    condition     = vercel_project_web_analytics.web.project_id == vercel_project.web.id
    error_message = "Web Analytics must be on for the project."
  }

  assert {
    condition     = vercel_project_speed_insights.web.project_id == vercel_project.web.id
    error_message = "Speed Insights must be on for the project."
  }
}
