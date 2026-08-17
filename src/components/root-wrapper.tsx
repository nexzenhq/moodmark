import { cn } from "@/lib/utils";
import { Bg } from "./background";

type RootWrapperProps = {
	className?: string;
	children: React.ReactNode;
	dark: boolean;
};

export function RootWrapper({ className, children, dark }: RootWrapperProps) {
	return (
		<div>
			<div className={cn("min-h-screen w-full p-5", className)}>{children}</div>
			<Bg dark={dark} />
		</div>
	);
}
