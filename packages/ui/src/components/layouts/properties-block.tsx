import * as React from "react";

import { CopyButton } from "@workspace/ui/components/copy-button";
import { SectionLabel } from "@workspace/ui/components/typography/section-label";

export interface Property {
  label: string;
  value: React.ReactNode;
  /** The text a copy icon puts on the clipboard (an identifier); none: no icon. */
  copy?: string;
}

export interface PropertiesBlockProps {
  /** The shared fields: Code, Created, Updated. */
  left: Property[];
  /** Health and Last activity where the object has them, then at most three of its own. */
  right?: Property[];
  /** The copy icon's accessible name, given the field's label, e.g. `(label) => \`Copy ${label}\``. */
  copyLabel: (label: string) => string;
}

/**
 * A detail page's read-only properties: two columns of label above value. A field the API does not return is left
 * out by the caller, never passed empty.
 */
export function PropertiesBlock({ left, right = [], copyLabel }: PropertiesBlockProps) {
  const column = (properties: Property[]) => (
    <dl className="flex flex-col gap-3">
      {properties.map((property) => (
        <div key={property.label} className="flex flex-col gap-1">
          <SectionLabel as="dt">{property.label}</SectionLabel>
          <dd className="flex min-h-7 items-center gap-1 text-xs/relaxed">
            {property.value}
            {property.copy ? <CopyButton value={property.copy} label={copyLabel(property.label)} /> : null}
          </dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div data-slot="properties-block" className="grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-8">
      {column(left)}
      {right.length > 0 ? column(right) : null}
    </div>
  );
}
