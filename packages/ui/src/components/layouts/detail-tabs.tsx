"use client";

import { useRouter, usePathname } from "next/navigation";
import React from "react";
import { UnderlinedTabs, UnderlinedTabsList, UnderlinedTabsTrigger } from "@workspace/ui/components/underlined-tabs";

export interface TabItem {
  name: string;
  icon: React.ElementType;
  url: string;
}

interface DetailTabsProps {
  tabs: TabItem[];
  currentTab?: string; // Optional: if provided, use this as active tab
}

export function DetailTabs({ tabs, currentTab }: DetailTabsProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Early return if tabs is not provided or empty
  if (!tabs || tabs.length === 0) {
    return null;
  }

  // Determine active tab
  const activeTab =
    currentTab ||
    (() => {
      // Auto-detect from URL if not provided
      const cleanPathname = pathname.split("?")[0];

      // First try exact match
      const exactMatch = tabs.find((tab) => {
        const cleanTabUrl = tab.url.split("?")[0];
        return cleanTabUrl === cleanPathname;
      });

      if (exactMatch) return exactMatch.name;

      // Then try matching by the last segment of the path
      const pathSegments = cleanPathname?.split("/") || [];
      const lastSegment = pathSegments[pathSegments.length - 1];

      const segmentMatch = tabs.find((tab) => tab.name.toLowerCase() === lastSegment);
      if (segmentMatch) return segmentMatch.name;

      // Default to first tab
      return tabs[0]?.name;
    })();

  // Handle tab switch
  const handleTabChange = (value: string) => {
    const tab = tabs.find((t) => t.name === value);
    if (tab) {
      router.push(tab.url);
    }
  };

  return (
    <div className="border-border border-b">
      <UnderlinedTabs value={activeTab} onValueChange={handleTabChange}>
        <UnderlinedTabsList>
          {tabs.map((item) => (
            <UnderlinedTabsTrigger key={item.name} value={item.name}>
              <div className="flex items-center gap-2">
                <item.icon className="group-data-[state=active]:text-primary h-4 w-4" />
                <span>{item.name}</span>
              </div>
            </UnderlinedTabsTrigger>
          ))}
        </UnderlinedTabsList>
      </UnderlinedTabs>
    </div>
  );
}
