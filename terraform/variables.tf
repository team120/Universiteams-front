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

variable "interest_form_url" {
  description = "Form that \"Me interesa\" opens on scraped projects, with PROJECT_CODE in place of the project's code (NEXT_PUBLIC_INTEREST_FORM_URL). Empty: no button."
  type        = string
  default     = ""

  validation {
    condition     = var.interest_form_url == "" || can(regex("^https://\\S*PROJECT_CODE", var.interest_form_url))
    error_message = "interest_form_url must be an https:// link that contains PROJECT_CODE."
  }
}
