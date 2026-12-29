import { getCategoryById } from "../lib/tool-registry";
import type { ToolDefinition } from "../types/tool";
import { TerminalIcon, ToolIcon } from "./Icons";

interface ToolPlaceholderProps {
  tool: ToolDefinition;
  onBack: () => void;
}

export function ToolPlaceholder({ tool, onBack }: ToolPlaceholderProps) {
  const category = getCategoryById(tool.category);

  return (
    <div className="animate-fade-in mx-auto flex w-full max-w-3xl flex-col px-5 py-14 sm:px-8">
      <div className="glass-panel rounded-2xl p-8 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <span className="glass-tile flex h-12 w-12 items-center justify-center rounded-2xl text-zinc-100">
            <ToolIcon icon={tool.icon} className="h-5 w-5" />
          </span>
          <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400">
            Planned module
          </span>
        </div>

        <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
          {category?.label ?? "Utility"}
        </p>
        <h1 className="mt-1.5 text-2xl font-medium tracking-[-0.02em] text-white">
          {tool.name}
        </h1>
        <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-zinc-400">
          {tool.description} The route and command contract are pre-registered so you can wire the native Rust handler without changing the shell layout.
        </p>

        {/* Backend wiring contract */}
        <div className="mt-8 rounded-xl border border-white/[0.07] bg-black/30 p-4">
          <div className="flex items-center gap-2 text-[11.5px] text-zinc-400">
            <TerminalIcon className="h-3.5 w-3.5 text-zinc-500" />
            <span>Future Tauri IPC contract</span>
          </div>
          <div className="mt-3 divide-y divide-white/[0.06] font-mono text-[12px]">
            <div className="flex items-center justify-between gap-4 py-2">
              <span className="text-zinc-500">command</span>
              <span className="text-zinc-200">{tool.backendCommand}</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-2">
              <span className="text-zinc-500">feature dir</span>
              <span className="text-zinc-300">src/features/{tool.id}/</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-2">
              <span className="text-zinc-500">bridge</span>
              <span className="text-zinc-300">invokeBackend(&quot;{tool.backendCommand}&quot;, args)</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-3">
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
