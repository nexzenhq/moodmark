import { useStore } from "@nanostores/react";
import { getPage, PAGES } from "@/entrypoints/moodmarks/pages";
import { $page, setPage } from "@/stores/page";

export const usePages = () => PAGES;

export const usePage = () => {
  const id = useStore($page);

  return {
    id,
    page: getPage(id),
    pages: PAGES,
    setPage,
  };
};
