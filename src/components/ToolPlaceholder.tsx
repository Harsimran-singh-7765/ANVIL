import { getCategoryById } from "../lib/tool-registry";
import type { ToolDefinition } from "../types/tool";
import { ToolIcon } from "./Icons";

interface ToolPlaceholderProps {
  tool: ToolDefinition;
  onBack: () => void;
}

export function ToolPlaceholder({ tool, onBack }: ToolPlaceholderProps) {
  const category = getCategoryById(tool.category);

  return (
    <div className="animate-fade-in mx-auto flex w-full max-w-2xl flex-col px-5 py-16 sm:px-8">
      <div className="glass-panel rounded-2xl p-8 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <span className="glass-tile flex h-12 w-12 items-center justify-center rounded-2xl text-zinc-100">
            <ToolIcon icon={tool.icon} className="h-5 w-5" />
          </span>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400">
            Coming soon
          </span>
        </div>

        <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
          {category?.label ?? "Utility"}
        </p>
        <h1 className="mt-1.5 text-2xl font-medium tracking-[-0.02em] text-white">
          {tool.name}
        </h1>
        <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-zinc-400">
          {tool.description}
        </p>

        <div className="mt-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.06] px-4 text-[13px] font-medium text-zinc-100 transition-colors hover:bg-white/[0.1]"
          >
            <span>← Back to Workspace</span>
            <kbd className="rounded border border-white/[0.1] bg-black/25 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              ESC
            </kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
