// Next.js
import Image from "next/image";

// Assets
import AdminConsoleLogo from "@workspace/assets/logos/admin-console.svg";
import ExchangeLogo from "@workspace/assets/logos/exchange.svg";

// Components
import { SwitcherLabel } from "@workspace/ui/components/layouts/switcher-label";

export type AppBrandId = "exchange" | "admin";

/** The one place the apps' names and logos live: the navbar brand and the app switcher menu read it. */
export const APP_BRANDS = {
  exchange: { label: "Exchange", logo: ExchangeLogo },
  admin: { label: "Admin Console", logo: AdminConsoleLogo },
} satisfies Record<AppBrandId, { label: string; logo: typeof ExchangeLogo }>;

/** The app's logo mark alone, 20px tall. */
export function GlobalNavbarBrandLogo({ app }: { app: AppBrandId }) {
  return <Image src={APP_BRANDS[app].logo} height={20} alt={APP_BRANDS[app].label} />;
}

// TODO(AB#2151): the app name is the one exception to the stock sizes (14px semibold); rework on Design's final design.
/** The app name as plain text: the brand when there is no other app to switch to. */
export function GlobalNavbarBrandName({ app }: { app: AppBrandId }) {
  return <SwitcherLabel className="text-sm font-semibold">{APP_BRANDS[app].label}</SwitcherLabel>;
}

/**
 * Two containers: the logo, centred in a box as wide as the collapsed sidebar so it sits on the sidebar
 * icons, then `children` (the app switcher) right after it, or the plain app name. Needs the sidebar
 * provider above it for `--sidebar-width-icon`.
 */
export function GlobalNavbarBrand({ app, children }: { app: AppBrandId; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-0">
      <div className="flex w-(--sidebar-width-icon) shrink-0 items-center justify-center">
        <GlobalNavbarBrandLogo app={app} />
      </div>
      {children ?? <GlobalNavbarBrandName app={app} />}
    </div>
  );
}
