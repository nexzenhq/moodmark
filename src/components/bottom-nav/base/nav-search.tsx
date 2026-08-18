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
				"flex h-8 min-w-40 flex-1 items-center gap-1.5 rounded-full bg-foreground/6 px-2.5",
				className,
			)}
		>
			<Search className="size-3.5 shrink-0 text-muted-foreground" />
			<Input
				type="search"
				autoComplete="off"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				placeholder={placeholder}
				className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:bg-transparent dark:bg-transparent dark:focus-visible:bg-transparent"
			/>
		</label>
	);
}
