variable "api_url" {
  description = "Base URL of the API. Production calls it from the browser; previews reach it through the /api proxy."
  type        = string
  default     = "https://api.universiteams.com"

  validation {
    # The app appends paths such as /projects, so a query or fragment would swallow them.
    condition     = can(regex("^https://[^/?#\\s]+$", var.api_url))
    error_message = "api_url must be an https origin with no path, query, fragment or trailing slash, such as https://api.universiteams.com."
  }
}

variable "contact_email" {
  description = "Contact address shown on the Help and About pages (NEXT_PUBLIC_CONTACT)."
  type        = string
  default     = "info@universiteams.com"

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.contact_email))
    error_message = "contact_email must be an email address."
  }
}
