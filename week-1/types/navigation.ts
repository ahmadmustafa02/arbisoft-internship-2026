/**
 * A single entry in the site's primary navigation.
 */
export interface NavLink {
  /** Route path, e.g. "/about". Must match a real app route. */
  href: string;
  /** Text shown in the navbar. */
  label: string;
}
