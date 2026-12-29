import { formatBytes } from "../../../lib/format";
import {
  invokeBackend,
  isTauriRuntime,
  toPreviewUrl,
} from "../../../lib/tauri-bridge";
import type { CompressExportFeedback, CompressResult } from "../../../types/compress";
import type { ImageAsset } from "../../../types/image";
import { selectExportDestination } from "../../image-resizer/services/fileService";

interface NativeCompressResponse {
  outputPath: string;
  originalSizeBytes: number;
  outputSizeBytes: number;
  processingTimeMs: number;
  format: string;
}

function buildCompressedFileName(originalName: string, quality: number): string {
  const dotIndex = originalName.lastIndexOf(".");
  const baseName = dotIndex > 0 ? originalName.slice(0, dotIndex) : originalName;
  return `${baseName}-q${quality}.jpg`;
}

export async function requestImageCompress(
  asset: ImageAsset,
  sourcePath: string | null,
  quality: number,
  previousTempPath?: string | null,
): Promise<CompressResult> {
  if (!isTauriRuntime()) {
    throw new Error(
      "Native image compression requires running ANVIL as a desktop app (`pnpm tauri dev`).",
    );
  }

  if (!sourcePath) {
    throw new Error(
      "Missing local file path for this image. Please select or drop the image again.",
    );
  }

  const response = await invokeBackend<
    Record<string, unknown>,
    NativeCompressResponse
  >("compress_image", {
    inputPath: sourcePath,
    quality,
    previousTempPath: previousTempPath ?? undefined,
  });

  return {
    previewUrl: toPreviewUrl(response.outputPath),
    outputPath: response.outputPath,
    originalSizeBytes: response.originalSizeBytes,
    outputSizeBytes: response.outputSizeBytes,
    processingTimeMs: response.processingTimeMs,
    format: response.format,
    suggestedFileName: buildCompressedFileName(asset.name, quality),
  };
}

export async function requestCompressedExport(
  result: CompressResult,
): Promise<CompressExportFeedback | null> {
  const destination = await selectExportDestination(
    result.suggestedFileName,
    "jpg",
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
    message: `Saved ${savedName} (${formatBytes(savedBytes)}).`,
  };
}
