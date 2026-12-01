import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

// Components
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu as SidebarMenuList,
  SidebarMenuItem,
  SidebarProvider,
} from "@workspace/ui/components/sidebar";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { GlobalNavbar, NAVBAR_SIZE } from "@workspace/ui/components/layouts/global-navbar";
import {
  GlobalNavigationLinkComponent,
  GlobalSidebar,
  SidebarMenu,
} from "@workspace/ui/components/layouts/global-sidebar";

interface GlobalNavigationFrameProps {
  // Main content
  children: React.ReactNode;
  /** Merged onto the content wrapper, default `flex flex-1 flex-col gap-4 p-4` (see DESIGN.md §5) */
  className?: string;

  // Sidebar
  sidebarMenus?: SidebarMenu[];
  navigationLinkComponent?: GlobalNavigationLinkComponent;
  /** Replaces the default `GlobalSidebar`, for a sidebar that has to read the URL on the client. */
  sidebar?: React.ReactNode;
  /** Raw env var value (e.g. `1.0.0-local`); omit to hide the sidebar footer version line. */
  appVersion?: string;

  // Navbar
  navbarLeftChildren?: React.ReactNode;
  navbarMiddleChildren?: React.ReactNode;
  navbarRightChildren?: React.ReactNode;
  /** The signed-in user's profile menu (avatar + dropdown) — see `GlobalNavbar`'s prop of the
   * same name for why this is separate from `navbarRightChildren`. */
  userProfileMenu?: React.ReactNode;
}

export function GlobalNavigationFrame({
  children,
  className,

  sidebarMenus,
  navigationLinkComponent,
  sidebar,
  appVersion,

  navbarLeftChildren,
  navbarMiddleChildren,
  navbarRightChildren,
  userProfileMenu,
}: GlobalNavigationFrameProps) {
  return (
    <SidebarProvider>
      {/* Navbar */}
      <GlobalNavbar
        leftChildren={navbarLeftChildren}
        middleChildren={navbarMiddleChildren}
        rightChildren={navbarRightChildren}
        userProfileMenu={userProfileMenu}
      />

      {/* Sidebar */}
      {sidebar ?? (
        <GlobalSidebar
          menus={sidebarMenus}
          navigationLinkComponent={navigationLinkComponent}
          appVersion={appVersion}
        />
      )}

      {/* Body */}
      <main
        className="relative flex w-full min-w-0 flex-col"
        style={{
          paddingTop: `calc(${NAVBAR_SIZE})`,
          height: "100vh",
        }}
      >
        {/* Dynamic rendered content */}
        <div className={cn("flex flex-1 flex-col gap-4 p-4", className)}>{children}</div>

        {/* Content background */}
        <div
          className="bg-background fixed -z-40 h-full w-full"
          style={{
            top: NAVBAR_SIZE,
          }}
        />
      </main>
    </SidebarProvider>
  );
}

// Fixed widths, not `SidebarMenuSkeleton`'s random ones: those differ between server and client.
const SKELETON_MENU_WIDTHS = ["w-3/5", "w-4/5", "w-2/3", "w-3/4", "w-1/2", "w-2/3"];

/** The frame with no data, same navbar height and sidebar width, so swapping in the real one never shifts. */
export function GlobalNavigationFrameSkeleton() {
  return (
    <GlobalNavigationFrame
      navbarLeftChildren={<Skeleton className="h-5 w-32" />}
      userProfileMenu={<Skeleton className="size-9 rounded-full" />}
      sidebar={
        <Sidebar collapsible="icon" style={{ paddingTop: NAVBAR_SIZE }}>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenuList>
                {SKELETON_MENU_WIDTHS.map((width, index) => (
                  <SidebarMenuItem key={index} className="flex h-8 items-center gap-2 px-2">
                    <Skeleton className="size-4 shrink-0" />
                    <Skeleton className={cn("h-4 group-data-[collapsible=icon]:hidden", width)} />
                  </SidebarMenuItem>
                ))}
              </SidebarMenuList>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
      }
    >
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="min-h-64 flex-1" />
    </GlobalNavigationFrame>
  );
}
