import { Command, Search, Tag } from "lucide-react" // Add Command icon
import React from "react"

import { cn } from "~features/utils"

import { Button } from "./button"
import { Input } from "./input"
import { Label } from "./label"

interface SearchBarProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  placeholder?: string
  onSearch?: (query: string) => void
  onTagClick?: () => void
  onChange?: (query: string) => void
}

const SearchBar = React.forwardRef<HTMLDivElement, SearchBarProps>(
  (
    {
      className,
      placeholder = "Search 4 bookmarks...",
      onSearch,
      onTagClick,
      onChange,
      ...props
    },
    ref
  ) => {
    const [query, setQuery] = React.useState("")
    const inputRef = React.useRef<HTMLInputElement>(null)

    React.useEffect(() => {
      const handleShortcut = (e: KeyboardEvent) => {
        // Cmd+K (Mac) or Ctrl+K (Win/Linux)
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
          e.preventDefault()
          inputRef.current?.focus()
        }
      }
      window.addEventListener("keydown", handleShortcut)
      return () => window.removeEventListener("keydown", handleShortcut)
    }, [])

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newQuery = e.target.value
      setQuery(newQuery)
      onChange?.(newQuery) // Call the new onChange prop
    }

    const handleSearch = () => {
      onSearch?.(query)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        handleSearch()
      }
    }

    return (
      <div ref={ref} className={cn("plasmo-relative", className)} {...props}>
        <Label htmlFor="search-input" className="plasmo-sr-only">
          search
        </Label>
        <span className="plasmo-absolute plasmo-left-3 plasmo-top-1/2 -plasmo-translate-y-1/2 plasmo-flex plasmo-items-center plasmo-gap-1">
          <Search className="plasmo-size-5 plasmo-text-zinc-700 dark:plasmo-text-zinc-400" />
        </span>
        <span className="plasmo-absolute plasmo-right-3 plasmo-top-1/2 -plasmo-translate-y-1/2 plasmo-flex plasmo-gap-0.5 plasmo-bg-zinc-500/20 plasmo-text-zinc-700 dark:plasmo-text-zinc-400 plasmo-rounded-md plasmo-px-2 plasmo-py-0.5  plasmo-text-xs plasmo-font-mono plasmo-select-none">
          <Command className="plasmo-h-3 plasmo-w-3 plasmo-mr-0.5" />
          <span className="">K</span>
        </span>
        <Input
          id="search-input"
          type="text"
          ref={inputRef}
          placeholder={placeholder}
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          className="plasmo-bg-zinc-500/20 plasmo-text-zinc-900 hover:plasmo-bg-zinc-500/30 dark:plasmo-text-zinc-400 dark:hover:plasmo-text-zinc-100 dark:plasmo-bg-zinc-950/35 dark:hover:plasmo-bg-zinc-600/35 plasmo-pl-10 plasmo-pr-4 plasmo-py-2 plasmo-rounded-lg placeholder:plasmo-text-zinc-700 dark:placeholder:plasmo-text-zinc-400 focus-visible:plasmo-ring-offset-0 plasmo-ring-offset-white/5 plasmo-border-zinc-200/5 plasmo-h-9"
        />
      </div>
    )
  }
)

SearchBar.displayName = "SearchBar"

export { SearchBar }
