"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Components
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";

export type AppBreadcrumbItem = { label: string; href?: string };

export interface BreadcrumbRouteOptions {
  /** Leading URL segments that aren't part of the trail, e.g. `[organizationCode]/[instanceCode]` → 2. */
  prefixSegments?: number;
  /** First path segment → label. A page whose first segment isn't listed gets no breadcrumb. */
  sectionLabels: Record<string, string>;
  /** Label for the app root (no segment after the prefix). Omit for no root breadcrumb. */
  rootLabel?: string;
  /** Sections whose child pages render their own breadcrumb, so only the section page itself gets one. */
  leafOnlySections?: string[];
}

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** `kebab-case` URL segment → `Title Case` label, for segments with no translated name. UUIDs stay as-is. */
function humanizeSegment(segment: string) {
  if (UUID_PATTERN.test(segment)) return segment;
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Pathname → breadcrumb trail, or `null` when this page shouldn't show one. */
function buildBreadcrumbItems(
  pathname: string,
  { prefixSegments = 0, sectionLabels, rootLabel, leafOnlySections = [] }: BreadcrumbRouteOptions,
): AppBreadcrumbItem[] | null {
  const segments = pathname.split("/").filter(Boolean);
  const base = segments.slice(0, prefixSegments).map((segment) => `/${segment}`).join("");
  const [section, ...rest] = segments.slice(prefixSegments);

  if (!section) return rootLabel ? [{ label: rootLabel }] : null;
  if (!(section in sectionLabels)) return null;
  if (rest.length > 0 && leafOnlySections.includes(section)) return null;

  const items: AppBreadcrumbItem[] = [{ label: sectionLabels[section]!, href: `${base}/${section}` }];
  let path = section;
  for (const segment of rest) {
    path += `/${segment}`;
    items.push({ label: humanizeSegment(segment), href: `${base}/${path}` });
  }
  return items;
}

interface AppBreadcrumbProps {
  items: AppBreadcrumbItem[];
  /** Page-level actions shown at the right edge of the row. Their height must not exceed `h-8`. */
  children?: React.ReactNode;
}

/**
 * The header row shared by every app: the trail on the left (muted links, then the current page as
 * a bold title) and optional actions on the right. The row is a fixed height, so a page gaining
 * actions never shifts the content below it. Takes resolved items — use `RouteBreadcrumb` to
 * derive them from the URL.
 */
export function AppBreadcrumb({ items, children }: AppBreadcrumbProps) {
  return (
    <div className="flex h-9 min-w-0 items-center justify-between gap-4">
      {items.length > 0 && (
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {items.map((item, idx) => {
              const isLast = idx === items.length - 1;
              return (
                <React.Fragment key={idx}>
                  {idx > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem className={isLast ? "min-w-0" : "shrink-0"}>
                    {isLast || !item.href ? (
                      <BreadcrumbPage className={isLast ? "truncate text-base font-bold" : "text-muted-foreground"}>
                        {item.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link href={item.href}>{item.label}</Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      )}
      {children && <div className="ml-auto flex shrink-0 items-center gap-2 empty:hidden">{children}</div>}
    </div>
  );
}

/**
 * `AppBreadcrumb` driven by the current URL — mount it in an app's layout with only its labels.
 * Always renders the row, even with no trail, so every page keeps the same header height.
 */
export function RouteBreadcrumb({ children, ...options }: BreadcrumbRouteOptions & { children?: React.ReactNode }) {
  const items = buildBreadcrumbItems(usePathname(), options);
  return <AppBreadcrumb items={items ?? []}>{children}</AppBreadcrumb>;
}
