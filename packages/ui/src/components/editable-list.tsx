"use client";

// React
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

// 3rd party
import { GripVerticalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

// Utils
import { cn } from "@workspace/ui/lib/utils";

// Components
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Sortable, SortableContent, SortableItem, SortableItemHandle } from "@workspace/ui/components/sortable";

// `Sortable`'s props are a conditional type on T that TypeScript cannot resolve for a generic T: pin the shape we use.
const ObjectSortable = Sortable as unknown as <U extends object>(props: {
  value: U[];
  getItemValue: (item: U) => string;
  onValueChange?: (items: U[]) => void;
  children: ReactNode;
}) => ReactElement;

interface EditableListLabels {
  add: string;
  addPlaceholder: string;
  cancel: string;
  save: string;
  reorder: (label: string) => string;
  edit: (label: string) => string;
  remove: (label: string) => string;
}

interface EditableListProps<T extends object> {
  items: T[];
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  // Strings come from the caller: this package has no i18n. Each action shows only when its callback is passed.
  labels: EditableListLabels;
  onReorder?: (items: T[]) => void;
  onCreate?: (label: string) => void;
  onRename?: (item: T, label: string) => void;
  onRemove?: (item: T) => void;
  // Slots around the label (an icon, a badge). The label still truncates; both are hidden while the row is being renamed.
  renderLeading?: (item: T) => ReactNode;
  renderTrailing?: (item: T) => ReactNode;
  className?: string;
}

type Mode = { type: "add" } | { type: "edit"; id: string } | null;

// Sortable list with inline add, rename and remove. Controlled: the caller owns `items` and persists every change.
function EditableList<T extends object>({
  items,
  getId,
  getLabel,
  labels,
  onReorder,
  onCreate,
  onRename,
  onRemove,
  renderLeading,
  renderTrailing,
  className,
}: EditableListProps<T>) {
  const [mode, setMode] = useState<Mode>(null);
  const [draft, setDraft] = useState("");

  const open = (next: Mode, initial = "") => {
    setDraft(initial);
    setMode(next);
  };
  const close = () => open(null);
  const commit = () => {
    const label = draft.trim();
    if (!label || !mode) return;
    if (mode.type === "add") onCreate?.(label);
    else {
      const item = items.find((candidate) => getId(candidate) === mode.id);
      if (item) onRename?.(item, label);
    }
    close();
  };

  const input = (placeholder?: string) => (
    <Input
      className="min-w-0 flex-1"
      autoFocus
      value={draft}
      placeholder={placeholder}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
        if (event.key === "Escape") close();
      }}
    />
  );
  const confirmButtons = (confirm: string) => (
    <>
      <Button type="button" variant="ghost" onClick={close}>
        {labels.cancel}
      </Button>
      <Button type="button" onClick={commit} disabled={!draft.trim()}>
        {confirm}
      </Button>
    </>
  );

  return (
    <div data-slot="editable-list" className={cn("min-w-0 space-y-2", className)}>
      {onCreate && (
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={() => open({ type: "add" })} disabled={mode?.type === "add"}>
            <PlusIcon /> {labels.add}
          </Button>
        </div>
      )}
      {mode?.type === "add" && (
        <div className="border-border bg-card flex items-center gap-1.5 rounded-md border p-1">
          {input(labels.addPlaceholder)}
          {confirmButtons(labels.add)}
        </div>
      )}
      <ObjectSortable value={items} getItemValue={getId} onValueChange={onReorder}>
        <SortableContent className="grid grid-cols-1 gap-1.5">
          {items.map((item) => {
            const id = getId(item);
            const label = getLabel(item);
            const editing = mode?.type === "edit" && mode.id === id;
            return (
              <SortableItem key={id} value={id} asChild>
                <div className="border-border bg-card flex min-w-0 items-center gap-1 rounded-md border p-0.5">
                  {onReorder && (
                    <SortableItemHandle asChild>
                      <Button type="button" variant="ghost" size="icon" aria-label={labels.reorder(label)}>
                        <GripVerticalIcon />
                      </Button>
                    </SortableItemHandle>
                  )}
                  {editing ? (
                    <>
                      {input()}
                      {confirmButtons(labels.save)}
                    </>
                  ) : (
                    <>
                      {renderLeading?.(item)}
                      <span title={label} className="min-w-0 flex-1 truncate px-1 font-medium">
                        {label}
                      </span>
                      {renderTrailing?.(item)}
                      {onRename && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={labels.edit(label)}
                          onClick={() => open({ type: "edit", id }, label)}
                        >
                          <PencilIcon />
                        </Button>
                      )}
                      {onRemove && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          aria-label={labels.remove(label)}
                          onClick={() => onRemove(item)}
                        >
                          <Trash2Icon />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </SortableItem>
            );
          })}
        </SortableContent>
      </ObjectSortable>
    </div>
  );
}

export { EditableList, type EditableListLabels, type EditableListProps };
