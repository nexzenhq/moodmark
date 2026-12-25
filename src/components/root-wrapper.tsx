import { cn } from "@/lib/utils";
import { Bg } from "./background";

type RootWrapperProps = {
  className?: string;
  children: React.ReactNode;
  dark: boolean;
};

export function RootWrapper({ className, children, dark }: RootWrapperProps) {
  return (
    <div className="relative h-svh overflow-hidden">
      <Bg dark={dark} />
      <div
        className={cn(
          "relative z-10 flex h-full min-h-0 w-full flex-col",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
