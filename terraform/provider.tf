# The token comes from the VERCEL_API_TOKEN environment variable: load terraform/.env, see README.
provider "vercel" {
  # Set even though the token has only this team: without it, the provider stores the project
  # with no team and then reads it back with one, and every later refresh fails with
  # "Unexpected Identity Change".
  team = local.vercel_team_id
}
