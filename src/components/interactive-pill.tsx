import { useEffect, useRef, useState } from "react";
import { Pencil, Trash } from "lucide-react";
import { badgeVariants } from "@/components/ui/badge";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuGroup,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";

type InteractivePillProps = {
	tag: string;
	selected: boolean;
	editing: boolean;
	onClick: () => void;
	onEdit: () => void;
	onDelete: () => void;
	onRename: (next: string) => void;
	onCancelEdit: () => void;
};

export const InteractivePill = ({
	tag,
	selected,
	editing,
	onClick,
	onEdit,
	onDelete,
	onRename,
	onCancelEdit,
}: InteractivePillProps) => {
	const [draft, setDraft] = useState(tag);
	const [menuOpen, setMenuOpen] = useState(false);
	const skipCloseFocusRef = useRef(false);
	const ignoreBlurRef = useRef(false);

	useEffect(() => {
		setDraft(tag);
		ignoreBlurRef.current = false;
		setMenuOpen(false);
	}, [tag, editing]);

	const commitRename = () => {
		const next = draft.trim();
		if (!next || next === tag) {
			onCancelEdit();
			return;
		}
		onRename(next);
	};

	if (editing) {
		return (
			<span
				className={cn(
					badgeVariants({ variant: selected ? "default" : "secondary" }),
					"min-w-8 cursor-text text-[11px]",
					selected && "font-bold",
				)}
			>
				<span className="relative inline-block">
					<span aria-hidden className="invisible whitespace-pre">
						{draft || " "}
					</span>
					<input
						autoFocus
						aria-label={`Rename tag ${tag}`}
						value={draft}
						className="leading-inherit absolute inset-0 size-full border-0 p-0 font-[inherit] text-[length:inherit] outline-none"
						onChange={(event) => setDraft(event.target.value)}
						onBlur={() => {
							if (ignoreBlurRef.current) return;
							commitRename();
						}}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								event.preventDefault();
								event.currentTarget.blur();
							}
							if (event.key === "Escape") {
								event.preventDefault();
								ignoreBlurRef.current = true;
								onCancelEdit();
							}
						}}
					/>
				</span>
			</span>
		);
	}

	return (
		<ContextMenu onOpenChange={setMenuOpen}>
			<ContextMenuTrigger asChild>
				<button
					type="button"
					onClick={onClick}
					className={cn(
						badgeVariants({ variant: selected ? "default" : "secondary" }),
						"text-[11px]",
						selected && "font-bold",
						menuOpen && "opacity-40",
					)}
				>
					{tag}
				</button>
			</ContextMenuTrigger>
			<ContextMenuContent
				onCloseAutoFocus={(event) => {
					if (skipCloseFocusRef.current) {
						event.preventDefault();
						skipCloseFocusRef.current = false;
					}
				}}
			>
				<ContextMenuGroup>
					<ContextMenuItem
						onSelect={() => {
							skipCloseFocusRef.current = true;
							onEdit();
						}}
					>
						<Pencil />
						Edit
					</ContextMenuItem>
					<ContextMenuItem variant="destructive" onSelect={onDelete}>
						<Trash />
						Delete
					</ContextMenuItem>
				</ContextMenuGroup>
			</ContextMenuContent>
		</ContextMenu>
	);
};
