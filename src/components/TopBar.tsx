import { LAUNCHER_SHORTCUT_LABEL } from "../lib/format";
import { getCategoryById, getToolById } from "../lib/tool-registry";
import type { AppRoute } from "../types/tool";
import { ChevronRightIcon, MenuIcon, SearchIcon } from "./Icons";

interface TopBarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenSidebar: () => void;
  onOpenLauncher: () => void;
}

export function TopBar({
  activeRoute,
  onNavigate,
  onOpenSidebar,
  onOpenLauncher,
}: TopBarProps) {
  const activeTool = activeRoute === "home" ? undefined : getToolById(activeRoute);
  const activeCategory = activeTool ? getCategoryById(activeTool.category) : undefined;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] bg-white/[0.015] px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 lg:hidden"
        >
          <MenuIcon className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="text-zinc-500 transition-colors hover:text-zinc-200"
          >
            Workspace
          </button>
          {activeCategory && (
            <>
              <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-zinc-700" />
              <span className="hidden text-zinc-500 sm:inline">
                {activeCategory.label}
              </span>
            </>
          )}
          <ChevronRightIcon
            className={
              activeCategory
                ? "hidden h-3.5 w-3.5 shrink-0 text-zinc-700 sm:inline"
                : "h-3.5 w-3.5 shrink-0 text-zinc-700"
            }
          />
          <span className="truncate font-medium text-zinc-100">
            {activeTool ? activeTool.name : "Home"}
          </span>
        </nav>
      </div>

      <div className="ml-3 flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenLauncher}
          className="flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 text-[12px] text-zinc-400 transition-all hover:border-white/[0.13] hover:bg-white/[0.055] hover:text-zinc-200"
        >
          <SearchIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Quick launch</span>
          <kbd className="hidden rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline">
            {LAUNCHER_SHORTCUT_LABEL}
          </kbd>
        </button>
      </div>
    </header>
  );
}
