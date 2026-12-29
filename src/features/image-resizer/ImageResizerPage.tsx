import { CloseIcon } from "../../components/Icons";
import { BeforeAfterPreview } from "./components/BeforeAfterPreview";
import { DropZone } from "./components/DropZone";
import { ResizeControls } from "./components/ResizeControls";
import { useImageResizer } from "./hooks/useImageResizer";

export default function ImageResizerPage() {
  const {
    asset,
    options,
    status,
    result,
    error,
    isExporting,
    isNativeDragging,
    exportFeedback,
    selectAndLoadImage,
    loadFile,
    setWidth,
    setHeight,
    applyScalePreset,
    toggleAspectRatio,
    setOutputFormat,
    setQuality,
    resetDimensions,
    clearImage,
    runResize,
    runExport,
  } = useImageResizer();

  return (
    <div className="animate-fade-in mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      {/* Page header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Image Studio
          </p>
          <h1 className="mt-1.5 text-2xl font-medium tracking-[-0.025em] text-white sm:text-[26px]">
            Image Resizer
          </h1>
          <p className="mt-1 text-[13px] text-zinc-400">
            Resize images locally to exact pixel dimensions with aspect-ratio lock.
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

      {/* Inline error when an image is already loaded */}
      {asset && error && (
        <p className="mb-4 rounded-xl border border-red-400/20 bg-red-500/[0.07] px-3.5 py-2 text-[12.5px] text-red-200">
          {error}
        </p>
      )}

      {/* Workspace states */}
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
          <ResizeControls
            asset={asset}
            options={options}
            status={status}
            onWidthChange={setWidth}
            onHeightChange={setHeight}
            onToggleAspectRatio={toggleAspectRatio}
            onApplyPreset={applyScalePreset}
            onFormatChange={setOutputFormat}
            onQualityChange={setQuality}
            onReset={resetDimensions}
            onResize={runResize}
          />
          <BeforeAfterPreview
            asset={asset}
            result={result}
            isExporting={isExporting}
            exportFeedback={exportFeedback}
            onExport={runExport}
          />
        </div>
      )}
    </div>
  );
}
