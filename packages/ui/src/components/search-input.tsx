// React
import * as React from "react";

// 3rd party
import { Search } from "lucide-react";

// Utils
import { cn } from "@workspace/ui/lib/utils";

// Components
import { InputGroup, InputGroupAddon, InputGroupInput } from "@workspace/ui/components/input-group";

type SearchInputProps = React.ComponentProps<typeof InputGroupInput> & {
  shortcut?: string;
};

function SearchInput({ className, shortcut, placeholder, ...props }: SearchInputProps) {
  return (
    <InputGroup className={cn("bg-background", className)}>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput placeholder={placeholder} aria-label={placeholder} {...props} />
      {shortcut && (
        <InputGroupAddon align="inline-end">
          <kbd data-slot="kbd">{shortcut}</kbd>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

export { SearchInput };
