'use client';

import {
  BarChart3,
  ChevronDown,
  FileText,
  History,
  Images,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  Menu,
  Search,
  Settings,
  Wifi,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useSyncExternalStore, useRef, useState } from 'react';

import { useAvatarUrl } from '@/features/profile/hooks/use-avatar-url';
import { useProfile } from '@/features/profile/hooks/use-profile';
import {
  getAccessToken,
  getAccessTokenClaims,
  subscribeToAuthStorage,
} from '@/lib/auth/token-storage';
import { PROJECTS, type ProjectSlug, resolveProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';

const LAST_PROJECT_KEY = 'saat_last_project';

function getLastProject(): ProjectSlug {
  if (typeof window === 'undefined') return 'water';
  const stored = window.sessionStorage.getItem(LAST_PROJECT_KEY);
  if (stored === 'water' || stored === 'wash') return stored;
  return 'water';
}

function saveLastProject(slug: ProjectSlug): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(LAST_PROJECT_KEY, slug);
}

function getProjectSlug(pathname: string): ProjectSlug | null {
  return resolveProjectSlug(pathname.split('/')[2]);
}

function isNavActive(href: string, match: 'exact' | 'prefix', pathname: string): boolean {
  if (match === 'prefix') {
    return pathname.startsWith(href);
  }
  return pathname === href;
}

function readEmail(): string {
  const token = getAccessToken();
  if (!token) return 'admin@saat.com';
  const claims = getAccessTokenClaims(token);
  return claims?.email ?? 'admin@saat.com';
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function AvatarBadge({
  avatarUrl,
  name,
  className,
}: {
  avatarUrl: string | null;
  name: string;
  className: string;
}) {
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- private, auth-guarded image loaded as a blob object URL, not a static/remote asset next/image can optimize.
      <img src={avatarUrl} alt={name} className={cn(className, 'object-cover')} />
    );
  }

  return (
    <span className={cn('text-saat-ink grid place-items-center bg-[#E9EEF5] font-bold', className)}>
      {initialsFor(name)}
    </span>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const email = useSyncExternalStore(subscribeToAuthStorage, readEmail, () => 'admin@saat.com');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { data: profile } = useProfile();
  const avatarUrl = useAvatarUrl(profile?.hasAvatar ?? false);

  const emailLocalPart = email.split('@')[0] ?? '';
  const fallbackDisplayName =
    emailLocalPart.charAt(0).toUpperCase() + emailLocalPart.slice(1) || 'Admin';
  const displayName = profile?.fullName ?? fallbackDisplayName;

  const urlSlug = getProjectSlug(pathname);
  const isGlobalRoute = urlSlug === null;

  const slug = urlSlug ?? getLastProject();
  if (urlSlug) saveLastProject(urlSlug);

  const project = PROJECTS[slug];
  const otherSlug = slug === 'water' ? 'wash' : 'water';

  const switchHref = isGlobalRoute
    ? `/admin/${otherSlug}/dashboard`
    : pathname.startsWith(`/admin/${slug}/`)
      ? pathname.replace(`/admin/${slug}/`, `/admin/${otherSlug}/`)
      : `/admin/${otherSlug}/dashboard`;

  const navGroups = [
    {
      label: 'MAIN',
      items: [
        {
          href: `/admin/${slug}/dashboard`,
          label: 'Dashboard',
          icon: LayoutDashboard,
          match: 'exact' as const,
        },
      ],
    },
    {
      label: 'CONTENT',
      items: [
        {
          href: `/admin/${slug}/cms`,
          label: 'CMS Sections',
          icon: LayoutGrid,
          match: 'prefix' as const,
        },
        {
          href: `/admin/${slug}/media`,
          label: 'Media Library',
          icon: Images,
          match: 'prefix' as const,
        },
      ],
    },
    {
      label: 'MONITORING',
      items: [
        {
          href: `/admin/${slug}/analytics`,
          label: 'Analytics',
          icon: BarChart3,
          match: 'prefix' as const,
        },
        {
          href: `/admin/${slug}/integration-status`,
          label: 'Integration Status',
          icon: Wifi,
          match: 'prefix' as const,
        },
      ],
    },
    {
      label: 'CONFIGURATION',
      items: [
        {
          href: `/admin/${slug}/settings/site`,
          label: 'Site Settings',
          icon: Settings,
          match: 'prefix' as const,
        },
        {
          href: `/admin/${slug}/settings/seo`,
          label: 'Page SEO',
          icon: FileText,
          match: 'prefix' as const,
        },
        {
          href: `/admin/${slug}/settings/saatmenu`,
          label: 'SaatMenu Settings',
          icon: Link2,
          match: 'prefix' as const,
        },
      ],
    },
    {
      label: 'SYSTEM',
      items: [
        {
          href: '/admin/activity-logs',
          label: 'Activity Logs',
          icon: History,
          match: 'exact' as const,
        },
      ],
    },
  ];

  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="bg-saat-bg flex h-screen overflow-hidden">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          onKeyDown={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'border-saat-border flex w-[250px] shrink-0 flex-col border-r bg-white',
          'fixed inset-y-0 left-0 z-40 transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-2.5 px-3 pt-4 pb-3.5">
          <Image
            src="/image/auth/saat-logo.png"
            alt="SAAT"
            width={34}
            height={34}
            className="rounded-full"
          />
          <div>
            <div className="text-saat-ink text-[17px] font-semibold">SAAT Admin</div>
            <div className="text-saat-muted text-xs">Content Management</div>
          </div>
        </div>

        <Link
          href={switchHref}
          onClick={() => setSidebarOpen(false)}
          className="border-saat-border mx-1 mb-4 flex items-center gap-2.5 rounded-lg border bg-[#FBFCFE] px-2.5 py-2.5 transition-colors hover:bg-slate-50"
        >
          <span className="size-2.5 rounded-full" style={{ background: project.accent }} />
          <span className="min-w-0 flex-1">
            <span className="text-saat-ink block text-sm font-semibold">{project.label}</span>
            <span className="text-saat-muted block text-xs">{project.shortLabel} Workspace</span>
          </span>
          <ChevronDown className="text-saat-muted size-4 shrink-0" />
        </Link>

        <nav className="min-h-0 flex-1 overflow-y-auto pb-2">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 pt-2 pb-1 text-[10px] font-extrabold tracking-[0.08em] text-[#9AA5B4]">
                {group.label}
              </div>

              {group.items.map((item) => {
                const active = isNavActive(item.href, item.match, pathname);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      'mx-1 flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors',
                      active
                        ? 'text-saat-blue bg-[#EAF2FF] font-bold'
                        : 'text-[#4F5D73] hover:bg-slate-100',
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <Link
          href="/admin/profile"
          onClick={() => setSidebarOpen(false)}
          className="border-saat-border flex items-center gap-2.5 border-t px-3 pt-3.5 pb-1"
        >
          <AvatarBadge
            avatarUrl={avatarUrl}
            name={displayName}
            className="size-8 shrink-0 rounded-full text-xs"
          />
          <span className="min-w-0">
            <span className="text-saat-ink block truncate text-xs font-semibold">
              {displayName}
            </span>
            <span className="text-saat-muted block truncate text-[10px]">{email}</span>
          </span>
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-saat-border flex h-[66px] shrink-0 items-center gap-4 border-b bg-white px-[22px]">
          <button
            type="button"
            className="text-saat-muted hover:text-saat-ink transition-colors lg:hidden"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <Menu className="size-5" />
          </button>

          <button
            type="button"
            className="border-saat-border hidden h-9 w-[390px] items-center rounded-lg border bg-[#F9FAFB] px-3 text-xs text-[#7C8798] md:flex"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="mr-2 size-4" />
            Search SAAT Admin...
            <span className="border-saat-border text-saat-muted ml-auto rounded border bg-white px-1.5 py-0.5 text-[10px]">
              Ctrl K
            </span>
          </button>

          <div className="flex-1" />

          <Link href="/admin/profile" className="flex items-center gap-2 text-xs">
            <AvatarBadge
              avatarUrl={avatarUrl}
              name={displayName}
              className="size-8 rounded-full text-xs"
            />
            <span className="hidden sm:block">
              <span className="text-saat-ink block font-semibold">{displayName}</span>
              <span className="text-saat-muted block text-[10px]">Administrator</span>
            </span>
            <ChevronDown className="text-saat-muted size-4" />
          </Link>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-[27px_28px_36px]">{children}</main>
      </div>

      {searchOpen && <SearchDialog slug={slug} onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

const SEARCHABLE_PAGES = [
  { label: 'Dashboard', path: 'dashboard' },
  { label: 'CMS Sections', path: 'cms' },
  { label: 'Media Library', path: 'media' },
  { label: 'Site Settings', path: 'settings/site' },
  { label: 'Page SEO', path: 'settings/seo' },
  { label: 'SaatMenu Settings', path: 'settings/saatmenu' },
  { label: 'Analytics', path: 'analytics' },
  { label: 'Integration Status', path: 'integration-status' },
];

function SearchDialog({ slug, onClose }: { slug: string; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filtered = SEARCHABLE_PAGES.filter((page) =>
    page.label.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    inputRef.current?.focus();

    return () => {
      dialog.close();
    };
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      onClose();
      return;
    }

    if (e.key === 'Tab') {
      const focusable = dialogRef.current?.querySelectorAll(
        'input, a[href], button:not([disabled])',
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        (last as HTMLElement).focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        (first as HTMLElement).focus();
      }
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const links = listRef.current?.querySelectorAll('a');
      if (!links || links.length === 0) return;

      const currentIndex = Array.from(links).findIndex((el) => el === document.activeElement);

      let nextIndex: number;
      if (e.key === 'ArrowDown') {
        nextIndex = currentIndex < links.length - 1 ? currentIndex + 1 : 0;
      } else {
        nextIndex = currentIndex > 0 ? currentIndex - 1 : links.length - 1;
      }

      (links[nextIndex] as HTMLElement).focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="border-saat-border fixed top-[15vh] m-0 w-full max-w-lg rounded-xl border bg-transparent p-0 shadow-2xl backdrop:bg-black/40"
    >
      <div className="rounded-xl bg-white" onKeyDown={handleKeyDown}>
        <div className="border-saat-border flex items-center gap-3 border-b px-4 py-3">
          <Search className="text-saat-muted size-4 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search pages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="text-saat-ink placeholder:text-saat-muted flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="border-saat-border text-saat-muted rounded border bg-[#F9FAFB] px-1.5 py-0.5 text-[10px]">
            Esc
          </kbd>
        </div>

        <ul ref={listRef} className="max-h-64 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="text-saat-muted px-3 py-6 text-center text-xs">No pages found.</li>
          ) : (
            filtered.map((page, i) => (
              <li key={page.path}>
                <Link
                  href={`/admin/${slug}/${page.path}`}
                  onClick={onClose}
                  tabIndex={i === 0 ? 0 : -1}
                  className="text-saat-ink flex items-center rounded-lg px-3 py-2 text-sm transition-colors hover:bg-slate-100 focus:bg-slate-100 focus:outline-none"
                >
                  {page.label}
                </Link>
              </li>
            ))
          )}
        </ul>
      </div>
    </dialog>
  );
}
