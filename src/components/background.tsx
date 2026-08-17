import { cn } from "@/lib/utils";

import bgMainDark from "~/assets/bg-main-dark.jpg";
import bgMainLight from "~/assets/bg-main-light.jpg";

type BgProps = {
	className?: string;
	dark: boolean;
};

export function Bg({ className, dark }: BgProps) {
	return (
		<div
			className={cn(
				"pointer-events-none fixed inset-0 -z-100 bg-cover bg-center bg-no-repeat select-none",
				className,
			)}
			style={{
				backgroundImage: `url(${dark ? bgMainDark : bgMainLight})`,
			}}
		/>
	);
}
