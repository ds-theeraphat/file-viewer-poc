"use client";

// React
import * as React from "react";

// 3rd party
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BuildingComplex,
  CloudDownload,
  FileBadge,
  Handshake,
  Key,
  KeyRound,
  Plug,
  RadioTower,
  Server,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from "lucide-react";

// Utils
import { cn } from "@workspace/ui/lib/utils";
import { initials } from "@workspace/utils/initials";

// Components
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar";

/** The objects with their own page. An endpoint operation is named by its verb. */
export type EntityKind =
  | "system"
  | "endpoint"
  | "operation-receive"
  | "operation-fetch"
  | "operation-send"
  | "operation-serve"
  | "flow"
  | "partner"
  | "credential"
  | "key"
  | "certificate"
  | "trust-store";

/** One icon per kind of object: the detail header, a list's name cell, a picker row, the breadcrumb. Never on tabs or buttons. */
export const ENTITY_ICONS: Record<EntityKind, LucideIcon> = {
  system: Server,
  endpoint: Plug,
  "operation-receive": ArrowDownToLine,
  "operation-fetch": CloudDownload,
  "operation-send": ArrowUpFromLine,
  "operation-serve": RadioTower,
  flow: Workflow,
  partner: Handshake,
  credential: KeyRound,
  key: Key,
  certificate: FileBadge,
  "trust-store": ShieldCheck,
};

/** The kind's icon inline, sized by its text. */
export function EntityIcon({ kind, className }: { kind: EntityKind; className?: string }) {
  const Icon = ENTITY_ICONS[kind];
  return <Icon aria-hidden data-kind={kind} className={cn("size-4 shrink-0", className)} />;
}

export type EntityAvatarKind = "user" | "organization" | EntityKind;

export interface EntityAvatarProps extends Omit<React.ComponentProps<typeof Avatar>, "children"> {
  src?: string | null;
  name: string;
  email?: string | null;
  kind: EntityAvatarKind;
  fallback?: React.ReactNode;
}

export function EntityAvatar({ src, name, email, kind, fallback, className, ...props }: EntityAvatarProps) {
  // Everything but a person is a square tile.
  const square = kind !== "user";
  const Icon = kind === "user" || kind === "organization" ? undefined : ENTITY_ICONS[kind];

  return (
    <Avatar data-kind={kind} className={cn(square && "rounded-md after:rounded-md", className)} {...props}>
      {src ? (
        <AvatarImage
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          className={cn(square && "rounded-md")}
        />
      ) : null}
      <AvatarFallback className={cn(square && "rounded-md")}>
        {fallback ??
          (Icon ? (
            <Icon aria-hidden className="size-1/2" />
          ) : kind === "organization" ? (
            <BuildingComplex aria-hidden className="size-1/2" />
          ) : (
            initials(name, email)
          ))}
      </AvatarFallback>
    </Avatar>
  );
}
