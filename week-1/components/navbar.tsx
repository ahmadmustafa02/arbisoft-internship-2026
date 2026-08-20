'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';

import { primaryNavLinks } from '@/lib/navigation';
import {
  clearAuthSession,
  clearCredentials,
  selectAuthUser,
} from '@/lib/store/auth-slice';
import type { AppDispatch, RootState } from '@/lib/store/store';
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
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((state: RootState) => selectAuthUser(state));

  function handleLogout(): void {
    dispatch(clearCredentials());
    clearAuthSession();
    router.push('/login');
  }

  return (
    <header className="sticky top-0 z-10 border-b border-black/10 bg-background/80 backdrop-blur dark:border-white/10">
      <nav className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-6">
        <Link href="/" className="shrink-0 text-sm font-semibold tracking-tight">
          Week 1
        </Link>
        <ul className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2">
          {primaryNavLinks.map((link) => (
            <li key={link.href}>
              <NavbarLink
                link={link}
                isActive={isActiveLink(pathname, link.href)}
              />
            </li>
          ))}
          {user ? (
            <>
              <li>
                <NavbarLink
                  link={{ href: '/applications', label: 'Applications' }}
                  isActive={isActiveLink(pathname, '/applications')}
                />
              </li>
              <li className="text-xs text-foreground/50 sm:text-sm">
                {user.email}
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-sm font-medium text-foreground/60 transition-colors hover:text-foreground"
                >
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <NavbarLink
                  link={{ href: '/login', label: 'Login' }}
                  isActive={isActiveLink(pathname, '/login')}
                />
              </li>
              <li>
                <NavbarLink
                  link={{ href: '/signup', label: 'Sign up' }}
                  isActive={isActiveLink(pathname, '/signup')}
                />
              </li>
            </>
          )}
        </ul>
      </nav>
    </header>
  );
}
