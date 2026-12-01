"use client";

// React
import { useState } from "react";

// Components
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";

interface TypedConfirmation {
  /** Value the user must retype before Confirm enables. */
  expected: string;
  label: React.ReactNode;
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description: React.ReactNode;
  confirmLabel: string;
  /** Defaults to "Cancel". */
  cancelLabel?: string;
  /** Defaults to `${confirmLabel}…`. */
  pendingLabel?: string;
  destructive?: boolean;
  isPending?: boolean;
  onConfirm: () => void;
  typedConfirmation?: TypedConfirmation;
}

/** Cancel/Confirm dialog for destructive or state-changing actions, with optional type-to-confirm. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  pendingLabel,
  destructive,
  isPending,
  onConfirm,
  typedConfirmation,
}: ConfirmDialogProps) {
  const [typedValue, setTypedValue] = useState("");
  // Reset on close, adjusted during render (not an effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setTypedValue("");
  }

  const confirmDisabled = Boolean(isPending) || (typedConfirmation ? typedValue !== typedConfirmation.expected : false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {typedConfirmation && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="confirm-dialog-typed-value">{typedConfirmation.label}</Label>
            <Input
              id="confirm-dialog-typed-value"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              autoComplete="off"
            />
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button variant={destructive ? "destructive" : "default"} disabled={confirmDisabled} onClick={onConfirm}>
            {isPending ? (pendingLabel ?? `${confirmLabel}…`) : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
