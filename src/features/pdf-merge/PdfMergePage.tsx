import { useState } from "react";
import {
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  EyeIcon,
  FileIcon,
  LayersIcon,
  PlusIcon,
  UploadIcon,
} from "../../components/Icons";
import { PdfPreview } from "../../components/PdfPreview";
import { cn, formatBytes } from "../../lib/format";
import { usePdfMerge } from "./hooks/usePdfMerge";

const STEPS = [
  { number: "1", label: "Add PDFs", detail: "2 or more files", icon: UploadIcon },
  { number: "2", label: "Reorder", detail: "Top to bottom", icon: LayersIcon },
  { number: "3", label: "Merge & export", detail: "Single PDF output", icon: DownloadIcon },
] as const;

export default function PdfMergePage() {
  const {
    files,
    status,
    result,
    error,
    isExporting,
    isNativeDragging,
    exportFeedback,
    browsePdfs,
    removeFile,
    moveFile,
    clearAll,
    runMerge,
    runExport,
  } = usePdfMerge();

  const isProcessing = status === "processing";
  const [previewTarget, setPreviewTarget] = useState<{
    path: string;
    title: string;
  } | null>(null);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      {/* Page header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            PDF Studio
          </p>
          <h1 className="mt-1.5 text-2xl font-medium tracking-[-0.025em] text-white sm:text-[26px]">
            Merge PDF
          </h1>
          <p className="mt-1 text-[13px] text-zinc-400">
            Combine multiple PDF files in the order you choose.
          </p>
        </div>

        {files.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={browsePdfs}
              disabled={isProcessing}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 text-[12px] text-zinc-200 transition-colors hover:border-white/[0.18] hover:bg-white/[0.08] disabled:opacity-50"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add PDFs</span>
            </button>
            <button
              type="button"
              onClick={clearAll}
              disabled={isProcessing}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 text-[12px] text-zinc-400 transition-colors hover:border-white/[0.15] hover:bg-white/[0.06] hover:text-zinc-100 disabled:opacity-50"
            >
              <CloseIcon className="h-3.5 w-3.5" />
              <span>Clear all</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline error */}
      {error && (
        <p className="mb-4 rounded-xl border border-red-400/20 bg-red-500/[0.07] px-3.5 py-2 text-[12.5px] text-red-200">
          {error}
        </p>
      )}

      {files.length === 0 ? (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 py-4 sm:py-8">
          <div
            role="button"
            tabIndex={0}
            onClick={browsePdfs}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                void browsePdfs();
              }
            }}
            className={cn(
              "glass-panel group relative flex cursor-pointer items-center justify-between gap-6 overflow-hidden rounded-3xl px-8 py-12 transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 sm:px-12 sm:py-14",
              isNativeDragging
                ? "border-white/30 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                : "hover:border-white/[0.13] hover:bg-white/[0.04]",
            )}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 76% 50%, rgba(255,255,255,0.09) 0%, transparent 48%)",
              }}
            />

            <div className="relative z-10 min-w-0">
              <h2 className="text-[22px] font-medium tracking-[-0.02em] text-white sm:text-[26px]">
                {isNativeDragging ? "Release to add PDFs" : "Drop PDF files"}
              </h2>
              <p className="mt-1.5 text-[13.5px] text-zinc-400">
                Select two or more .pdf files to combine them into one document.
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <div
                className={cn(
                  "glass-tile flex h-20 w-16 items-center justify-center rounded-2xl text-zinc-100 transition-all duration-200 sm:h-24 sm:w-[76px]",
                  isNativeDragging
                    ? "scale-105 border-white/30 text-white"
                    : "group-hover:-translate-y-0.5 group-hover:border-white/20",
                )}
              >
                <PlusIcon className="h-5 w-5" />
              </div>
              <span className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/[0.12] bg-[#141418]/90 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-300 shadow-lg backdrop-blur-md">
                Browse
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STEPS.map((step) => {
              const StepIcon = step.icon;
              return (
                <div
                  key={step.number}
                  className="glass-panel flex flex-col items-center rounded-2xl px-4 py-6 text-center"
                >
                  <span className="glass-tile flex h-11 w-11 items-center justify-center rounded-xl text-zinc-200">
                    <StepIcon className="h-4 w-4" />
                  </span>
                  <p className="mt-4 text-[12.5px] font-medium text-zinc-200">
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    {step.detail}
                  </p>
                  <span className="mt-3 flex h-5 w-5 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] font-mono text-[10px] text-zinc-500">
                    {step.number}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_280px]">
          {/* Ordered file queue */}
          <div
            className={cn(
              "glass-panel divide-y divide-white/[0.06] overflow-hidden rounded-2xl transition-colors",
              isNativeDragging && "border-white/30 bg-white/[0.05]",
            )}
          >
            <div className="flex items-center justify-between px-4 py-3 text-[12px]">
              <span className="font-medium text-zinc-200">
                Merge order ({files.length} file{files.length === 1 ? "" : "s"})
              </span>
              <span className="text-zinc-500">Drop more PDFs anytime</span>
            </div>

            {files.map((file, index) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-white/[0.025]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.03] font-mono text-[11px] tabular-nums text-zinc-400">
                    {index + 1}
                  </span>
                  <FileIcon className="h-4 w-4 shrink-0 text-zinc-500" />
                  <div className="min-w-0">
                    <p
                      className="truncate text-[13px] font-medium text-zinc-100"
                      title={file.path}
                    >
                      {file.name}
                    </p>
                    <p
                      className="truncate font-mono text-[10.5px] text-zinc-500"
                      title={file.path}
                    >
                      {file.path}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewTarget({ path: file.path, title: file.name })
                    }
                    title="Preview PDF"
                    aria-label={`Preview ${file.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.025] text-zinc-400 transition-colors hover:border-white/[0.14] hover:text-zinc-100"
                  >
                    <EyeIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFile(index, -1)}
                    disabled={index === 0 || isProcessing}
                    title="Move up"
                    aria-label={`Move ${file.name} up`}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.025] text-[12px] text-zinc-400 transition-colors hover:border-white/[0.14] hover:text-zinc-100 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFile(index, 1)}
                    disabled={index === files.length - 1 || isProcessing}
                    title="Move down"
                    aria-label={`Move ${file.name} down`}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.06] bg-white/[0.025] text-[12px] text-zinc-400 transition-colors hover:border-white/[0.14] hover:text-zinc-100 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFile(file.id)}
                    disabled={isProcessing}
                    title="Remove file"
                    aria-label={`Remove ${file.name}`}
                    className="ml-1 flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 disabled:opacity-30"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Action / result sidebar */}
          <aside className="flex flex-col gap-3">
            <div className="glass-panel divide-y divide-white/[0.06] overflow-hidden rounded-2xl">
              <div className="px-4 py-3.5">
                <p className="text-[12.5px] font-medium text-zinc-200">
                  Output summary
                </p>
                <p className="mt-0.5 text-[11.5px] text-zinc-500">
                  {files.length < 2
                    ? "Add at least one more PDF to merge."
                    : `${files.length} files queued in order.`}
                </p>
              </div>

              {result && (
                <div className="space-y-2 px-4 py-3.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">Pages</span>
                    <span className="tabular-nums font-mono text-zinc-200">
                      {result.pageCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">Files merged</span>
                    <span className="tabular-nums font-mono text-zinc-200">
                      {result.fileCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">Output size</span>
                    <span className="tabular-nums font-mono text-zinc-200">
                      {formatBytes(result.outputSizeBytes)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">Time</span>
                    <span className="tabular-nums font-mono text-zinc-400">
                      {result.processingTimeMs} ms
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={runMerge}
              disabled={files.length < 2 || isProcessing}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-medium text-zinc-950 transition-all hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-950/25 border-t-zinc-950" />
                  <span>Merging…</span>
                </>
              ) : (
                <span>Merge PDFs</span>
              )}
            </button>

            <button
              type="button"
              onClick={runExport}
              disabled={!result || isExporting}
              className="glass-panel inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-medium text-zinc-100 transition-all hover:border-white/[0.15] hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <DownloadIcon className="h-4 w-4" />
              <span>{isExporting ? "Exporting…" : "Export PDF"}</span>
            </button>

            {result && (
              <button
                type="button"
                onClick={() =>
                  setPreviewTarget({
                    path: result.outputPath,
                    title: result.suggestedFileName,
                  })
                }
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] text-[12.5px] font-medium text-zinc-300 transition-colors hover:border-white/[0.15] hover:bg-white/[0.06] hover:text-white"
              >
                <EyeIcon className="h-3.5 w-3.5" />
                <span>Preview merged PDF</span>
              </button>
            )}

            {exportFeedback && (
              <div className="flex items-start gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-[12px] text-zinc-200">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <p className="leading-relaxed">{exportFeedback.message}</p>
              </div>
            )}
          </aside>
        </div>
      )}

      {previewTarget && (
        <PdfPreview
          filePath={previewTarget.path}
          title={previewTarget.title}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
