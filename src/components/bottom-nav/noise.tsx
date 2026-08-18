import { cn } from "@/lib/utils";

type NoiseProps = {
	className?: string;
};

export function Noise({ className }: NoiseProps) {
	return (
		<svg
			aria-hidden
			className={cn(
				"pointer-events-none absolute inset-0 h-full w-full rounded-[inherit]",
				className,
			)}
		>
			<filter
				id="nav-noise"
				x="0"
				y="0"
				width="100%"
				height="100%"
				colorInterpolationFilters="sRGB"
			>
				{/* size 0.5 → high baseFrequency = fine grain */}
				<feTurbulence
					type="fractalNoise"
					baseFrequency="0.9"
					numOctaves="4"
					stitchTiles="stitch"
					result="n"
				/>
				{/* Mono */}
				<feColorMatrix type="saturate" values="0" in="n" result="mono" />
				{/* density 83% ≈ 5/6 of samples kept */}
				<feComponentTransfer in="mono" result="density">
					<feFuncA type="discrete" tableValues="0 1 1 1 1 1" />
				</feComponentTransfer>
				{/* black @ 70% */}
				<feColorMatrix
					in="density"
					type="matrix"
					values="
            0 0 0 0 0
            0 0 0 0 0
            0 0 0 0 0
            0 0 0 0.7 0"
				/>
			</filter>
			<rect width="100%" height="100%" filter="url(#nav-noise)" />
		</svg>
	);
}
