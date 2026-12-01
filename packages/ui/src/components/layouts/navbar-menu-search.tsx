"use client";

// React
import React, { useCallback, useEffect, useRef, useState } from "react";

// Next.js
import { useRouter } from "next/navigation";

// 3rd party
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CornerDownLeftIcon,
  DeleteIcon,
  History,
  Search,
  type LucideIcon,
} from "lucide-react";

// Hooks
import { useIsMobile } from "@workspace/ui/hooks/use-mobile";
import { useMounted } from "@workspace/ui/hooks/use-mounted";

// Utils
import { cn } from "@workspace/ui/lib/utils";
import logger from "@workspace/utils/logger";
import { errorLogFields } from "@workspace/utils/problem";

// Types
import type { SidebarMenu } from "@workspace/ui/components/layouts/global-sidebar";

// Components
import { Command, CommandGroup, CommandItem, CommandList } from "@workspace/ui/components/command";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@workspace/ui/components/input-group";

type MenuHit = { label: string; icon?: LucideIcon; path: string; heading: string | false };

export interface NavbarMenuSearchLabels {
  placeholder: string;
  clear: string;
  hints: string;
  recentSearch: string;
  menus: string;
  noResult: string;
  navigateHint: string;
  selectHint: string;
  closeHint: string;
}

interface NavbarMenuSearchProps {
  menus: (SidebarMenu | false)[];
  labels: NavbarMenuSearchLabels;
}

const RECENT_SEARCH_COOKIE = "global_search_recent";
const RECENT_SEARCH_MAX_AGE_SECONDS = 60 * 60;
const RECENT_SEARCH_MAX = 3;

export function NavbarMenuSearch({ menus, labels }: NavbarMenuSearchProps) {
  const isMobile = useIsMobile();
  const mounted = useMounted();
  const router = useRouter();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [recentPaths, setRecentPaths] = useState<string[]>([]);

  const query = searchValue.trim();
  const menuItems = flattenMenus(menus);
  const menuHits = query ? matchMenus(menuItems, query) : [];
  const recentHits = recentPaths.flatMap((path) => menuItems.filter((item) => item.path === path));

  const openSearch = useCallback(() => {
    if (isMobile) setShowOverlay(true);
    else setIsPopupVisible(true);
    window.setTimeout(() => searchInput.current?.focus(), 50);
  }, [isMobile]);

  const closeSearch = useCallback(() => {
    if (isMobile) setShowOverlay(false);
    else setIsPopupVisible(false);
    setSearchValue("");
    searchInput.current?.blur();
  }, [isMobile]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeSearch();
        return;
      }
      const target = event.target as HTMLElement;
      if (target.isContentEditable || target.closest("input, textarea, select")) return;

      const isK = event.code === "KeyK" || event.key.toLowerCase() === "k";
      const isSlash = event.key === "/" || (event.code === "Slash" && !event.shiftKey);
      const withModifier = event.ctrlKey || event.metaKey;
      if ((withModifier && (isK || isSlash)) || (!withModifier && !event.altKey && isSlash)) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeSearch, openSearch]);

  useEffect(() => {
    function onMouseDown(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) closeSearch();
    }
    document.addEventListener("mousedown", onMouseDown, true);
    return () => document.removeEventListener("mousedown", onMouseDown, true);
  }, [closeSearch]);

  function handleSelectMenu(path: string) {
    const updated = [path, ...recentPaths.filter((recent) => recent !== path)].slice(0, RECENT_SEARCH_MAX);
    setRecentPaths(updated);
    writeRecentPaths(updated);
    router.push(path);
    closeSearch();
  }

  if (!mounted || (isMobile && !showOverlay)) return null;

  const popupOpen = isMobile ? showOverlay : isPopupVisible;

  return (
    <div
      className={cn(
        isMobile ? "fixed inset-0 z-50 size-full bg-black/50 p-5" : "flex w-full items-center justify-center",
      )}
    >
      <div
        ref={wrapperRef}
        className={cn("max-w-180 h-8 w-full", isMobile && "w-5/6! absolute left-1/2 top-24 -translate-x-1/2")}
      >
        <Command shouldFilter={false} role="search" className="relative overflow-visible rounded-md bg-transparent p-0">
          <InputGroup className="bg-background">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchInput}
              value={searchValue}
              placeholder={labels.placeholder}
              aria-label={labels.placeholder}
              aria-expanded={popupOpen}
              onFocus={() => {
                setRecentPaths(readRecentPaths());
                if (!isMobile) setIsPopupVisible(true);
              }}
              onChange={(event) => setSearchValue(event.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label={labels.clear}
                className={searchValue ? "text-foreground hover:text-primary" : "text-muted-foreground"}
                onClick={() => {
                  setSearchValue("");
                  openSearch();
                }}
              >
                <DeleteIcon />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>

          <div
            className={cn(
              "bg-popover text-popover-foreground absolute top-10 w-full rounded-md border shadow-lg transition-all",
              popupOpen ? "visible scale-100 opacity-100" : "pointer-events-none invisible scale-95 opacity-0",
            )}
          >
            <CommandList className="max-h-96">
              {!query && (
                <CommandGroup>
                  <CommandItem disabled>
                    <p className="whitespace-pre-line italic">{labels.hints}</p>
                  </CommandItem>
                </CommandGroup>
              )}

              {!query && recentHits.length > 0 && (
                <CommandGroup heading={labels.recentSearch}>
                  {recentHits.map((hit) => (
                    <CommandItem key={hit.path} value={`recent:${hit.path}`} onSelect={() => handleSelectMenu(hit.path)}>
                      <MenuRow hit={hit} query="" icon={<History />} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {menuHits.length > 0 && (
                <CommandGroup heading={labels.menus}>
                  {menuHits.map((hit) => (
                    <CommandItem key={hit.path} value={`menu:${hit.path}`} onSelect={() => handleSelectMenu(hit.path)}>
                      <MenuRow hit={hit} query={query} icon={hit.icon && <hit.icon />} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {query && menuHits.length === 0 && (
                <CommandGroup>
                  <CommandItem disabled className="justify-center">
                    {labels.noResult}
                  </CommandItem>
                </CommandGroup>
              )}

              <CommandGroup>
                <CommandItem disabled className="opacity-100! gap-4">
                  <span className="flex items-center gap-1">
                    <Key>
                      <ArrowUpIcon />
                    </Key>
                    <Key>
                      <ArrowDownIcon />
                    </Key>
                    {labels.navigateHint}
                  </span>
                  <span className="flex items-center gap-1">
                    <Key>
                      <CornerDownLeftIcon />
                    </Key>
                    {labels.selectHint}
                  </span>
                  <span className="flex items-center gap-1">
                    <Key>esc</Key>
                    {labels.closeHint}
                  </span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </div>
        </Command>
      </div>
    </div>
  );
}

function MenuRow({ hit, query, icon }: { hit: MenuHit; query: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      {icon}
      <div>
        <p>{highlightMatch(hit.label, query)}</p>
        {hit.heading && <span className="text-muted-foreground text-xs">{highlightMatch(hit.heading, query)}</span>}
      </div>
    </div>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="border-border inline-flex h-6 w-9 items-center justify-center rounded-md border">{children}</kbd>
  );
}

function highlightMatch(text: string, query: string) {
  const start = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (start === -1) return text;
  const end = start + query.length;

  return (
    <>
      {text.slice(0, start)}
      <mark className="text-primary bg-transparent font-bold underline">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

function flattenMenus(menus: (SidebarMenu | false)[]): MenuHit[] {
  return menus.flatMap((menu) =>
    menu
      ? menu.items
          .filter((item) => !item.disabled)
          .map(({ label, icon, path }): MenuHit => ({ label, icon, path, heading: menu.heading ?? false }))
      : [],
  );
}

function matchMenus(items: MenuHit[], query: string): MenuHit[] {
  const needle = query.toLowerCase();
  return items.filter(({ label, heading }) =>
    [label, heading].some((text) => text && text.toLowerCase().includes(needle)),
  );
}

function readRecentPaths(): string[] {
  const match = document.cookie.match(new RegExp(`(?:^|; )${RECENT_SEARCH_COOKIE}=([^;]*)`));
  if (!match?.[1]) return [];

  try {
    const parsed: string[] = JSON.parse(decodeURIComponent(match[1]));
    return Array.isArray(parsed) ? parsed.filter((path) => typeof path === "string") : [];
  } catch (error) {
    logger.warn(errorLogFields(error), "Global search: the recent searches cookie is not valid JSON");
    return [];
  }
}

function writeRecentPaths(paths: string[]) {
  document.cookie = `${RECENT_SEARCH_COOKIE}=${encodeURIComponent(JSON.stringify(paths))}; path=/; max-age=${RECENT_SEARCH_MAX_AGE_SECONDS}`;
}
