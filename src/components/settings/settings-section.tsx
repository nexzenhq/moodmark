import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared two-column grid so every section's right panel lines up with the backdrop preview. */
export const SETTINGS_SECTION_LAYOUT =
  "grid gap-8 border-b border-border px-5 py-10 sm:px-7 lg:grid-cols-[minmax(240px,0.75fr)_minmax(0,2fr)] lg:gap-8 lg:px-10 lg:py-16";

type SettingsSectionProps = {
  title: string;
  description: string;
  note?: string;
  children: ReactNode;
  className?: string;
};

export const SettingsHeading = ({
  className,
  children,
  ...props
}: ComponentProps<"h2">) => (
  <h2
    className={cn("font-instrument text-4xl leading-none italic", className)}
    {...props}
  >
    {children}
    <span className="font-extrabold text-primary">.</span>
  </h2>
);

export const SettingsSection = ({
  title,
  description,
  note,
  children,
  className,
}: SettingsSectionProps) => (
  <section className={cn(SETTINGS_SECTION_LAYOUT, "items-start", className)}>
    <div className="min-w-0">
      <SettingsHeading>{title}</SettingsHeading>
      <p className="mt-3 max-w-md text-sm leading-relaxed">{description}</p>
      {note && (
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {note}
        </p>
      )}
    </div>
    <div className="flex min-w-0 flex-col gap-3">{children}</div>
  </section>
);

/** Dark glass surface shared by every settings panel, in both themes. */
export const SettingsCard = ({
  className,
  ...props
}: ComponentProps<"div">) => (
  <div
    className={cn(
      "rounded-2xl bg-[rgb(5_5_5/75%)] p-5 text-[#d1cfc0] backdrop-blur-sm dark:bg-[rgb(5_5_5/50%)]",
      className,
    )}
    {...props}
  />
);
