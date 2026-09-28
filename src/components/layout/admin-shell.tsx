'use client';

import {
  BarChart3,
  ChevronDown,
  Clock,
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
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useSyncExternalStore, useRef, useState } from 'react';

import { useAvatarUrl } from '@/features/profile/hooks/use-avatar-url';
import { useProfile } from '@/features/profile/hooks/use-profile';
import {
  getAccessToken,
  getAccessTokenClaims,
  subscribeToAuthStorage,
} from '@/lib/auth/token-storage';
import { PROJECTS, type ProjectSlug, resolveProjectSlug } from '@/lib/projects';
import { cn } from '@/lib/utils';
import {
  addRecentSearch,
  getRecentSearches,
  removeRecentSearch,
} from '@/lib/search/recent-searches';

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
  const router = useRouter();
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
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => getRecentSearches());
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchListRef = useRef<HTMLUListElement>(null);

  const trimmedSearchQuery = searchQuery.trim();
  const showRecentSearches = trimmedSearchQuery === '' && recentSearches.length > 0;

  const filteredSearchPages = useMemo(
    () =>
      trimmedSearchQuery === ''
        ? []
        : SEARCHABLE_PAGES.filter((page) =>
            page.label.toLowerCase().includes(trimmedSearchQuery.toLowerCase()),
          ),
    [trimmedSearchQuery],
  );

  const searchResultItems: SearchResultItem[] = showRecentSearches
    ? recentSearches.map((entry) => ({ type: 'recent', query: entry }))
    : filteredSearchPages.map((page) => ({ type: 'page', ...page }));

  const activeSearchIndex =
    searchResultItems.length === 0 ? -1 : Math.min(highlightedIndex, searchResultItems.length - 1);

  // Ctrl+K focuses the one real search input — focusing it is itself what
  // opens the dropdown (via the input's own onFocus), rather than toggling a
  // separate dialog with its own input.
  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  function closeSearch(): void {
    setSearchOpen(false);
    setSearchQuery('');
    searchInputRef.current?.blur();
  }

  function activateSearchPage(page: { label: string; path: string }): void {
    // Only a query that actually led to picking a result is worth
    // remembering — never recorded on every keystroke, and never for a
    // query with zero matches (that state can't reach this function at all,
    // since a page can only be activated if it was a visible result).
    setRecentSearches(addRecentSearch(trimmedSearchQuery));
    router.push(`/admin/${slug}/${page.path}`);
    closeSearch();
  }

  function activateRecentSearch(recentQuery: string): void {
    setSearchQuery(recentQuery);
    // Highlight the top suggestion of the newly-populated list, the same as
    // a fresh keystroke would — reset directly in this handler (and the
    // input's onChange below) rather than via an effect watching the query,
    // so it can't trigger a cascading extra render.
    setHighlightedIndex(0);
    searchInputRef.current?.focus();
  }

  function activateSearchItem(item: SearchResultItem): void {
    if (item.type === 'page') {
      activateSearchPage(item);
    } else {
      activateRecentSearch(item.query);
    }
  }

  function handleRemoveRecentSearch(recentQuery: string): void {
    setRecentSearches(removeRecentSearch(recentQuery));
  }

  function handleSearchKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      closeSearch();
      return;
    }

    if (!searchOpen) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (searchResultItems.length === 0) return;

      const current = activeSearchIndex === -1 ? 0 : activeSearchIndex;
      const nextIndex =
        e.key === 'ArrowDown'
          ? (current + 1) % searchResultItems.length
          : (current - 1 + searchResultItems.length) % searchResultItems.length;

      setHighlightedIndex(nextIndex);

      // Moves real DOM focus along with the highlight, matching the focus
      // movement an anchor-based implementation would give for free — done
      // here (on the key press itself) rather than in an effect keyed on
      // the highlighted index, since that would also fire while typing
      // resets the highlight back to 0 and would yank focus out of the
      // input on every keystroke.
      const node =
        searchListRef.current?.querySelectorAll<HTMLElement>('[data-result-item]')[nextIndex];
      node?.focus();
      return;
    }

    if (e.key === 'Enter') {
      // Only intercept Enter when it originated on the search input or a
      // result item itself — other focusable controls in the panel (like a
      // recent search's "Remove" button) must keep their own native
      // Enter-activates-click behavior instead of this handler hijacking it
      // to activate whatever is highlighted.
      const target = e.target as HTMLElement;
      if (target !== searchInputRef.current && !target.hasAttribute('data-result-item')) return;

      // No submit step — Enter simply activates whatever is currently
      // highlighted (defaulting to the first suggestion), the same as
      // clicking it. Preventing default here also suppresses the focused
      // result button's own native Enter-activates-click behavior, so a
      // single Enter press can't double-activate.
      e.preventDefault();
      const item = activeSearchIndex === -1 ? undefined : searchResultItems[activeSearchIndex];
      if (item) activateSearchItem(item);
    }
  }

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

          <div className="relative" data-testid="search-container" onKeyDown={handleSearchKeyDown}>
            <div className="border-saat-border relative z-50 flex h-9 w-[150px] items-center rounded-lg border bg-[#F9FAFB] px-3 text-xs text-[#7C8798] sm:w-[390px]">
              <Search className="mr-2 size-4 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search SAAT Admin..."
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                  setSearchOpen(true);
                }}
                className="text-saat-ink placeholder:text-saat-muted flex-1 bg-transparent outline-none"
              />
              <kbd className="border-saat-border text-saat-muted ml-auto hidden rounded border bg-white px-1.5 py-0.5 text-[10px] sm:inline-block">
                {searchOpen ? 'Esc' : 'Ctrl K'}
              </kbd>
            </div>

            {searchOpen && (
              <>
                {/* Full-viewport but invisible — only here so a click
                    anywhere outside the panel closes it, not to dim the
                    page. The panel itself is anchored under the search box,
                    not centered on this. */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={closeSearch}
                  aria-hidden="true"
                  data-testid="search-backdrop"
                />

                <div
                  data-testid="search-results-panel"
                  className="border-saat-border absolute top-full left-0 z-50 mt-2 w-[calc(100vw-3.5rem)] max-w-[390px] overflow-hidden rounded-2xl border bg-white shadow-2xl"
                >
                  <div className="max-h-80 overflow-y-auto p-2">
                    {searchResultItems.length === 0 ? (
                      <p className="text-saat-muted px-3 py-8 text-center text-xs">
                        No pages found.
                      </p>
                    ) : (
                      <ul ref={searchListRef}>
                        {searchResultItems.map((item, index) => {
                          const highlighted = index === activeSearchIndex;

                          if (item.type === 'recent') {
                            return (
                              <li key={`recent-${item.query}`} className="group relative">
                                <button
                                  type="button"
                                  data-result-item
                                  onClick={() => activateSearchItem(item)}
                                  onMouseEnter={() => setHighlightedIndex(index)}
                                  onFocus={() => setHighlightedIndex(index)}
                                  className={cn(
                                    'flex w-full items-center gap-3 rounded-lg py-2.5 pr-9 pl-3 text-left text-sm transition-colors',
                                    highlighted ? 'bg-slate-100' : 'hover:bg-slate-50',
                                  )}
                                >
                                  <Clock className="text-saat-muted size-4 shrink-0" />
                                  <span className="text-saat-ink flex-1 truncate">
                                    {item.query}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveRecentSearch(item.query);
                                  }}
                                  aria-label={`Remove "${item.query}" from recent searches`}
                                  className="text-saat-muted hover:text-saat-ink absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-slate-200"
                                >
                                  <X className="size-3.5" />
                                </button>
                              </li>
                            );
                          }

                          return (
                            <li key={item.path}>
                              <button
                                type="button"
                                data-result-item
                                onClick={() => activateSearchItem(item)}
                                onMouseEnter={() => setHighlightedIndex(index)}
                                onFocus={() => setHighlightedIndex(index)}
                                className={cn(
                                  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                                  highlighted ? 'bg-slate-100' : 'hover:bg-slate-50',
                                )}
                              >
                                <Search className="text-saat-muted size-4 shrink-0" />
                                <span className="text-saat-ink flex-1 truncate">{item.label}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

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
    </div>
  );
}

const SEARCHABLE_PAGES: { label: string; path: string }[] = [
  { label: 'Dashboard', path: 'dashboard' },
  { label: 'CMS Sections', path: 'cms' },
  { label: 'Media Library', path: 'media' },
  { label: 'Site Settings', path: 'settings/site' },
  { label: 'Page SEO', path: 'settings/seo' },
  { label: 'SaatMenu Settings', path: 'settings/saatmenu' },
  { label: 'Analytics', path: 'analytics' },
  { label: 'Integration Status', path: 'integration-status' },
];

type SearchResultItem =
  { type: 'recent'; query: string } | { type: 'page'; label: string; path: string };
