"use client";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@workspace/ui/components/hover-card";
import { cn } from "@workspace/ui/lib/utils";
import { HoverCard as HoverCardPrimitive, Slot as SlotPrimitive } from "radix-ui";

type HoverCardProps = React.ComponentProps<typeof HoverCardPrimitive.Root>;
type HoverCardContentProps = React.ComponentProps<typeof HoverCardPrimitive.Content>;

import { type VariantProps, cva } from "class-variance-authority";
import * as React from "react";
import { Separator } from "@workspace/ui/components/separator";
import { useMounted } from "@workspace/ui/hooks/use-mounted";
import { type DateTimeFormat, formatDateTimeParts } from "@workspace/utils/date-time";
import logger from "@workspace/utils/logger";

// The user's saved timezone and date/time formats for every timestamp below; null = no provider above.
const DateTimeFormatContext = React.createContext<DateTimeFormat | null>(null);
const DateTimeFormatProvider = DateTimeFormatContext.Provider;

const NO_FORMAT: DateTimeFormat = {};
let warnedMissingProvider = false;

/** The provided format, or the runtime zone + built-in formats (warned once in dev) without a provider. */
function useDateTimeFormat(): DateTimeFormat {
  const format = React.useContext(DateTimeFormatContext);
  React.useEffect(() => {
    if (format !== null || process.env.NODE_ENV !== "development" || warnedMissingProvider) return;
    warnedMissingProvider = true;
    logger.warn(
      "[RelativeTimeCard] No DateTimeFormatProvider above: timestamps use the runtime timezone and built-in formats, not the user's settings.",
    );
  }, [format]);
  return format ?? NO_FORMAT;
}

function formatRelativeTime(date: Date, now: number): string {
  const diff = now - date.getTime();

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  if (seconds < 5) return "just now";
  if (seconds < 60) return `${plural(seconds, "second")} ago`;
  if (minutes < 60) return `${plural(minutes, "minute")} ${plural(seconds % 60, "second")} ago`;
  if (hours < 24) return `${plural(hours, "hour")} ago`;

  // Always return in days, even if > 365
  return `${plural(days, "day")} ago`;
}

const triggerVariants = cva(
  "inline-flex w-fit items-center justify-center text-foreground/70 text-sm transition-colors hover:text-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "",
        muted: "text-foreground/50 hover:text-foreground/70",
        ghost: "hover:underline",
        table: "text-foreground text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

interface RelativeTimeCardProps
  extends React.ComponentPropsWithoutRef<"button">,
    HoverCardProps,
    Pick<
      HoverCardContentProps,
      | "align"
      | "side"
      | "alignOffset"
      | "sideOffset"
      | "avoidCollisions"
      | "collisionBoundary"
      | "collisionPadding"
      | "asChild"
    >,
    VariantProps<typeof triggerVariants> {
  date: Date | string | number;
  timezones?: string[];
  updateInterval?: number;
  dateFormat?: string;
  timeFormat?: string;
  locale?: string;
  splitLine?: boolean;
  disableHoverCard?: boolean;
}

// Stable reference: an empty list renders the display zone, matching the trigger's time.
const NO_TIMEZONES: string[] = [];

const RelativeTimeCard = React.forwardRef<HTMLButtonElement, RelativeTimeCardProps>((props, forwardedRef) => {
  const {
    date: dateProp,
    variant,
    timezones = NO_TIMEZONES,
    open,
    defaultOpen,
    onOpenChange,
    openDelay = 500,
    closeDelay = 300,
    align,
    side,
    alignOffset,
    sideOffset,
    avoidCollisions,
    collisionBoundary,
    collisionPadding,
    updateInterval = 1000,
    asChild,
    children,
    splitLine,
    className,
    dateFormat,
    timeFormat,
    ...triggerProps
  } = props;

  const date = React.useMemo(() => (dateProp instanceof Date ? dateProp : new Date(dateProp)), [dateProp]);
  const format = useDateTimeFormat();
  const parts = React.useMemo(
    () =>
      formatDateTimeParts(date, {
        ...format,
        dateFormat: dateFormat ?? format.dateFormat,
        timeFormat: timeFormat ?? format.timeFormat,
      }),
    [date, format, dateFormat, timeFormat],
  );

  // Server and first client render show the plain date; relative time only once mounted.
  const mounted = useMounted();
  const [now, setNow] = React.useState(Date.now);
  const formattedTime = mounted ? formatRelativeTime(date, now) : date.toLocaleDateString();

  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), updateInterval);
    return () => clearInterval(timer);
  }, [updateInterval]);

  const TriggerPrimitive = asChild ? SlotPrimitive.Slot : "button";

  if (props.disableHoverCard) {
    return (
      <TriggerPrimitive
        type="button"
        {...triggerProps}
        ref={forwardedRef}
        className={cn(triggerVariants({ variant, className }))}
        tabIndex={-1}
      >
        {children ??
          (splitLine ? (
            <time
              dateTime={date.toISOString()}
              suppressHydrationWarning
              className="flex flex-col items-start leading-tight"
            >
              <span>{parts.date}</span>
              <span>{parts.time}</span>
            </time>
          ) : (
            <time dateTime={date.toISOString()} suppressHydrationWarning>
              {`${parts.date} ${parts.time}`}
            </time>
          ))}
      </TriggerPrimitive>
    );
  }
  return (
    <HoverCard
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      openDelay={openDelay}
      closeDelay={closeDelay}
    >
      <HoverCardTrigger asChild>
        <TriggerPrimitive
          type="button"
          {...triggerProps}
          ref={forwardedRef}
          className={cn(triggerVariants({ variant, className }))}
        >
          {children ??
            (splitLine ? (
              <time
                dateTime={date.toISOString()}
                suppressHydrationWarning
                className="flex flex-col items-start leading-tight"
              >
                <span>{parts.date}</span>
                <span>{parts.time}</span>
              </time>
            ) : (
              <time dateTime={date.toISOString()} suppressHydrationWarning>
                {`${parts.date} ${parts.time}`}
              </time>
            ))}
        </TriggerPrimitive>
      </HoverCardTrigger>
      <HoverCardContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        avoidCollisions={avoidCollisions}
        collisionBoundary={collisionBoundary}
        collisionPadding={collisionPadding}
        className="flex w-full max-w-[420px] flex-col gap-2 p-3"
      >
        {/* Dynamic time count format — a sibling of role="list" below, not a child of it: a
            role="list" element's only valid children are listitem/none, and this isn't one. */}
        <time dateTime={date.toISOString()} className="text-muted-foreground mb-2 text-xs">
          Relative {formattedTime}
        </time>

        <div role="list" className="flex flex-col gap-1">
          {timezones.length > 0 ? (
            timezones.map((timezone, index) => (
              <React.Fragment key={`${timezone}-${index}`}>
                {index > 0 && <Separator className="my-2" />}
                <TimezoneCard role="listitem" date={date} timezone={timezone} />
              </React.Fragment>
            ))
          ) : (
            <TimezoneCard role="listitem" date={date} />
          )}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
});
RelativeTimeCard.displayName = "RelativeTimeCard";

interface TimezoneCardProps extends React.ComponentPropsWithoutRef<"div"> {
  date: Date;
  timezone?: string;
  colorFocus?: boolean;
  showDate?: boolean;
  isCurrent?: boolean;
  plain?: boolean;
}

const TimezoneCard = React.forwardRef<HTMLDivElement, TimezoneCardProps>((props, forwardedRef) => {
  const { date, timezone, colorFocus, showDate = true, isCurrent, plain, ...cardProps } = props;
  const format = useDateTimeFormat();

  const timezoneName = React.useMemo(
    () =>
      timezone ??
      new Intl.DateTimeFormat("en-US", { timeZoneName: "shortOffset", timeZone: format.timeZone })
        .formatToParts(date)
        .find((part) => part.type === "timeZoneName")?.value,
    [date, timezone, format.timeZone],
  );

  // const { formattedDate, formattedTime } = React.useMemo(
  //   () => ({
  //     formattedDate: new Intl.DateTimeFormat("en-US", {
  //       month: "long",
  //       day: "numeric",
  //       year: "numeric",
  //       timeZone: timezone,
  //     }).format(date),
  //     formattedTime: new Intl.DateTimeFormat("en-US", {
  //       hour: "2-digit",
  //       minute: "2-digit",
  //       second: "2-digit",
  //       hour12: true,
  //       timeZone: timezone,
  //     }).format(date),
  //   }),
  //   [date, timezone],
  // );

  const { date: formattedDate, time: formattedTime } = React.useMemo(
    () => formatDateTimeParts(date, { ...format, timeZone: timezone ?? format.timeZone }),
    [date, timezone, format],
  );

  return (
    <div
      aria-label={`Time in ${timezoneName}: ${formattedDate} ${formattedTime}`}
      {...cardProps}
      ref={forwardedRef}
      className={cn(
        "flex items-center gap-2",
        plain ? "text-foreground text-xs/relaxed" : "text-muted-foreground text-sm",
      )}
    >
      <span
        className={
          plain
            ? "w-fit"
            : `w-fit rounded px-1 text-sm font-medium ${colorFocus || isCurrent ? "bg-primary text-primary-foreground" : "bg-accent"}`
        }
      >
        {timezoneName}
      </span>
      {showDate && <time dateTime={date.toISOString()}>{formattedDate}</time>}
      <time className="ml-auto tabular-nums" dateTime={date.toISOString()}>
        {formattedTime}
      </time>
    </div>
  );
});
TimezoneCard.displayName = "TimezoneCard";

export { RelativeTimeCard, TimezoneCard, DateTimeFormatProvider, useDateTimeFormat };
