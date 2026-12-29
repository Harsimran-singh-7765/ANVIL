import { useState } from "react";
import { cn, LAUNCHER_SHORTCUT_LABEL } from "../lib/format";
import {
  TOOL_CATEGORIES,
  TOOL_REGISTRY,
  getToolsByCategory,
} from "../lib/tool-registry";
import type { AppRoute, ToolCategoryId } from "../types/tool";
import { ChevronRightIcon, SearchIcon, ToolIcon } from "./Icons";

interface HomeDashboardProps {
  onNavigate: (route: AppRoute) => void;
  onOpenLauncher: () => void;
}

export function HomeDashboard({ onNavigate, onOpenLauncher }: HomeDashboardProps) {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategoryId | "all">("all");

  const visibleCategories =
    selectedCategory === "all"
      ? TOOL_CATEGORIES
      : TOOL_CATEGORIES.filter((cat) => cat.id === selectedCategory);

  const readyCount = TOOL_REGISTRY.filter((tool) => tool.status === "ready").length;

  return (
    <div className="animate-fade-in mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-medium tracking-[-0.025em] text-white sm:text-[28px]">
          Workspace
        </h1>
        <p className="mt-1.5 text-[13.5px] text-zinc-400">
          Choose a utility or search with <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">{LAUNCHER_SHORTCUT_LABEL}</kbd>.
        </p>
      </div>

      {/* Embedded glassy launcher bar */}
      <button
        type="button"
        onClick={onOpenLauncher}
        className="glass-panel group mt-8 flex h-12 w-full items-center justify-between rounded-xl px-4 text-left transition-all hover:border-white/[0.13] hover:bg-white/[0.045]"
      >
        <span className="flex items-center gap-3 text-[13.5px] text-zinc-400 transition-colors group-hover:text-zinc-200">
          <SearchIcon className="h-4 w-4 text-zinc-500" />
          <span>Jump to any tool or category…</span>
        </span>
        <kbd className="shrink-0 whitespace-nowrap rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-zinc-500">
          {LAUNCHER_SHORTCUT_LABEL}
        </kbd>
      </button>

      {/* Category filter pills */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "rounded-full border px-3 py-1 text-[12px] transition-all",
              selectedCategory === "all"
                ? "border-white/[0.16] bg-white/[0.1] font-medium text-white"
                : "border-transparent bg-transparent text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300",
            )}
          >
            All tools
          </button>
          {TOOL_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedCategory(category.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-[12px] transition-all",
                selectedCategory === category.id
                  ? "border-white/[0.16] bg-white/[0.1] font-medium text-white"
                  : "border-transparent bg-transparent text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300",
              )}
            >
              {category.label}
            </button>
          ))}
        </div>

        <span className="tabular-nums text-[12px] text-zinc-500">
          {readyCount} ready · {TOOL_REGISTRY.length} registered
        </span>
      </div>

      {/* Grouped hairline-divided rows (minimal glass, inspired by macOS Settings / Linear) */}
      <div className="mt-6 space-y-7">
        {visibleCategories.map((category) => {
          const tools = getToolsByCategory(category.id);
          return (
            <section key={category.id}>
              <div className="mb-2.5 flex items-baseline justify-between px-1">
                <h2 className="text-[12.5px] font-medium text-zinc-200">
                  {category.label}
                </h2>
                <p className="hidden text-[12px] text-zinc-500 sm:block">
                  {category.description}
                </p>
              </div>

              <div className="glass-panel divide-y divide-white/[0.06] overflow-hidden rounded-2xl">
                {tools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onNavigate(tool.id)}
                    className="group flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.035] focus-visible:bg-white/[0.045] focus-visible:outline-none"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="glass-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-200 transition-transform duration-150 group-hover:scale-[1.03]">
                        <ToolIcon icon={tool.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13.5px] font-medium text-zinc-100">
                            {tool.name}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                              tool.status === "ready"
                                ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
                                : "border-white/[0.07] bg-white/[0.025] text-zinc-500",
                            )}
                          >
                            {tool.status === "ready" ? "Ready" : "Planned"}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] text-zinc-500">
                          {tool.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center">
                      <ChevronRightIcon className="h-4 w-4 text-zinc-600 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-zinc-300" />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
