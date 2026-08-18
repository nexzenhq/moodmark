import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@nanostores/react";
import { $page } from "@/stores/page";
import { PAGE_ACTIONS } from "./actions";
import { PageMenu } from "./page-menu";

export function BottomNav() {
	const page = useStore($page);
	const Actions = PAGE_ACTIONS[page];

	return (
		<nav className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
			<motion.div
				layout
				layoutRoot
				transition={{ type: "spring", bounce: 0.18, duration: 0.38 }}
				className="flex items-center gap-1 rounded-full border border-border bg-card/80 p-1 shadow-lg backdrop-blur-xl"
			>
				<PageMenu />
				<div className="flex overflow-hidden">
					<AnimatePresence mode="popLayout" initial={false}>
						<motion.div
							key={page}
							layout
							initial={{ opacity: 0, filter: "blur(6px)" }}
							animate={{ opacity: 1, filter: "blur(0px)" }}
							exit={{ opacity: 0, filter: "blur(6px)" }}
							transition={{ duration: 0.18 }}
							className="flex items-center gap-1"
						>
							<Actions />
						</motion.div>
					</AnimatePresence>
				</div>
			</motion.div>
		</nav>
	);
}
