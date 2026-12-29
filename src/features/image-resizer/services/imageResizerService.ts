import { buildOutputFileName, formatBytes } from "../../../lib/format";
import {
  invokeBackend,
  isTauriRuntime,
  toPreviewUrl,
} from "../../../lib/tauri-bridge";
import type {
  ImageAsset,
  ImageFormat,
  ResizeOptions,
  ResizeResult,
} from "../../../types/image";
import { selectExportDestination } from "./fileService";

interface NativeResizeResponse {
  outputPath: string;
  width: number;
  height: number;
  outputSizeBytes: number;
  processingTimeMs: number;
  format: string;
}

export interface ExportFeedback {
  mode: "native";
  message: string;
  cancelled?: boolean;
}

function formatToExtension(format: string, fallbackName: string): string {
  if (format === "jpeg" || format === "jpg") return "jpg";
  if (format === "png") return "png";
  if (format === "webp") return "webp";
  const ext = fallbackName.split(".").pop()?.toLowerCase();
  return ext === "jpeg" ? "jpg" : ext || "png";
}

function toImageFormat(format: string): ImageFormat {
  if (format === "png" || format === "jpeg" || format === "webp") {
    return format;
  }
  return "original";
}

export async function requestImageResize(
  asset: ImageAsset,
  options: ResizeOptions,
  sourcePath: string | null,
  previousTempPath?: string | null,
): Promise<ResizeResult> {
  if (!isTauriRuntime()) {
    throw new Error(
      "Native image resizing requires running ANVIL as a desktop app (`pnpm tauri dev`).",
    );
  }

  if (!sourcePath) {
    throw new Error(
      "Missing local file path for this image. Please select or drop the image again.",
    );
  }

  const response = await invokeBackend<
    Record<string, unknown>,
    NativeResizeResponse
  >("resize_image", {
    inputPath: sourcePath,
    width: options.width,
    height: options.height,
    outputFormat: options.outputFormat,
    quality: options.quality,
    previousTempPath: previousTempPath ?? undefined,
  });

  const normalizedFormat = toImageFormat(response.format);
  const suggestedFileName = buildOutputFileName(
    asset.name,
    response.width,
    response.height,
    normalizedFormat === "jpeg" ? "jpg" : normalizedFormat,
  );

  return {
    previewUrl: toPreviewUrl(response.outputPath),
    outputPath: response.outputPath,
    originalWidth: asset.width,
    originalHeight: asset.height,
    targetWidth: response.width,
    targetHeight: response.height,
    outputFormat: normalizedFormat,
    outputSizeBytes: response.outputSizeBytes,
    processingTimeMs: response.processingTimeMs,
    mode: "native",
    suggestedFileName,
  };
}

export async function requestImageExport(
  result: ResizeResult,
): Promise<ExportFeedback | null> {
  if (!result.outputPath) {
    throw new Error("No resized image is available to export.");
  }

  const extension = formatToExtension(
    result.outputFormat,
    result.suggestedFileName,
  );

  const destination = await selectExportDestination(
    result.suggestedFileName,
    extension,
  );

  if (!destination) {
    return null;
  }

  const savedBytes = await invokeBackend<Record<string, unknown>, number>(
    "export_resized_image",
    {
      sourcePath: result.outputPath,
      destinationPath: destination,
    },
  );

  const savedName = destination.split(/[/\\]/).pop() || result.suggestedFileName;

  return {
    mode: "native",
    message: `Saved ${savedName} (${formatBytes(savedBytes)}).`,
  };
}

export async function cleanupTempImage(path: string | null): Promise<void> {
  if (!path || !isTauriRuntime()) return;
  try {
    await invokeBackend<{ path: string }, void>("cleanup_temp_image", { path });
  } catch {
    // Cleanup is best-effort and should never interrupt user workflow.
  }
}
