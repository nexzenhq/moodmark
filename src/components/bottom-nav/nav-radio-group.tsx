import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { motion } from "motion/react";

import { cn } from "@/lib/utils";

const NavRadioGroupContext = React.createContext<{ layoutId: string }>({
	layoutId: "nav-radio-indicator",
});

function NavRadioGroup({
	className,
	...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
	const layoutId = React.useId();

	return (
		<NavRadioGroupContext.Provider value={{ layoutId }}>
			<RadioGroupPrimitive.Root
				data-slot="nav-radio-group"
				orientation="horizontal"
				className={cn(
					"relative isolate flex h-full items-center rounded-md",
					className,
				)}
				{...props}
			/>
		</NavRadioGroupContext.Provider>
	);
}

function NavRadioGroupItem({
	className,
	children,
	...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
	const { layoutId } = React.useContext(NavRadioGroupContext);

	return (
		<RadioGroupPrimitive.Item
			data-slot="nav-radio-group-item"
			className={cn(
				"group/nav-radio-item relative inline-flex h-full shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding px-2 text-xs/relaxed font-semibold whitespace-nowrap text-[#D1CFC0] transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50 data-checked:text-[#F76F53] not-data-checked:bg-[#050505]/45 not-data-checked:hover:bg-[#050505]/60 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
				className,
			)}
			{...props}
		>
			<RadioGroupPrimitive.Indicator
				data-slot="nav-radio-group-indicator"
				className="absolute inset-0 -z-10"
			>
				<motion.span
					layoutId={layoutId}
					transition={{ type: "spring", bounce: 0.18, duration: 0.38 }}
					className="absolute inset-0 rounded-md bg-[#F76F53]/25 group-hover/nav-radio-item:bg-[#F76F53]/30"
				/>
			</RadioGroupPrimitive.Indicator>
			<span className="relative z-10 inline-flex items-center justify-center gap-1">
				{children}
			</span>
		</RadioGroupPrimitive.Item>
	);
}

export { NavRadioGroup, NavRadioGroupItem };
