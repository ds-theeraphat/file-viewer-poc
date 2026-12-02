import type { Metadata } from "next";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

export const metadata: Metadata = {
  title: "File Viewer – Monaco Demo",
  description: "Demo file viewer built on Microsoft Monaco Editor",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* Required by the shadcn tooltips inside Extend's viewers. */}
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
