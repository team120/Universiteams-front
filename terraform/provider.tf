# The token comes from the VERCEL_API_TOKEN environment variable: load terraform/.env, see README.
# Without a team, resources go to the token's own account: the Hobby team.
provider "vercel" {}
