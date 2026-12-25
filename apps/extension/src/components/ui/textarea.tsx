import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content min-h-16 w-full resize-none rounded-md px-3 py-2 text-sm font-medium transition-colors outline-none",
        "aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "bg-secondary/70 text-secondary-foreground placeholder:text-secondary-foreground/60 focus-visible:bg-secondary/85 md:text-xs/relaxed dark:bg-input/50 dark:focus-visible:bg-secondary/70",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
