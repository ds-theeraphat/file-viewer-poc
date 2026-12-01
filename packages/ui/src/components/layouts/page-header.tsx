import React from "react";

// Libs
import { cn } from "@workspace/ui/lib/utils";

// Components
import { PageDescription } from "@workspace/ui/components/typography/page-description";
import { PageTitle } from "@workspace/ui/components/typography/page-title";

// `title` is omitted from the div props it spreads: the native HTML attribute of that name is a
// string (a tooltip), which would conflict with taking a ReactNode heading here.
interface PageHeaderProps extends Omit<React.ComponentProps<"div">, "title"> {
  /** Optional while the breadcrumb carries the page title; omit it to render the description only. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Right-aligned slot for page-level actions, e.g. a create button. */
  actions?: React.ReactNode;
}

/**
 * The title block every screen opens with: `<h1>` + optional description + optional actions.
 * Exists so page headings stay identical across apps — the type scale here
 * (`text-2xl font-semibold tracking-tight`) is the one already repeated across exchange's
 * screens, not a new one.
 *
 * Owns no outer spacing (see DESIGN.md §5). `GlobalNavigationFrame` already wraps page content in
 * `flex flex-1 flex-col gap-4 p-4`, so a page renders this in a Fragment and inherits that gap —
 * re-declaring `<div className="flex flex-col gap-4">` around it just duplicates the frame.
 */
export function PageHeader({ title, description, actions, className, ...props }: PageHeaderProps) {
  if (!title && !description && !actions) return null;

  return (
    <div className={cn("flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between", className)} {...props}>
      <div className="flex flex-col gap-1">
        {title && <PageTitle>{title}</PageTitle>}
        {description && <PageDescription>{description}</PageDescription>}
      </div>
      {actions && <div className="flex w-fit items-center gap-2">{actions}</div>}
    </div>
  );
}
