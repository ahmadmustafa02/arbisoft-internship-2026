'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { primaryNavLinks } from '@/lib/navigation';
import type { NavLink } from '@/types/navigation';

/**
 * A route is "active" if it's an exact match, or — for the home link only —
 * if we're at the root. This avoids "/" matching every other route via
 * naive `startsWith` checks.
 */
function isActiveLink(pathname: string, href: string): boolean {
  if (href === '/') {
    return pathname === '/';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface NavbarLinkProps {
  link: NavLink;
  isActive: boolean;
}

function NavbarLink({ link, isActive }: NavbarLinkProps) {
  return (
    <Link
      href={link.href}
      aria-current={isActive ? 'page' : undefined}
      className={`text-sm font-medium transition-colors hover:text-foreground ${
        isActive ? 'text-foreground' : 'text-foreground/60'
      }`}
    >
      {link.label}
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-10 border-b border-black/10 bg-background/80 backdrop-blur dark:border-white/10">
      <nav className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-6">
        <Link href="/" className="text-sm font-semibold tracking-tight">
          Week 1
        </Link>
        <ul className="flex items-center gap-6">
          {primaryNavLinks.map((link) => (
            <li key={link.href}>
              <NavbarLink
                link={link}
                isActive={isActiveLink(pathname, link.href)}
              />
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
