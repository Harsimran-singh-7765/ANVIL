import { useState } from "react";
import {
  CheckIcon,
  CloseIcon,
  CompareIcon,
  DownloadIcon,
  ResetIcon,
} from "../../components/Icons";
import { cn, formatBytes } from "../../lib/format";
import { DropZone } from "../image-resizer/components/DropZone";
import { useImageCompressor } from "./hooks/useImageCompressor";

type PreviewMode = "split" | "side-by-side";

const QUALITY_PRESETS = [
  { label: "40%", value: 40 },
  { label: "60%", value: 60 },
  { label: "75%", value: 75 },
  { label: "90%", value: 90 },
] as const;

export default function ImageCompressorPage() {
  const {
    asset,
    quality,
    status,
    result,
    error,
    isExporting,
    isNativeDragging,
    exportFeedback,
    selectAndLoadImage,
    loadFile,
    setQuality,
    resetQuality,
    clearImage,
    runCompress,
    runExport,
  } = useImageCompressor();

  const [mode, setMode] = useState<PreviewMode>("split");
  const [sliderPercent, setSliderPercent] = useState(50);

  const isProcessing = status === "processing";
  const savingsPercent =
    result && result.originalSizeBytes > 0
      ? Math.round(
          ((result.originalSizeBytes - result.outputSizeBytes) /
            result.originalSizeBytes) *
            100,
        )
      : null;

  return (
    <div className="animate-fade-in mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Image Studio
          </p>
          <h1 className="mt-1.5 text-2xl font-medium tracking-[-0.025em] text-white sm:text-[26px]">
            Image Compressor
          </h1>
          <p className="mt-1 text-[13px] text-zinc-400">
            Reduce image file size locally while keeping original dimensions.
          </p>
        </div>

        {asset && (
          <button
            type="button"
            onClick={clearImage}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 text-[12px] text-zinc-400 transition-colors hover:border-white/[0.15] hover:bg-white/[0.06] hover:text-zinc-100"
          >
            <CloseIcon className="h-3.5 w-3.5" />
            <span>Replace image</span>
          </button>
        )}
      </div>

      {/* Inline error when an image is loaded */}
      {asset && error && (
        <p className="mb-4 rounded-xl border border-red-400/20 bg-red-500/[0.07] px-3.5 py-2 text-[12.5px] text-red-200">
          {error}
        </p>
      )}

      {!asset ? (
        <div className="py-4 sm:py-8">
          <DropZone
            onFileSelected={loadFile}
            onNativeBrowse={selectAndLoadImage}
            isExternalDragging={isNativeDragging}
            error={error}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_1fr]">
          {/* Controls panel */}
          <aside className="flex flex-col gap-3">
            <div className="glass-panel divide-y divide-white/[0.06] overflow-hidden rounded-2xl">
              {/* Source info */}
              <div className="px-4 py-3.5">
                <p
                  className="truncate text-[13px] font-medium text-zinc-100"
                  title={asset.name}
                >
                  {asset.name}
                </p>
                <p className="mt-0.5 tabular-nums text-[11.5px] text-zinc-500">
                  {asset.width} × {asset.height} px · {formatBytes(asset.sizeBytes)}
                </p>
              </div>

              {/* Quality slider */}
              <div className="space-y-3 px-4 py-4">
                <div className="flex items-center justify-between text-[12.5px]">
                  <label htmlFor="compress-quality" className="font-medium text-zinc-200">
                    Quality
                  </label>
                  <span className="tabular-nums font-mono text-[12px] text-zinc-300">
                    {quality}%
                  </span>
                </div>

                <input
                  id="compress-quality"
                  type="range"
                  min={1}
                  max={100}
                  value={quality}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.12] accent-white"
                />

                <div className="flex items-center justify-between text-[10.5px] text-zinc-500">
                  <span>Smaller file</span>
                  <span>Higher detail</span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {QUALITY_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setQuality(preset.value)}
                      className={cn(
                        "rounded-md border px-2 py-1 font-mono text-[11px] tabular-nums transition-all",
                        quality === preset.value
                          ? "border-white/[0.18] bg-white/[0.12] text-white"
                          : "border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/[0.12] hover:bg-white/[0.05] hover:text-zinc-200",
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size summary after compression */}
              {result && (
                <div className="flex items-center justify-between gap-2 px-4 py-3.5 text-[12px]">
                  <span className="tabular-nums text-zinc-400">
                    {formatBytes(result.originalSizeBytes)}{" "}
                    <span className="text-zinc-600">→</span>{" "}
                    <span className="font-medium text-zinc-100">
                      {formatBytes(result.outputSizeBytes)}
                    </span>
                  </span>
                  {savingsPercent !== null && (
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10.5px] tabular-nums",
                        savingsPercent > 0
                          ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
                          : "border-white/[0.1] bg-white/[0.04] text-zinc-300",
                      )}
                    >
                      {savingsPercent > 0
                        ? `-${savingsPercent}%`
                        : `+${Math.abs(savingsPercent)}%`}
                    </span>
                  )}
                </div>
              )}

              {/* Output format info */}
              <div className="flex items-center justify-between px-4 py-3.5 text-[12.5px]">
                <span className="text-zinc-400">Output format</span>
                <span className="font-mono text-[11.5px] text-zinc-200">JPEG</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={runCompress}
                disabled={isProcessing}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-medium text-zinc-950 transition-all hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isProcessing ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-950/25 border-t-zinc-950" />
                    <span>Compressing…</span>
                  </>
                ) : (
                  <span>Compress image</span>
                )}
              </button>

              <button
                type="button"
                onClick={resetQuality}
                disabled={isProcessing}
                title="Reset quality"
                aria-label="Reset quality"
                className="glass-panel inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:border-white/[0.14] hover:text-zinc-100 disabled:opacity-50"
              >
                <ResetIcon className="h-4 w-4" />
              </button>
            </div>

            <p className="px-1 text-[11px] leading-relaxed text-zinc-500">
              Compresses locally to JPEG via Rust. Original dimensions stay unchanged.
            </p>
          </aside>

          {/* Before / After Preview panel */}
          <div className="glass-panel flex min-h-[380px] flex-col overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
              <div className="flex items-center gap-2 text-[12px]">
                <span className="font-medium text-zinc-200">
                  {result ? "Before / After" : "Preview"}
                </span>
                {result && (
                  <span className="rounded-full border border-white/[0.09] bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-zinc-400">
                    Native output
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {result && (
                  <div className="flex items-center rounded-lg border border-white/[0.07] bg-black/30 p-0.5 text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => setMode("split")}
                      className={cn(
                        "rounded-md px-2.5 py-1 transition-colors",
                        mode === "split"
                          ? "bg-white/[0.12] font-medium text-white"
                          : "text-zinc-400 hover:text-zinc-200",
                      )}
                    >
                      Split
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("side-by-side")}
                      className={cn(
                        "rounded-md px-2.5 py-1 transition-colors",
                        mode === "side-by-side"
                          ? "bg-white/[0.12] font-medium text-white"
                          : "text-zinc-400 hover:text-zinc-200",
                      )}
                    >
                      Side by side
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!result || isExporting}
                  onClick={runExport}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.07] px-3 text-[12px] font-medium text-zinc-100 transition-all hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>{isExporting ? "Exporting…" : "Export"}</span>
                </button>
              </div>
            </div>

            <div className="checkerboard relative flex flex-1 items-center justify-center p-5">
              {!result ? (
                <div className="relative flex max-h-[420px] w-full items-center justify-center">
                  <img
                    src={asset.previewUrl}
                    alt={asset.name}
                    className="max-h-[400px] max-w-full rounded-lg border border-white/[0.08] object-contain shadow-2xl"
                  />
                  <span className="absolute bottom-3 left-3 rounded-full border border-white/[0.12] bg-black/70 px-2.5 py-1 font-mono text-[11px] text-zinc-200 tabular-nums backdrop-blur-md">
                    {formatBytes(asset.sizeBytes)}
                  </span>
                </div>
              ) : mode === "split" ? (
                <div className="relative inline-flex max-h-[400px] w-full max-w-full select-none items-center justify-center overflow-hidden rounded-lg border border-white/[0.08]">
                  <img
                    src={asset.previewUrl}
                    alt="Original image"
                    className="pointer-events-none block max-h-[400px] w-auto max-w-full object-contain"
                    draggable={false}
                  />
                  <img
                    src={result.previewUrl}
                    alt="Compressed preview"
                    draggable={false}
                    style={{ clipPath: `inset(0 0 0 ${sliderPercent}%)` }}
                    className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                  />
                  <div
                    aria-hidden="true"
                    style={{ left: `${sliderPercent}%` }}
                    className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-white/80 shadow-[0_0_12px_rgba(255,255,255,0.45)]"
                  >
                    <span className="absolute top-1/2 left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-[#111114]/90 text-white shadow-lg backdrop-blur-md">
                      <CompareIcon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-white/[0.12] bg-black/65 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-200 backdrop-blur-md">
                    Original · {formatBytes(result.originalSizeBytes)}
                  </span>
                  <span className="pointer-events-none absolute top-2.5 right-2.5 rounded-full border border-white/[0.16] bg-white/90 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-950 backdrop-blur-md">
                    Compressed · {formatBytes(result.outputSizeBytes)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPercent}
                    onChange={(event) => setSliderPercent(Number(event.target.value))}
                    aria-label="Before and after comparison position"
                    className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                  />
                </div>
              ) : (
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
                  <figure className="flex flex-col items-center gap-2">
                    <div className="flex h-[280px] w-full items-center justify-center overflow-hidden rounded-lg border border-white/[0.08] bg-black/25 p-2">
                      <img
                        src={asset.previewUrl}
                        alt="Original image"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <figcaption className="tabular-nums text-[11.5px] text-zinc-400">
                      Original · {formatBytes(result.originalSizeBytes)}
                    </figcaption>
                  </figure>
                  <figure className="flex flex-col items-center gap-2">
                    <div className="flex h-[280px] w-full items-center justify-center overflow-hidden rounded-lg border border-white/[0.14] bg-black/25 p-2">
                      <img
                        src={result.previewUrl}
                        alt="Compressed image"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <figcaption className="tabular-nums text-[11.5px] text-zinc-200">
                      Compressed · {formatBytes(result.outputSizeBytes)}
                    </figcaption>
                  </figure>
                </div>
              )}
            </div>

            {/* Footer metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-white/[0.015] px-4 py-2.5 text-[11.5px]">
              {result ? (
                <>
                  <div className="flex flex-wrap items-center gap-3 tabular-nums text-zinc-400">
                    <span>
                      {formatBytes(result.originalSizeBytes)}{" "}
                      <span className="text-zinc-600">→</span>{" "}
                      <span className="text-zinc-200">
                        {formatBytes(result.outputSizeBytes)}
                      </span>
                    </span>
                    <span className="text-zinc-700">·</span>
                    <span className="font-mono text-zinc-500">
                      {result.processingTimeMs} ms
                    </span>
                  </div>
                  <span className="truncate font-mono text-[11px] text-zinc-500">
                    {result.suggestedFileName}
                  </span>
                </>
              ) : (
                <span className="text-zinc-500">
                  Choose a quality level and click Compress image to compare before &amp; after.
                </span>
              )}
            </div>

            {exportFeedback && (
              <div className="flex items-start gap-2.5 border-t border-white/[0.07] bg-white/[0.04] px-4 py-2.5 text-[12px] text-zinc-200">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <p className="leading-relaxed">{exportFeedback.message}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
