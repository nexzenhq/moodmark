import { Suspense } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePage } from "@/hooks/use-pages";
import { PageMenu } from "./page-menu";
import { Noise } from "./noise";
import { NavButton } from "./nav-button";
import { Menu } from "lucide-react";

export function BottomNav() {
	const { id, page } = usePage();
	const { Actions } = page;

	return (
		<nav className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
			<motion.div
				layout
				layoutRoot
				transition={{ type: "spring", bounce: 0.18, duration: 0.38 }}
				className="relative isolate flex h-12 items-center gap-1 overflow-hidden rounded-[12px] border border-[#363636] bg-[#1F1F1F]/82 p-1.5 backdrop-blur-[32px] backdrop-saturate-120 dark:bg-[#1F1F1F]/75"
			>
				<Noise className="-z-10" />
				<PageMenu />
				<div className="flex overflow-hidden">
					<AnimatePresence mode="popLayout" initial={false}>
						<motion.div
							key={id}
							layout
							initial={{ opacity: 0, filter: "blur(6px)" }}
							animate={{ opacity: 1, filter: "blur(0px)" }}
							exit={{ opacity: 0, filter: "blur(6px)" }}
							transition={{ duration: 0.18 }}
							className="flex items-center gap-1"
						>
							<Suspense fallback={null}>
								<Actions />
							</Suspense>
						</motion.div>
					</AnimatePresence>
				</div>
			</motion.div>
		</nav>
	);
}
