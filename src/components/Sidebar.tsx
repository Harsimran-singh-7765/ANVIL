import { cn } from "../lib/format";
import { TOOL_CATEGORIES, getToolsByCategory } from "../lib/tool-registry";
import { isTauriRuntime } from "../lib/tauri-bridge";
import type { AppRoute } from "../types/tool";
import { AnvilMark, CloseIcon, HomeIcon, SearchIcon, ToolIcon } from "./Icons";

interface SidebarProps {
  activeRoute: AppRoute;
  isOpen: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenLauncher: () => void;
  onClose: () => void;
}

export function Sidebar({
  activeRoute,
  isOpen,
  onNavigate,
  onOpenLauncher,
  onClose,
}: SidebarProps) {
  const isNative = isTauriRuntime();

  const content = (
    <aside className="glass-sidebar flex h-full w-60 shrink-0 flex-col justify-between select-none">
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Branding */}
        <div className="flex h-14 items-center justify-between px-4">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="group flex items-center gap-2.5 rounded-lg text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
          >
            <span className="glass-tile flex h-7 w-7 items-center justify-center rounded-lg text-white">
              <AnvilMark className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-semibold tracking-[0.14em] text-zinc-100">
              ANVIL
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 lg:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Searchable tool launcher trigger */}
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={onOpenLauncher}
            className="group flex h-8.5 w-full items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 text-[12.5px] text-zinc-400 transition-all hover:border-white/[0.12] hover:bg-white/[0.055] hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
          >
            <span className="flex items-center gap-2">
              <SearchIcon className="h-3.5 w-3.5 text-zinc-500 transition-colors group-hover:text-zinc-300" />
              <span>Search tools…</span>
            </span>
            <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Primary navigation */}
        <nav
          aria-label="Workspace navigation"
          className="flex-1 space-y-5 overflow-y-auto px-3 pb-4"
        >
          <div>
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
                activeRoute === "home"
                  ? "bg-white/[0.09] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  : "text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-100",
              )}
            >
              <HomeIcon
                className={cn(
                  "h-4 w-4 shrink-0",
                  activeRoute === "home" ? "text-white" : "text-zinc-500",
                )}
              />
              <span>Home</span>
            </button>
          </div>

          {TOOL_CATEGORIES.map((category) => {
            const tools = getToolsByCategory(category.id);
            return (
              <div key={category.id} className="space-y-1">
                <p className="px-2.5 pb-1 text-[10.5px] font-medium uppercase tracking-[0.09em] text-zinc-500">
                  {category.label}
                </p>
                {tools.map((tool) => {
                  const isActive = activeRoute === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => onNavigate(tool.id)}
                      className={cn(
                        "group flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
                        isActive
                          ? "bg-white/[0.09] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          : "text-zinc-400 hover:bg-white/[0.045] hover:text-zinc-100",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <ToolIcon
                          icon={tool.icon}
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            isActive
                              ? "text-white"
                              : "text-zinc-500 group-hover:text-zinc-300",
                          )}
                        />
                        <span className="truncate">{tool.name}</span>
                      </span>
                      {tool.status === "planned" && (
                        <span className="ml-2 shrink-0 text-[10px] text-zinc-600">
                          Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Offline status footer */}
      <div className="border-t border-white/[0.06] px-4 py-3">
        <div className="flex items-center justify-between text-[11px] text-zinc-500">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
            <span>Offline · Local</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-600">
            {isNative ? "Tauri" : "Preview"}
          </span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden h-full lg:block">{content}</div>

      {/* Narrow window drawer sidebar */}
      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
