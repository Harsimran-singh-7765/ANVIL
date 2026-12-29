import { convertFileSrc, invoke } from "@tauri-apps/api/core";

/**
 * Detects whether the frontend is executing inside the Tauri desktop WebView.
 * Allows UI previews in a standard browser without failing on missing IPC globals.
 */
export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

/**
 * Converts an absolute local file path into a WebView-readable preview URL
 * using Tauri's local `asset:` protocol (no base64 encoding, no network).
 */
export function toPreviewUrl(filePath: string): string {
  return convertFileSrc(filePath);
}

/**
 * Typed IPC wrapper for calling Rust `#[tauri::command]` handlers.
 *
 * Example:
 * ```ts
 * const result = await invokeBackend<ResizeBackendPayload, ResizeResult>(
 *   "resize_image",
 *   payload,
 * );
 * ```
 */
export async function invokeBackend<
  TArgs extends Record<string, unknown>,
  TResult,
>(command: string, args?: TArgs): Promise<TResult> {
  if (!isTauriRuntime()) {
    throw new Error(
      `Native command "${command}" is unavailable outside the Tauri desktop runtime.`,
    );
  }
  return invoke<TResult>(command, args);
}
