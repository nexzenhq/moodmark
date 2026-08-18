import { useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
	id: "settings",
	label: "Settings",
	icon: "settings",
	order: 30,
} satisfies MoodmarkPageMetadata;

const SettingsPage = () => {
	const { dark, toggle } = useTheme();
	const [newTab, setNewTab] = useState(true);
	const [iframeWarn, setIframeWarn] = useState(true);

	return (
		<div className="mx-auto flex w-full max-w-md flex-col gap-6">
			<div>
				<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Settings
				</p>
				<h1 className="font-instrument text-4xl italic">Preferences</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Dummy toggles. Theme is real, the other two are local state.
				</p>
			</div>
			<ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card/40">
				<SettingsRow
					label="Appearance"
					hint={dark ? "Dark" : "Light"}
					action={
						<Button
							variant="ghost"
							size="icon"
							onClick={toggle}
							aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
						>
							{dark ? <Sun /> : <Moon />}
						</Button>
					}
				/>
				<SettingsRow
					label="Open moodmarks in a new tab"
					hint="Popup shortcut"
					action={
						<DummySwitch
							on={newTab}
							onToggle={() => setNewTab((value) => !value)}
						/>
					}
				/>
				<SettingsRow
					label="Warn before resizing iframes"
					hint="CPU guard"
					action={
						<DummySwitch
							on={iframeWarn}
							onToggle={() => setIframeWarn((value) => !value)}
						/>
					}
					last
				/>
			</ul>
		</div>
	);
};

export default SettingsPage;

const SettingsRow = ({
	label,
	hint,
	action,
	last,
}: {
	label: string;
	hint: string;
	action: ReactNode;
	last?: boolean;
}) => (
	<li
		className={cn(
			"flex items-center justify-between gap-4 px-4 py-3",
			!last && "border-b border-border",
		)}
	>
		<div className="flex flex-col gap-0.5">
			<p className="text-sm font-medium">{label}</p>
			<p className="text-xs text-muted-foreground">{hint}</p>
		</div>
		{action}
	</li>
);

const DummySwitch = ({
	on,
	onToggle,
}: {
	on: boolean;
	onToggle: () => void;
}) => (
	<button
		type="button"
		role="switch"
		aria-checked={on}
		onClick={onToggle}
		className={cn(
			"relative h-6 w-10 rounded-full transition-colors",
			on ? "bg-primary" : "bg-foreground/20",
		)}
	>
		<span
			className={cn(
				"absolute top-0.5 left-0.5 size-5 rounded-full bg-primary-foreground transition-transform",
				on && "translate-x-4",
			)}
		/>
	</button>
);
