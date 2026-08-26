import type { NavLink } from '@/types/navigation';

/**
 * Single source of truth for the primary navbar links.
 * Add a route here and it automatically appears in the navbar.
 */
export const primaryNavLinks: readonly NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/todos', label: 'Todos' },
  { href: '/agent', label: 'Agent' },
];
