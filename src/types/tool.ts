export type ToolCategoryId = "image-studio" | "pdf-studio" | "documents";

export type ToolStatus = "ready" | "planned";

export type ToolIconId =
  | "resize"
  | "compress"
  | "convert"
  | "pdf-merge"
  | "pdf-split"
  | "pdf-compress"
  | "doc-convert"
  | "doc-extract";

export interface ToolCategory {
  id: ToolCategoryId;
  label: string;
  description: string;
}

/**
 * Contract for registering a desktop utility tool in ANVIL.
 * Add a new entry in `src/lib/tool-registry.ts` and register its lazy UI component
 * in `TOOL_COMPONENTS` to plug in future tools with minimal boilerplate.
 */
export interface ToolDefinition {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  category: ToolCategoryId;
  status: ToolStatus;
  icon: ToolIconId;
  /** Rust `#[tauri::command]` name wired through `src/lib/tauri-bridge.ts`. */
  backendCommand: string;
  /** Search terms used by the command palette launcher. */
  keywords: readonly string[];
  /** Optional single-character display badge for quick keyboard scanning. */
  shortcutHint?: string;
}

export type AppRoute = "home" | string;
