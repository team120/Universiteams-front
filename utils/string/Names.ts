// Two letters for an initials avatar: the first of the first name and of the last name
const initials = (firstName: string, lastName: string): string =>
  `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()

const Names = { initials }
export default Names
