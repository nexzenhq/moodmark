import { useRef, useState, type ReactNode } from "react";
import { Download, Moon, Sun, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import {
	downloadBookmarksJson,
	getBookmarks,
	importBookmarks,
	resetBookmarks,
	resetTagsToDefault,
} from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
	id: "settings",
	label: "Settings",
	icon: "settings",
	order: 30,
} satisfies MoodmarkPageMetadata;

type PendingReset = "bookmarks" | "tags" | null;

const SettingsPage = () => {
	const { dark, toggle } = useTheme();
	const [newTab, setNewTab] = useState(true);
	const [iframeWarn, setIframeWarn] = useState(true);
	const [pendingReset, setPendingReset] = useState<PendingReset>(null);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState<string>();
	const inputRef = useRef<HTMLInputElement>(null);
	const busyRef = useRef(false);

	const run = async (task: () => Promise<string>) => {
		if (busyRef.current) return;
		busyRef.current = true;
		setBusy(true);
		setPendingReset(null);
		try {
			setMessage(await task());
		} catch (error) {
			setMessage(
				error instanceof Error ? error.message : "Something went wrong.",
			);
		} finally {
			busyRef.current = false;
			setBusy(false);
		}
	};

	const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) return;

		await run(async () => {
			let json: unknown;
			try {
				json = JSON.parse(await file.text());
			} catch {
				throw new Error("Invalid Moodmark JSON file.");
			}

			try {
				const result = await importBookmarks(json);
				if (result.imported === 0) return "No new moodmarks imported.";
				return `${result.imported} moodmark${result.imported === 1 ? "" : "s"} imported.`;
			} catch {
				throw new Error("Invalid Moodmark JSON file.");
			}
		});

		event.target.value = "";
	};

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

			<div>
				<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Library
				</p>
				<h2 className="font-instrument text-4xl italic">Data</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					JSON array of moodmarks. Same format as the previous extension.
				</p>
			</div>
			<ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card/40">
				<SettingsRow
					label="Import moodmarks"
					hint="Merges by id, skips duplicates"
					action={
						<Button
							size="sm"
							variant="outline"
							disabled={busy}
							onClick={() => inputRef.current?.click()}
						>
							<Upload data-icon="inline-start" />
							Import
						</Button>
					}
				/>
				<SettingsRow
					label="Export moodmarks"
					hint="Downloads every saved moodmark"
					action={
						<Button
							size="sm"
							variant="outline"
							disabled={busy}
							onClick={() =>
								void run(async () => {
									const bookmarks = await getBookmarks();
									downloadBookmarksJson(bookmarks);
									return bookmarks.length === 0
										? "Exported an empty library."
										: `Exported ${bookmarks.length} moodmark${bookmarks.length === 1 ? "" : "s"}.`;
								})
							}
						>
							<Download data-icon="inline-start" />
							Export
						</Button>
					}
					last
				/>
			</ul>
			<input
				ref={inputRef}
				type="file"
				accept="application/json"
				className="hidden"
				onChange={handleImport}
			/>

			<div>
				<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Danger
				</p>
				<h2 className="font-instrument text-4xl italic">Reset</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					These cannot be undone. Export first if you might want them back.
				</p>
			</div>
			<ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card/40">
				<SettingsRow
					label="Reset bookmarks"
					hint={
						pendingReset === "bookmarks"
							? "This cannot be undone"
							: "Deletes every moodmark, keeps tags"
					}
					action={
						<ConfirmAction
							armed={pendingReset === "bookmarks"}
							busy={busy}
							onArm={() => setPendingReset("bookmarks")}
							onCancel={() => setPendingReset(null)}
							onConfirm={() =>
								void run(async () => {
									await resetBookmarks();
									return "All moodmarks deleted.";
								})
							}
						/>
					}
				/>
				<SettingsRow
					label="Reset tags"
					hint={
						pendingReset === "tags"
							? "This cannot be undone"
							: "Restores defaults and strips extras"
					}
					action={
						<ConfirmAction
							armed={pendingReset === "tags"}
							busy={busy}
							onArm={() => setPendingReset("tags")}
							onCancel={() => setPendingReset(null)}
							onConfirm={() =>
								void run(async () => {
									await resetTagsToDefault();
									return "Tags reset to defaults.";
								})
							}
						/>
					}
					last
				/>
			</ul>
			{message && (
				<p className="text-center text-sm text-muted-foreground">{message}</p>
			)}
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

const ConfirmAction = ({
	armed,
	busy,
	onArm,
	onCancel,
	onConfirm,
}: {
	armed: boolean;
	busy: boolean;
	onArm: () => void;
	onCancel: () => void;
	onConfirm: () => void;
}) =>
	armed ? (
		<div className="flex items-center gap-1">
			<Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
				Cancel
			</Button>
			<Button
				size="sm"
				variant="destructive"
				disabled={busy}
				onClick={onConfirm}
			>
				Confirm
			</Button>
		</div>
	) : (
		<Button size="sm" variant="outline" disabled={busy} onClick={onArm}>
			Reset
		</Button>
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
