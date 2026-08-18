import { cn } from "@/lib/utils";
import { Bg } from "./background";

type RootWrapperProps = {
	className?: string;
	children: React.ReactNode;
	dark: boolean;
};

export function RootWrapper({ className, children, dark }: RootWrapperProps) {
	return (
		<div className="relative min-h-screen">
			<Bg dark={dark} />
			<div className={cn("relative z-10 min-h-screen w-full p-5", className)}>
				{children}
			</div>
		</div>
	);
}
