import { AnimatePresence, motion } from "motion/react";
import { usePage } from "@/hooks/use-pages";
import { PageMenu } from "./page-menu";
import { Noise } from "./base/noise";

export function BottomNav() {
  const { id, page } = usePage();
  const { Actions } = page;

  return (
    <nav className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
      <motion.div
        layout
        layoutRoot
        transition={{
          layout: {
            type: "spring",
            stiffness: 420,
            damping: 26,
            mass: 0.75,
          },
        }}
        className="relative isolate flex h-12 items-center overflow-hidden rounded-[12px] border border-[#363636] bg-[#1F1F1F]/82 p-1.5 backdrop-blur-[32px] dark:bg-[#1F1F1F]/75"
      >
        <Noise className="-z-10" />
        <PageMenu />
        <div className="ml-1 flex h-full overflow-hidden not-has-[button]:not-has-[input]:hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={id}
              layout
              initial={{
                x: -20,
                scale: 0.94,
                opacity: 0,
              }}
              animate={{
                x: 0,
                scale: 1,
                opacity: 1,
              }}
              exit={{
                x: -20,
                scale: 0.94,
                opacity: 0,
              }}
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 28,
                mass: 0.65,
              }}
              className="flex h-full items-center gap-1"
            >
              <Actions />
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </nav>
  );
}
