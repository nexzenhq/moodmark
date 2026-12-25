import * as React from "react";

import { cn } from "@/lib/utils/index";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-md px-3 py-0.5 text-sm font-medium transition-colors outline-none",
        "file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs/relaxed file:font-medium file:text-foreground",
        // "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
        "aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "bg-secondary/70 text-secondary-foreground placeholder:text-secondary-foreground/60 focus-visible:bg-secondary/85 md:text-xs/relaxed dark:bg-input/50 dark:focus-visible:bg-secondary/70",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
