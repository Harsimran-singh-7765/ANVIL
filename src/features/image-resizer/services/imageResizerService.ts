import { buildOutputFileName } from "../../../lib/format";
import { invokeBackend } from "../../../lib/tauri-bridge";
import type {
  ImageAsset,
  ResizeBackendPayload,
  ResizeOptions,
  ResizeResult,
} from "../../../types/image";

/**
 * Toggle this flag once the Rust `resize_image` command is registered in `src-tauri`.
 * Keeping it isolated here prevents any backend changes from leaking into UI components.
 */
const USE_NATIVE_BACKEND = false;

const RESIZE_COMMAND = "resize_image";
const EXPORT_COMMAND = "export_resized_image";

function buildPayload(asset: ImageAsset, options: ResizeOptions): ResizeBackendPayload {
  return {
    sourceName: asset.name,
    width: options.width,
    height: options.height,
    maintainAspectRatio: options.maintainAspectRatio,
    outputFormat: options.outputFormat,
    quality: options.quality,
  };
}

/**
 * Native Tauri IPC path (ready for future Rust integration).
 * Expected Rust signature:
 *   #[tauri::command]
 *   async fn resize_image(payload: ResizeBackendPayload) -> Result<ResizeResult, String>
 */
async function resizeImageNative(payload: ResizeBackendPayload): Promise<ResizeResult> {
  return invokeBackend<Record<string, unknown>, ResizeResult>(RESIZE_COMMAND, {
    payload,
  });
}

/**
 * Temporary mock path used until the Rust backend is connected.
 * IMPORTANT: Performs zero JavaScript image processing or canvas resizing.
 * Returns the original object URL plus estimated metadata to validate the UI flow.
 */
async function resizeImageMock(
  asset: ImageAsset,
  options: ResizeOptions,
): Promise<ResizeResult> {
  const startedAt = performance.now();

  await new Promise((resolve) => {
    window.setTimeout(resolve, 420);
  });

  const pixelRatio =
    (options.width * options.height) / Math.max(1, asset.width * asset.height);
  const formatFactor =
    options.outputFormat === "webp"
      ? 0.72
      : options.outputFormat === "jpeg"
        ? 0.82
        : 1;
  const estimatedSizeBytes = Math.max(
    1024,
    Math.round(asset.sizeBytes * Math.max(0.12, pixelRatio) * formatFactor),
  );

  return {
    previewUrl: asset.previewUrl,
    originalWidth: asset.width,
    originalHeight: asset.height,
    targetWidth: options.width,
    targetHeight: options.height,
    outputFormat: options.outputFormat,
    outputSizeBytes: estimatedSizeBytes,
    processingTimeMs: Math.round(performance.now() - startedAt),
    mode: "mock",
    suggestedFileName: buildOutputFileName(
      asset.name,
      options.width,
      options.height,
      options.outputFormat,
    ),
  };
}

export async function requestImageResize(
  asset: ImageAsset,
  options: ResizeOptions,
): Promise<ResizeResult> {
  const payload = buildPayload(asset, options);

  if (USE_NATIVE_BACKEND) {
    return resizeImageNative(payload);
  }

  return resizeImageMock(asset, options);
}

export interface ExportFeedback {
  mode: "mock" | "native";
  message: string;
}

/**
 * Export boundary. When connected to Rust, this delegates native save-dialog
 * writing to `export_resized_image` without encoding images in JS.
 */
export async function requestImageExport(result: ResizeResult): Promise<ExportFeedback> {
  if (USE_NATIVE_BACKEND) {
    await invokeBackend<Record<string, unknown>, void>(EXPORT_COMMAND, {
      suggestedFileName: result.suggestedFileName,
    });
    return {
      mode: "native",
      message: `Saved ${result.suggestedFileName} locally.`,
    };
  }

  await new Promise((resolve) => {
    window.setTimeout(resolve, 220);
  });

  return {
    mode: "mock",
    message: `Mock export queued for "${result.suggestedFileName}". Connect "${EXPORT_COMMAND}" in Rust to write resized files.`,
  };
}
