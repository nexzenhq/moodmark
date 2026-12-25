import { Columns3, Columns4, Grid3x3 } from "lucide-react";
import { useStore } from "@nanostores/react";
import { MediaDisplayMenu } from "@/components/bottom-nav/actions/media-display-menu";
import { SelectionMenu } from "@/components/bottom-nav/actions/select-menu";
import { TagFilterMenu } from "@/components/bottom-nav/actions/tags-menu";
import {
  NavRadioGroup,
  NavRadioGroupItem,
} from "@/components/bottom-nav/base/nav-radio-group";
import { NavSearch } from "@/components/bottom-nav/base/nav-search";
import { downloadMediaExport } from "@/lib/backup/export";
import { deleteMediaWithUndo } from "@/lib/media/delete-undo";
import {
  $mediaColumns,
  $mediaFavouriteOnly,
  $mediaQuery,
  $mediaSelectedIds,
  $mediaSelectedTags,
  $mediaVisibleIds,
  clearMediaFilters,
  MEDIA_COLUMN_COUNTS,
  setMediaColumns,
  setMediaQuery,
  setMediaSelectedIds,
  toggleMediaFavouriteOnly,
  toggleMediaSelectAll,
  toggleMediaTag,
  type MediaColumnCount,
} from "@/stores/media";

/** Lucide has no five-column icon; the 3×3 grid stands for the densest. */
const COLUMN_ICONS: Record<MediaColumnCount, typeof Columns3> = {
  3: Columns3,
  4: Columns4,
  5: Grid3x3,
};

const exportSelected = async (ids: string[]) =>
  (await downloadMediaExport(ids)) > 0;

const deleteSelected = async (ids: string[]) => {
  await deleteMediaWithUndo(ids);
  setMediaSelectedIds([]);
};

const handleColumnsChange = (value: string) => {
  const columns = Number(value) as MediaColumnCount;
  if (MEDIA_COLUMN_COUNTS.includes(columns)) setMediaColumns(columns);
};

export function MediaActions() {
  const query = useStore($mediaQuery);
  const columns = useStore($mediaColumns);
  const selectedTags = useStore($mediaSelectedTags);
  const favouriteOnly = useStore($mediaFavouriteOnly);
  const selectedIds = useStore($mediaSelectedIds);
  const visibleIds = useStore($mediaVisibleIds);

  return (
    <>
      <SelectionMenu
        noun="Item"
        pluralNoun="Items"
        selectedIds={selectedIds}
        visibleIds={visibleIds}
        onToggleSelectAll={toggleMediaSelectAll}
        exportSelected={exportSelected}
        deleteSelected={deleteSelected}
      />
      <MediaDisplayMenu />
      <NavRadioGroup
        value={String(columns)}
        onValueChange={handleColumnsChange}
        aria-label="Columns"
      >
        {MEDIA_COLUMN_COUNTS.map((count) => {
          const Icon = COLUMN_ICONS[count];
          return (
            <NavRadioGroupItem
              key={count}
              value={String(count)}
              aria-label={`${count} columns`}
            >
              <Icon className="size-4.25" />
            </NavRadioGroupItem>
          );
        })}
      </NavRadioGroup>
      <NavSearch
        value={query}
        onChange={setMediaQuery}
        placeholder="Search media..."
      />
      <TagFilterMenu
        itemsLabel="images & videos"
        selectedTags={selectedTags}
        favouriteOnly={favouriteOnly}
        clearIncludesFavourites
        onToggleTag={toggleMediaTag}
        onToggleFavouriteOnly={toggleMediaFavouriteOnly}
        onClear={clearMediaFilters}
      />
    </>
  );
}
