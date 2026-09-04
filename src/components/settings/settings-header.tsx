export const SettingsHeader = () => (
	<header className="flex flex-col gap-8 xl:sticky xl:top-5">
		<div className="flex flex-col gap-3">
			<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
				Moodmark
			</p>
			<h1 className="font-instrument text-6xl leading-[0.85] italic sm:text-7xl">
				Settings<span className="font-extrabold text-primary">.</span>
			</h1>
			<p className="max-w-64 text-sm leading-relaxed text-muted-foreground">
				Tune the atmosphere, decide what appears first, and keep your collection
				portable.
			</p>
		</div>
		<div className="hidden flex-col gap-3 border-l border-border pl-4 text-xs text-muted-foreground xl:flex">
			<span>Backdrop</span>
			<span>Tags</span>
			<span>Opening view</span>
			<span>Library</span>
		</div>
	</header>
);
