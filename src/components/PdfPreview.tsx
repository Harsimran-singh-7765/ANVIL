import { useEffect } from "react";
import { toPreviewUrl } from "../lib/tauri-bridge";
import { CloseIcon, FileIcon } from "./Icons";

interface PdfPreviewProps {
  /** Real absolute filesystem path to the PDF file. */
  filePath: string;
  /** Title displayed in the preview header. */
  title: string;
  /** If provided, renders as a closeable modal; otherwise renders inline. */
  onClose?: () => void;
}

/**
 * Lightweight zero-dependency PDF viewer backed by the desktop WebView's
 * built-in PDF renderer (Edge Chromium WebView2 on Windows).
 * Shared across all PDF Studio tools (Merge, Split, Compress).
 */
export function PdfPreview({ filePath, title, onClose }: PdfPreviewProps) {
  const pdfUrl = toPreviewUrl(filePath);

  useEffect(() => {
    if (!onClose) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose]);

  const panel = (
    <div className="glass-overlay flex h-full w-full flex-col overflow-hidden rounded-2xl">
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <FileIcon className="h-4 w-4 shrink-0 text-zinc-400" />
          <span className="truncate text-[13px] font-medium text-zinc-100" title={title}>
            {title}
          </span>
        </div>

        {onClose && (
          <div className="flex shrink-0 items-center gap-2">
            <kbd className="hidden rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline">
              ESC
            </kbd>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF preview"
              className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <iframe
        src={pdfUrl}
        title={title}
        className="min-h-[460px] w-full flex-1 border-0 bg-[#141418]"
      />
    </div>
  );

  if (onClose) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={`Preview ${title}`}
      >
        <div
          className="animate-backdrop-in fixed inset-0 bg-black/70 backdrop-blur-xs"
          onClick={onClose}
          aria-hidden="true"
        />
        <div className="animate-scale-in relative z-10 h-[84vh] w-full max-w-5xl">
          {panel}
        </div>
      </div>
    );
  }

  return panel;
}
