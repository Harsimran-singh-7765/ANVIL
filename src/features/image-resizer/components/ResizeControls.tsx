import { cn, formatBytes } from "../../../lib/format";
import type {
  ImageAsset,
  ImageFormat,
  ProcessingStatus,
  ResizeOptions,
} from "../../../types/image";
import {
  LockIcon,
  ResetIcon,
  UnlockIcon,
} from "../../../components/Icons";

interface ResizeControlsProps {
  asset: ImageAsset;
  options: ResizeOptions;
  status: ProcessingStatus;
  onWidthChange: (value: number) => void;
  onHeightChange: (value: number) => void;
  onToggleAspectRatio: () => void;
  onApplyPreset: (factor: number) => void;
  onFormatChange: (format: ImageFormat) => void;
  onQualityChange: (quality: number) => void;
  onReset: () => void;
  onResize: () => void;
}

const SCALE_PRESETS = [
  { label: "25%", factor: 0.25 },
  { label: "50%", factor: 0.5 },
  { label: "75%", factor: 0.75 },
  { label: "100%", factor: 1 },
  { label: "200%", factor: 2 },
] as const;

const FORMAT_OPTIONS: readonly { value: ImageFormat; label: string }[] = [
  { value: "original", label: "Original" },
  { value: "png", label: "PNG" },
  { value: "jpeg", label: "JPEG" },
  { value: "webp", label: "WebP" },
];

export function ResizeControls({
  asset,
  options,
  status,
  onWidthChange,
  onHeightChange,
  onToggleAspectRatio,
  onApplyPreset,
  onFormatChange,
  onQualityChange,
  onReset,
  onResize,
}: ResizeControlsProps) {
  const isProcessing = status === "processing";
  const scalePercent = Math.round((options.width / Math.max(1, asset.width)) * 100);
  const showQuality =
    options.outputFormat === "jpeg" ||
    (options.outputFormat === "original" && asset.mimeType === "image/jpeg");

  return (
    <aside className="flex flex-col gap-3">
      {/* Grouped settings panel (macOS Settings hairline style) */}
      <div className="glass-panel divide-y divide-white/[0.06] overflow-hidden rounded-2xl">
        {/* Source summary */}
        <div className="px-4 py-3.5">
          <p className="truncate text-[13px] font-medium text-zinc-100" title={asset.name}>
            {asset.name}
          </p>
          <p className="mt-0.5 tabular-nums text-[11.5px] text-zinc-500">
            {asset.width} × {asset.height} px · {formatBytes(asset.sizeBytes)}
          </p>
        </div>

        {/* Dimensions */}
        <div className="space-y-3 px-4 py-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-300">
              Dimensions
            </span>
            <span className="tabular-nums font-mono text-[11px] text-zinc-500">
              {scalePercent}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[11px] text-zinc-500">Width</span>
              <div className="relative flex items-center">
                <input
                  type="number"
                  min={1}
                  max={16384}
                  value={options.width}
                  onChange={(event) => {
                    const parsed = Number(event.target.value);
                    if (Number.isFinite(parsed) && parsed > 0) {
                      onWidthChange(parsed);
                    }
                  }}
                  className="h-9 w-full rounded-lg border border-white/[0.08] bg-black/30 pl-3 pr-8 font-mono text-[13px] text-zinc-100 tabular-nums transition-colors focus:border-white/25 focus:outline-none"
                />
                <span className="pointer-events-none absolute right-2.5 font-mono text-[10.5px] text-zinc-600">
                  px
                </span>
              </div>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] text-zinc-500">Height</span>
              <div className="relative flex items-center">
                <input
                  type="number"
                  min={1}
                  max={16384}
                  value={options.height}
                  onChange={(event) => {
                    const parsed = Number(event.target.value);
                    if (Number.isFinite(parsed) && parsed > 0) {
                      onHeightChange(parsed);
                    }
                  }}
                  className="h-9 w-full rounded-lg border border-white/[0.08] bg-black/30 pl-3 pr-8 font-mono text-[13px] text-zinc-100 tabular-nums transition-colors focus:border-white/25 focus:outline-none"
                />
                <span className="pointer-events-none absolute right-2.5 font-mono text-[10.5px] text-zinc-600">
                  px
                </span>
              </div>
            </label>
          </div>

          {/* Scale presets */}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {SCALE_PRESETS.map((preset) => {
              const targetW = Math.round(asset.width * preset.factor);
              const isActive = Math.abs(options.width - targetW) <= 1;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onApplyPreset(preset.factor)}
                  className={cn(
                    "rounded-md border px-2 py-1 font-mono text-[11px] tabular-nums transition-all",
                    isActive
                      ? "border-white/[0.18] bg-white/[0.12] text-white"
                      : "border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/[0.12] hover:bg-white/[0.05] hover:text-zinc-200",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Maintain aspect ratio toggle */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            {options.maintainAspectRatio ? (
              <LockIcon className="h-3.5 w-3.5 text-zinc-200" />
            ) : (
              <UnlockIcon className="h-3.5 w-3.5 text-zinc-500" />
            )}
            <span className="text-[12.5px] text-zinc-200">
              Maintain aspect ratio
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={options.maintainAspectRatio}
            aria-label="Maintain aspect ratio"
            onClick={onToggleAspectRatio}
            className={cn(
              "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40",
              options.maintainAspectRatio
                ? "border-white/25 bg-white"
                : "border-white/[0.1] bg-white/[0.08]",
            )}
          >
            <span
              className={cn(
                "h-3.5 w-3.5 rounded-full transition-transform duration-150",
                options.maintainAspectRatio
                  ? "translate-x-[18px] bg-zinc-950"
                  : "translate-x-[2px] bg-zinc-400",
              )}
            />
          </button>
        </div>

        {/* Output format */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <label htmlFor="output-format" className="text-[12.5px] text-zinc-300">
            Output format
          </label>
          <select
            id="output-format"
            value={options.outputFormat}
            onChange={(event) => onFormatChange(event.target.value as ImageFormat)}
            className="h-8 rounded-lg border border-white/[0.08] bg-[#141418] px-2.5 text-[12px] text-zinc-200 focus:border-white/25 focus:outline-none"
          >
            {FORMAT_OPTIONS.map((fmt) => (
              <option key={fmt.value} value={fmt.value}>
                {fmt.label}
              </option>
            ))}
          </select>
        </div>

        {/* JPEG quality control */}
        {showQuality && (
          <div className="space-y-2 px-4 py-3.5">
            <div className="flex items-center justify-between text-[12.5px]">
              <label htmlFor="jpeg-quality" className="text-zinc-300">
                JPEG quality
              </label>
              <span className="tabular-nums font-mono text-[11.5px] text-zinc-400">
                {options.quality}%
              </span>
            </div>
            <input
              id="jpeg-quality"
              type="range"
              min={1}
              max={100}
              value={options.quality}
              onChange={(event) => onQualityChange(Number(event.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.12] accent-white"
            />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onResize}
          disabled={isProcessing}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 text-[13px] font-medium text-zinc-950 transition-all hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isProcessing ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-950/25 border-t-zinc-950" />
              <span>Resizing…</span>
            </>
          ) : (
            <span>Resize image</span>
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          disabled={isProcessing}
          title="Reset dimensions"
          aria-label="Reset dimensions"
          className="glass-panel inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:border-white/[0.14] hover:text-zinc-100 disabled:opacity-50"
        >
          <ResetIcon className="h-4 w-4" />
        </button>
      </div>

      {/* Native processing status */}
      <p className="px-1 text-[11px] leading-relaxed text-zinc-500">
        Processed locally with Rust using Lanczos3 resampling. Your files never leave this device.
      </p>
    </aside>
  );
}
