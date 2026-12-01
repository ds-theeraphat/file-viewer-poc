"use client";

import React from "react";

const MENU_SELECTOR = "[data-sidebar-path]";
const FOCUS_INDICATOR_SELECTOR = "[data-sidebar-focus-indicator]";
const ACTIVE_CLASS = "bg-sidebar-accent text-foreground [&_svg]:text-sidebar-primary";
const ACTIVE_CLASS_TOKENS = ACTIVE_CLASS.split(" ").filter(Boolean);
const NAVIGATION_EVENT = "datasabai:navigation";

type HistoryWithPatchFlag = History & {
  __datasabaiPatched?: boolean;
  __datasabaiPushState?: History["pushState"];
  __datasabaiReplaceState?: History["replaceState"];
};

function emitNavigationEvent() {
  window.dispatchEvent(new Event(NAVIGATION_EVENT));
}

function patchHistoryEvents() {
  const history = window.history as HistoryWithPatchFlag;

  if (history.__datasabaiPatched) {
    return;
  }

  history.__datasabaiPushState = history.pushState;
  history.__datasabaiReplaceState = history.replaceState;

  history.pushState = function pushState(...args) {
    const result = history.__datasabaiPushState!.apply(this, args);
    emitNavigationEvent();
    return result;
  };

  history.replaceState = function replaceState(...args) {
    const result = history.__datasabaiReplaceState!.apply(this, args);
    emitNavigationEvent();
    return result;
  };

  history.__datasabaiPatched = true;
}

function normalizePath(path: string): string {
  if (!path) {
    return "/";
  }

  const pathname = path.startsWith("http://") || path.startsWith("https://") ? new URL(path).pathname : path;

  if (pathname === "/") {
    return pathname;
  }

  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

function getMatchScore(sidebarPath: string, currentPath: string): number {
  const normalizedSidebarPath = normalizePath(sidebarPath);
  const normalizedCurrentPath = normalizePath(currentPath);

  if (normalizedSidebarPath === "/") {
    return normalizedCurrentPath === "/" ? 1 : 0;
  }

  if (normalizedSidebarPath === normalizedCurrentPath) {
    return normalizedSidebarPath.length + 1;
  }

  if (normalizedCurrentPath.startsWith(`${normalizedSidebarPath}/`)) {
    return normalizedSidebarPath.length;
  }

  return 0;
}

function syncFocusedMenu(): void {
  const pathname = window.location.pathname;
  const items = Array.from(document.querySelectorAll(MENU_SELECTOR));
  const activeItems = new Set<Element>();
  let bestScore = 0;

  items.forEach((item) => {
    const sidebarPath = item.getAttribute("data-sidebar-path") || "";
    const score = getMatchScore(sidebarPath, pathname);

    if (score > bestScore) {
      bestScore = score;
      activeItems.clear();
      activeItems.add(item);
      return;
    }

    if (score > 0 && score === bestScore) {
      activeItems.add(item);
    }
  });

  items.forEach((item) => {
    const focusIndicators = Array.from(item.querySelectorAll(FOCUS_INDICATOR_SELECTOR));

    if (activeItems.has(item)) {
      item.classList.add(...ACTIVE_CLASS_TOKENS);
      focusIndicators.forEach((indicator) => {
        indicator.classList.remove("opacity-0");
        indicator.classList.add("opacity-100");
      });
      return;
    }

    item.classList.remove(...ACTIVE_CLASS_TOKENS);
    focusIndicators.forEach((indicator) => {
      indicator.classList.remove("opacity-100");
      indicator.classList.add("opacity-0");
    });
  });
}

export function GlobalSidebarMenuActive() {
  React.useEffect(() => {
    patchHistoryEvents();
    let isSyncQueued = false;

    const queueSync = () => {
      if (isSyncQueued) {
        return;
      }

      isSyncQueued = true;

      window.requestAnimationFrame(() => {
        isSyncQueued = false;
        syncFocusedMenu();
      });
    };

    const handleNavigation = () => {
      queueSync();
    };

    const runInitialSync = () => {
      // Delay one more frame so Collapsible client boundaries are hydrated
      // before we imperatively toggle submenu state.
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(syncFocusedMenu);
      });
    };

    if (document.readyState === "complete") {
      runInitialSync();
    } else {
      window.addEventListener("load", runInitialSync, { once: true });
    }

    const observer = new MutationObserver((mutationList) => {
      const shouldResync = mutationList.some((mutation) => {
        if (mutation.type === "childList") {
          return true;
        }

        return mutation.type === "attributes";
      });

      if (shouldResync) {
        queueSync();
      }
    });

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-state", "hidden", "aria-expanded"],
    });

    window.addEventListener("popstate", handleNavigation);
    window.addEventListener("hashchange", handleNavigation);
    window.addEventListener(NAVIGATION_EVENT, handleNavigation);

    return () => {
      observer.disconnect();
      window.removeEventListener("load", runInitialSync);
      window.removeEventListener("popstate", handleNavigation);
      window.removeEventListener("hashchange", handleNavigation);
      window.removeEventListener(NAVIGATION_EVENT, handleNavigation);
    };
  }, []);

  return null;
}
