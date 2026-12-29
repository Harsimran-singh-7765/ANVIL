import { useState } from "react";
import { cn, formatBytes } from "../../../lib/format";
import type { ImageAsset, ResizeResult } from "../../../types/image";
import type { ExportFeedback } from "../services/imageResizerService";
import { CheckIcon, CompareIcon, DownloadIcon } from "../../../components/Icons";

type PreviewMode = "split" | "side-by-side";

interface BeforeAfterPreviewProps {
  asset: ImageAsset;
  result: ResizeResult | null;
  isExporting: boolean;
  exportFeedback: ExportFeedback | null;
  onExport: () => void;
}

export function BeforeAfterPreview({
  asset,
  result,
  isExporting,
  exportFeedback,
  onExport,
}: BeforeAfterPreviewProps) {
  const [mode, setMode] = useState<PreviewMode>("split");
  const [sliderPercent, setSliderPercent] = useState(50);

  const sizeDelta = result ? result.outputSizeBytes - asset.sizeBytes : 0;
  const deltaLabel =
    result && asset.sizeBytes > 0
      ? `${sizeDelta <= 0 ? "" : "+"}${Math.round((sizeDelta / asset.sizeBytes) * 100)}%`
      : null;

  return (
    <div className="glass-panel flex min-h-[380px] flex-col overflow-hidden rounded-2xl">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
        <div className="flex items-center gap-2 text-[12px]">
          <span className="font-medium text-zinc-200">
            {result ? "Before / After" : "Preview"}
          </span>
          {result && (
            <span className="rounded-full border border-white/[0.09] bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-zinc-400">
              {result.mode === "mock" ? "Mock preview" : "Native output"}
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
            onClick={onExport}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.07] px-3 text-[12px] font-medium text-zinc-100 transition-all hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <DownloadIcon className="h-3.5 w-3.5" />
            <span>{isExporting ? "Exporting…" : "Export"}</span>
          </button>
        </div>
      </div>

      {/* Preview canvas area (strictly displays image URL, no JS pixel manipulation) */}
      <div className="checkerboard relative flex flex-1 items-center justify-center p-5">
        {!result ? (
          <div className="relative flex max-h-[420px] w-full items-center justify-center">
            <img
              src={asset.previewUrl}
              alt={asset.name}
              className="max-h-[400px] max-w-full rounded-lg border border-white/[0.08] object-contain shadow-2xl"
            />
            <span className="absolute bottom-3 left-3 rounded-full border border-white/[0.12] bg-black/70 px-2.5 py-1 font-mono text-[11px] text-zinc-200 tabular-nums backdrop-blur-md">
              {asset.width} × {asset.height}
            </span>
          </div>
        ) : mode === "split" ? (
          <div className="relative inline-flex max-h-[400px] w-full max-w-full select-none items-center justify-center overflow-hidden rounded-lg border border-white/[0.08]">
            {/* Before layer (full base) */}
            <img
              src={asset.previewUrl}
              alt="Original image"
              className="pointer-events-none block max-h-[400px] w-auto max-w-full object-contain"
              draggable={false}
            />

            {/* After layer (clipped horizontally by sliderPercent) */}
            <img
              src={result.previewUrl}
              alt="Target preview"
              draggable={false}
              style={{
                clipPath: `inset(0 0 0 ${sliderPercent}%)`,
              }}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            />

            {/* Vertical hairline divider & handle */}
            <div
              aria-hidden="true"
              style={{ left: `${sliderPercent}%` }}
              className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-white/80 shadow-[0_0_12px_rgba(255,255,255,0.45)]"
            >
              <span className="absolute top-1/2 left-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-[#111114]/90 text-white shadow-lg backdrop-blur-md">
                <CompareIcon className="h-3.5 w-3.5" />
              </span>
            </div>

            {/* Corner labels */}
            <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full border border-white/[0.12] bg-black/65 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-200 backdrop-blur-md">
              Original · {asset.width}×{asset.height}
            </span>
            <span className="pointer-events-none absolute top-2.5 right-2.5 rounded-full border border-white/[0.16] bg-white/90 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-950 backdrop-blur-md">
              Target · {result.targetWidth}×{result.targetHeight}
            </span>

            {/* Accessible interactive drag range overlay */}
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
                Original · {asset.width} × {asset.height} · {formatBytes(asset.sizeBytes)}
              </figcaption>
            </figure>

            <figure className="flex flex-col items-center gap-2">
              <div className="flex h-[280px] w-full items-center justify-center overflow-hidden rounded-lg border border-white/[0.14] bg-black/25 p-2">
                <img
                  src={result.previewUrl}
                  alt="Target preview"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <figcaption className="tabular-nums text-[11.5px] text-zinc-200">
                {result.mode === "mock" ? "Target (Mock)" : "Resized"} ·{" "}
                {result.targetWidth} × {result.targetHeight} ·{" "}
                {result.mode === "mock" ? "~" : ""}
                {formatBytes(result.outputSizeBytes)}
              </figcaption>
            </figure>
          </div>
        )}
      </div>

      {/* Metadata footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-white/[0.015] px-4 py-2.5 text-[11.5px]">
        {result ? (
          <>
            <div className="flex flex-wrap items-center gap-3 tabular-nums text-zinc-400">
              <span>
                {result.originalWidth}×{result.originalHeight}{" "}
                <span className="text-zinc-600">→</span>{" "}
                <span className="text-zinc-200">
                  {result.targetWidth}×{result.targetHeight}
                </span>
              </span>
              <span className="text-zinc-700">·</span>
              <span>
                {result.mode === "mock" ? "Est. " : ""}
                {formatBytes(result.outputSizeBytes)}{" "}
                {deltaLabel && (
                  <span className="font-mono text-zinc-500">({deltaLabel})</span>
                )}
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
            Adjust dimensions on the left and click Resize image to compare before &amp; after.
          </span>
        )}
      </div>

      {/* Export confirmation banner */}
      {exportFeedback && (
        <div className="flex items-start gap-2.5 border-t border-white/[0.07] bg-white/[0.04] px-4 py-2.5 text-[12px] text-zinc-200">
          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <p className="leading-relaxed">{exportFeedback.message}</p>
        </div>
      )}
    </div>
  );
}
