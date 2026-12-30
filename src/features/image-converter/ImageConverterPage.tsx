import { CheckIcon, CloseIcon, DownloadIcon } from "../../components/Icons";
import { cn, formatBytes } from "../../lib/format";
import type { ConvertibleFormat } from "../../types/convert";
import { DropZone } from "../image-resizer/components/DropZone";
import { useImageConverter } from "./hooks/useImageConverter";

const FORMAT_OPTIONS: readonly {
  value: ConvertibleFormat;
  label: string;
  note: string;
}[] = [
  { value: "png", label: "PNG", note: "Lossless · Transparency" },
  { value: "jpeg", label: "JPEG", note: "Smaller · Lossy" },
  { value: "webp", label: "WebP", note: "Modern · Balanced" },
];

function mimeToLabel(mimeType: string): string {
  if (mimeType === "image/png") return "PNG";
  if (mimeType === "image/jpeg") return "JPEG";
  if (mimeType === "image/webp") return "WebP";
  return "IMG";
}

export default function ImageConverterPage() {
  const {
    asset,
    targetFormat,
    quality,
    status,
    result,
    error,
    isExporting,
    isNativeDragging,
    exportFeedback,
    selectAndLoadImage,
    loadFile,
    setTargetFormat,
    setQuality,
    clearImage,
    runConvert,
    runExport,
  } = useImageConverter();

  const isProcessing = status === "processing";
  const sourceLabel = asset ? mimeToLabel(asset.mimeType) : "";
  const sizeDelta =
    result && asset && asset.sizeBytes > 0
      ? Math.round(((result.outputSizeBytes - asset.sizeBytes) / asset.sizeBytes) * 100)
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
            Format Converter
          </h1>
          <p className="mt-1 text-[13px] text-zinc-400">
            Convert images locally between PNG, JPEG, and WebP.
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
          {/* Controls */}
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
                  {sourceLabel} · {asset.width} × {asset.height} px ·{" "}
                  {formatBytes(asset.sizeBytes)}
                </p>
              </div>

              {/* Target format selector */}
              <div className="space-y-2.5 px-4 py-4">
                <p className="text-[12px] font-medium text-zinc-300">
                  Convert to
                </p>
                <div className="space-y-1.5">
                  {FORMAT_OPTIONS.map((option) => {
                    const isSelected = targetFormat === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setTargetFormat(option.value)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all",
                          isSelected
                            ? "border-white/[0.2] bg-white/[0.1] text-white"
                            : "border-white/[0.06] bg-white/[0.02] text-zinc-300 hover:border-white/[0.12] hover:bg-white/[0.05]",
                        )}
                      >
                        <span className="font-mono text-[12.5px] font-medium">
                          {option.label}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {option.note}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* JPEG quality slider */}
              {targetFormat === "jpeg" && (
                <div className="space-y-2 px-4 py-3.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <label htmlFor="convert-quality" className="text-zinc-300">
                      JPEG quality
                    </label>
                    <span className="tabular-nums font-mono text-[11.5px] text-zinc-400">
                      {quality}%
                    </span>
                  </div>
                  <input
                    id="convert-quality"
                    type="range"
                    min={1}
                    max={100}
                    value={quality}
                    onChange={(event) => setQuality(Number(event.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.12] accent-white"
                  />
                </div>
              )}

              {/* Conversion summary */}
              {result && (
                <div className="flex items-center justify-between px-4 py-3.5 text-[12px]">
                  <span className="tabular-nums text-zinc-400">
                    {formatBytes(asset.sizeBytes)}{" "}
                    <span className="text-zinc-600">→</span>{" "}
                    <span className="font-medium text-zinc-100">
                      {formatBytes(result.outputSizeBytes)}
                    </span>
                  </span>
                  {sizeDelta !== null && (
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10.5px] tabular-nums",
                        sizeDelta < 0
                          ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
                          : "border-white/[0.1] bg-white/[0.04] text-zinc-300",
                      )}
                    >
                      {sizeDelta > 0 ? `+${sizeDelta}%` : `${sizeDelta}%`}
                    </span>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={runConvert}
              disabled={isProcessing}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-medium text-zinc-950 transition-all hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isProcessing ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-950/25 border-t-zinc-950" />
                  <span>Converting…</span>
                </>
              ) : (
                <span>Convert to {targetFormat.toUpperCase()}</span>
              )}
            </button>
          </aside>

          {/* Preview */}
          <div className="glass-panel flex min-h-[380px] flex-col overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
              <div className="flex items-center gap-2 text-[12px]">
                <span className="font-medium text-zinc-200">
                  {result ? "Converted preview" : "Source preview"}
                </span>
                {result && (
                  <span className="rounded-full border border-white/[0.09] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                    {sourceLabel} → {result.format}
                  </span>
                )}
              </div>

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

            <div className="checkerboard relative flex flex-1 items-center justify-center p-5">
              <img
                src={result ? result.previewUrl : asset.previewUrl}
                alt={result ? result.suggestedFileName : asset.name}
                className="max-h-[400px] max-w-full rounded-lg border border-white/[0.08] object-contain shadow-2xl"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-white/[0.015] px-4 py-2.5 text-[11.5px]">
              {result ? (
                <>
                  <div className="flex items-center gap-3 tabular-nums text-zinc-400">
                    <span>{formatBytes(result.outputSizeBytes)}</span>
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
                  Pick a target format and click Convert.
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
