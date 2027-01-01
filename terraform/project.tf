resource "vercel_project" "web" {
  name      = "universiteams"
  framework = "nextjs"
  # Matches "engines" in package.json.
  node_version = "24.x"

  # The Git integration builds a preview for each pull request. vercel.json turns off its
  # deployments of main: production deploys only from release tags (.github/workflows/cd.yml).
  git_repository = {
    type              = "github"
    repo              = local.repository
    production_branch = "main"
  }

  # A pull request from a fork waits for the account owner's approval before it builds.
  git_fork_protection = true

  # Previews need a Vercel login; the production domains stay public. Hobby has one member,
  # so only the account owner can open previews.
  vercel_authentication = {
    deployment_type = "standard_protection_new"
  }
}

# Collects what <Analytics /> sends (src/app/providers.tsx). Speed Insights isn't here: Vercel's API
# only turns it on for Pro and Enterprise ("payment_required" on Hobby).
resource "vercel_project_web_analytics" "web" {
  project_id = vercel_project.web.id
}
