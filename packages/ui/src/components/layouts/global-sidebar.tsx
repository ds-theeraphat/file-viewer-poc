import React from "react";

// Components
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@workspace/ui/components/collapsible";
import { GlobalSidebarMenuActive } from "@workspace/ui/components/layouts/global-sidebar-menu-active";
import { NAVBAR_SIZE } from "@workspace/ui/components/layouts/global-navbar";

// Types
import { ChevronRight, type LucideIcon } from "lucide-react";

type SidebarMenuItemProps = {
  label: string;
  icon?: LucideIcon;
  path: string;
  subItems?: SidebarMenuItemProps[];
  disabled?: boolean;
};

export type SidebarMenu = {
  heading?: string;
  items: SidebarMenuItemProps[];
};

export type GlobalNavigationLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  children: React.ReactNode;
};

export type GlobalNavigationLinkComponent = React.ComponentType<GlobalNavigationLinkProps>;

function DefaultNavigationLink({ href, children, ...props }: GlobalNavigationLinkProps) {
  return (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

// Styles
const sidebarGroupStyle = "text-muted-foreground font-semibold uppercase";
const iconSize = 18;

/**
 * What every sidebar row shows: the focus bar on the left edge, the icon and the label. On a link row
 * `GlobalSidebarMenuActive` lights the bar (it matches `data-sidebar-path` against the URL); on a
 * `GlobalSidebarButton` the button's `isActive` does.
 */
function GlobalSidebarItemContent({ icon: Icon, label }: { icon?: LucideIcon; label: string }) {
  return (
    <>
      <span
        data-sidebar-focus-indicator
        className="bg-sidebar-primary pointer-events-none absolute left-0 top-1/2 h-1/2 w-0.5 -translate-y-1/2 rounded-full opacity-0 transition-opacity duration-200 group-data-[active=true]/menu-button:opacity-100"
      />
      {Icon && <Icon size={iconSize} />}
      <span>{label}</span>
    </>
  );
}

type GlobalSidebarButtonProps = Omit<
  React.ComponentProps<typeof SidebarMenuButton>,
  "asChild" | "children" | "className" | "isActive" | "tooltip"
> & {
  icon?: LucideIcon;
  label: string;
  isActive: boolean;
};

/**
 * A sidebar row that selects something in place instead of navigating, drawn like `GlobalSidebar`'s link
 * rows: for a sidebar whose current item is state, not the URL (the Account Settings sections). Put it in a
 * `SidebarMenuItem`. It never carries `data-sidebar-path`, so `GlobalSidebarMenuActive` leaves it alone.
 */
export function GlobalSidebarButton({ icon, label, isActive, ...props }: GlobalSidebarButtonProps) {
  return (
    <SidebarMenuButton
      type="button"
      isActive={isActive}
      aria-current={isActive || undefined}
      // The active look `GlobalSidebarMenuActive` gives a link row (its ACTIVE_CLASS), keyed on `isActive` instead.
      className="data-active:text-foreground data-active:font-normal data-active:[&_svg]:text-sidebar-primary"
      {...props}
    >
      <GlobalSidebarItemContent icon={icon} label={label} />
    </SidebarMenuButton>
  );
}

interface GlobalSidebarProps {
  menus?: SidebarMenu[];
  navigationLinkComponent?: GlobalNavigationLinkComponent;
  /** Pinned above the version line, outside the scrolling menus. Links only: `subItems` are ignored. */
  footerItems?: SidebarMenu["items"];
  /** Raw env var value (e.g. `1.0.0-local`); omit to hide the sidebar footer version line. */
  appVersion?: string;
}

export function GlobalSidebar({
  menus = [],
  navigationLinkComponent: NavigationLinkComponent = DefaultNavigationLink,
  footerItems = [],
  appVersion,
}: GlobalSidebarProps) {
  return (
    // Stock <Sidebar> is a fixed, full-height column with no awareness of the fixed
    // navbar above it — offset its top edge so content doesn't render underneath it.
    <Sidebar collapsible="icon" style={{ paddingTop: NAVBAR_SIZE }}>
      <SidebarContent>
        {/* Static toggle sidebar button */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem className="flex justify-end group-data-[collapsible=icon]:justify-center">
                <SidebarTrigger variant={"ghost"} />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {menus.map((menu) => (
          <SidebarGroup key={menu.heading ?? menu.items.map((item) => item.path).join("|")}>
            {menu.heading && <SidebarGroupLabel className={sidebarGroupStyle}>{menu.heading}</SidebarGroupLabel>}

            <SidebarGroupContent>
              <SidebarMenu>
                {menu.items.map((item) => {
                  const hasSubItems = Boolean(item.subItems?.length);

                  if (hasSubItems && item.subItems) {
                    if (item.disabled) {
                      return (
                        <SidebarMenuItem key={item.path}>
                          <SidebarMenuButton disabled tooltip={item.label}>
                            {item.icon && <item.icon size={iconSize} />}
                            <span>{item.label}</span>
                            <ChevronRight className="ml-auto size-4" />
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    }

                    return (
                      <SidebarMenuItem key={item.path}>
                        <Collapsible defaultOpen className="group/collapsible w-full">
                          <SidebarMenuButton asChild data-sidebar-path={item.path}>
                            <CollapsibleTrigger>
                              <GlobalSidebarItemContent icon={item.icon} label={item.label} />
                              <ChevronRight className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                            </CollapsibleTrigger>
                          </SidebarMenuButton>

                          <CollapsibleContent>
                            <SidebarMenuSub>
                              {item.subItems.map((subItem) =>
                                subItem.disabled ? (
                                  <SidebarMenuSubItem key={subItem.path}>
                                    <SidebarMenuSubButton aria-disabled tabIndex={-1}>
                                      {subItem.icon && <subItem.icon size={iconSize} />}
                                      <span>{subItem.label}</span>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                ) : (
                                  <SidebarMenuSubItem key={subItem.path}>
                                    <SidebarMenuSubButton asChild data-sidebar-path={subItem.path}>
                                      <NavigationLinkComponent href={subItem.path}>
                                        <GlobalSidebarItemContent icon={subItem.icon} label={subItem.label} />
                                      </NavigationLinkComponent>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                ),
                              )}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        </Collapsible>
                      </SidebarMenuItem>
                    );
                  }

                  if (item.disabled) {
                    return (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton disabled tooltip={item.label}>
                          {item.icon && <item.icon size={iconSize} />}
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  }

                  return (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton asChild tooltip={item.label} data-sidebar-path={item.path}>
                        <NavigationLinkComponent href={item.path}>
                          <GlobalSidebarItemContent icon={item.icon} label={item.label} />
                        </NavigationLinkComponent>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {(footerItems.length > 0 || appVersion !== undefined) && (
        <SidebarFooter>
          <SidebarMenu>
            {footerItems.map((item) => (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton asChild tooltip={item.label} data-sidebar-path={item.path}>
                  <NavigationLinkComponent href={item.path}>
                    <GlobalSidebarItemContent icon={item.icon} label={item.label} />
                  </NavigationLinkComponent>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
            {appVersion !== undefined && (
              <SidebarMenuItem className="flex flex-col items-center justify-center gap-2">
                <span className="text-muted-foreground whitespace-nowrap text-xs font-normal transition-all duration-200 ease-linear group-data-[collapsible=icon]:opacity-0">
                  v{appVersion || "undefined"}
                </span>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarFooter>
      )}

      <GlobalSidebarMenuActive />
    </Sidebar>
  );
}
