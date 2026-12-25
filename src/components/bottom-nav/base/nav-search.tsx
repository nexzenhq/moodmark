import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type NavSearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
};

export function NavSearch({
  value,
  onChange,
  placeholder,
  className,
}: NavSearchProps) {
  return (
    <label
      className={cn(
        "flex w-full max-w-66.25 min-w-40 flex-1 items-center gap-2.5 self-stretch rounded-[8px] bg-[#050505]/50 px-2.5",
        className,
      )}
    >
      <Search className="size-4 shrink-0 text-[#D1CFC0]" />
      <Input
        type="search"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.stopPropagation()}
        placeholder={placeholder}
        className="border-0 bg-transparent px-0 text-sm! leading-4.5 text-secondary-foreground shadow-none placeholder:text-[#D1CFC0]/55 focus-visible:bg-transparent dark:bg-transparent dark:focus-visible:bg-transparent"
      />
    </label>
  );
}
