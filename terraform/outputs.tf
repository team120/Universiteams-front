output "project_id" {
  description = "Project ID: the VERCEL_PROJECT_ID variable of the GitHub production environment."
  value       = vercel_project.web.id
}

output "team_id" {
  description = "ID of the team that owns the project: the VERCEL_ORG_ID variable of the GitHub production environment."
  value       = vercel_project.web.team_id
}
