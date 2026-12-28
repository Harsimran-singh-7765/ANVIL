import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../lib/format";
import { getCategoryById, searchTools } from "../lib/tool-registry";
import type { AppRoute } from "../types/tool";
import { ArrowRightIcon, HomeIcon, SearchIcon, ToolIcon } from "./Icons";

interface CommandLauncherProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (route: AppRoute) => void;
}

export function CommandLauncher({
  isOpen,
  onClose,
  onSelect,
}: CommandLauncherProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => searchTools(query), [query]);
  const showHomeItem = !query.trim() || "home dashboard overview".includes(query.trim().toLowerCase());
  const totalItems = results.length + (showHomeItem ? 1 : 0);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  function chooseIndex(index: number) {
    if (showHomeItem && index === 0) {
      onSelect("home");
      onClose();
      return;
    }
    const toolIndex = showHomeItem ? index - 1 : index;
    const tool = results[toolIndex];
    if (tool) {
      onSelect(tool.id);
      onClose();
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (totalItems > 0) setSelectedIndex((prev) => (prev + 1) % totalItems);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (totalItems > 0) setSelectedIndex((prev) => (prev - 1 + totalItems) % totalItems);
    } else if (event.key === "Enter") {
      event.preventDefault();
      chooseIndex(selectedIndex);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search tools"
    >
      <div
        className="animate-backdrop-in fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="glass-overlay animate-scale-in relative z-10 w-full max-w-lg overflow-hidden rounded-2xl">
        {/* Search input row */}
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <SearchIcon className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search tools, categories, or commands…"
            className="w-full bg-transparent text-[14px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 transition-colors hover:text-zinc-300"
          >
            ESC
          </button>
        </div>

        {/* Results list */}
        <div className="max-h-80 overflow-y-auto p-2">
          {showHomeItem && (
            <button
              type="button"
              onMouseEnter={() => setSelectedIndex(0)}
              onClick={() => chooseIndex(0)}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors",
                selectedIndex === 0 ? "bg-white/[0.08]" : "hover:bg-white/[0.04]",
              )}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-zinc-300">
                  <HomeIcon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-[13px] font-medium text-zinc-100">
                    Home Dashboard
                  </span>
                  <span className="block text-[11.5px] text-zinc-500">
                    Overview of all local utility categories
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className={cn(
                  "h-3.5 w-3.5 transition-opacity",
                  selectedIndex === 0 ? "text-zinc-300 opacity-100" : "opacity-0",
                )}
              />
            </button>
          )}

          {results.map((tool, idx) => {
            const flatIndex = showHomeItem ? idx + 1 : idx;
            const isSelected = selectedIndex === flatIndex;
            const category = getCategoryById(tool.category);

            return (
              <button
                key={tool.id}
                type="button"
                onMouseEnter={() => setSelectedIndex(flatIndex)}
                onClick={() => chooseIndex(flatIndex)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors",
                  isSelected ? "bg-white/[0.08]" : "hover:bg-white/[0.04]",
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-zinc-200">
                    <ToolIcon icon={tool.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-zinc-100">
                        {tool.name}
                      </span>
                      {category && (
                        <span className="shrink-0 text-[10.5px] text-zinc-500">
                          {category.label}
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[11.5px] text-zinc-500">
                      {tool.description}
                    </span>
                  </span>
                </span>

                <span className="ml-3 flex shrink-0 items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px]",
                      tool.status === "ready"
                        ? "border-white/[0.14] bg-white/[0.07] text-zinc-200"
                        : "border-white/[0.06] bg-white/[0.02] text-zinc-500",
                    )}
                  >
                    {tool.status === "ready" ? "Ready" : "Planned"}
                  </span>
                </span>
              </button>
            );
          })}

          {totalItems === 0 && (
            <div className="px-4 py-10 text-center">
              <p className="text-[13px] text-zinc-400">
                No tools match &ldquo;{query}&rdquo;
              </p>
              <p className="mt-1 text-[11.5px] text-zinc-600">
                Try searching for resize, pdf, convert, or compress.
              </p>
            </div>
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2 text-[11px] text-zinc-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="mr-1 rounded border border-white/[0.08] bg-white/[0.04] px-1 font-mono text-[10px]">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span>
              <kbd className="mr-1 rounded border border-white/[0.08] bg-white/[0.04] px-1 font-mono text-[10px]">
                ↵
              </kbd>
              Open
            </span>
          </div>
          <span>{results.length} tools indexed</span>
        </div>
      </div>
    </div>
  );
}
