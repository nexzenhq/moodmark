import type { ReactNode } from "react";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import bgPopupDark from "~/assets/bg-popup-dark.jpg";
import bgPopupLight from "~/assets/bg-popup-light.jpg";

/** The popup's backdrop and padding. Shared by the save window. */
export const PopupShell = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const { dark } = useTheme();
  return (
    <div
      className={cn(
        "flex w-96 max-w-[360px] flex-col bg-cover bg-position-[center_30%] bg-no-repeat p-5 text-foreground",
        className,
      )}
      style={{
        backgroundImage: `url(${dark ? bgPopupDark : bgPopupLight})`,
      }}
    >
      {children}
    </div>
  );
};
