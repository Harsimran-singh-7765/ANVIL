import { formatBytes } from "../../../lib/format";
import {
  invokeBackend,
  isTauriRuntime,
  toPreviewUrl,
} from "../../../lib/tauri-bridge";
import type {
  ConvertExportFeedback,
  ConvertibleFormat,
  ConvertResult,
} from "../../../types/convert";
import type { ImageAsset } from "../../../types/image";
import { selectExportDestination } from "../../image-resizer/services/fileService";

interface NativeConvertResponse {
  outputPath: string;
  outputSizeBytes: number;
  processingTimeMs: number;
  format: string;
}

function formatToExtension(format: ConvertibleFormat): string {
  return format === "jpeg" ? "jpg" : format;
}

function buildConvertedFileName(
  originalName: string,
  targetFormat: ConvertibleFormat,
): string {
  const dotIndex = originalName.lastIndexOf(".");
  const baseName = dotIndex > 0 ? originalName.slice(0, dotIndex) : originalName;
  return `${baseName}.${formatToExtension(targetFormat)}`;
}

function normalizeFormat(raw: string, fallback: ConvertibleFormat): ConvertibleFormat {
  if (raw === "png" || raw === "jpeg" || raw === "webp") {
    return raw;
  }
  return fallback;
}

export async function requestImageConvert(
  asset: ImageAsset,
  sourcePath: string | null,
  targetFormat: ConvertibleFormat,
  quality: number,
  previousTempPath?: string | null,
): Promise<ConvertResult> {
  if (!isTauriRuntime()) {
    throw new Error(
      "Native format conversion requires running ANVIL as a desktop app (`pnpm tauri dev`).",
    );
  }

  if (!sourcePath) {
    throw new Error(
      "Missing local file path for this image. Please select or drop the image again.",
    );
  }

  const response = await invokeBackend<
    Record<string, unknown>,
    NativeConvertResponse
  >("convert_image", {
    inputPath: sourcePath,
    targetFormat,
    quality: targetFormat === "jpeg" ? quality : undefined,
    previousTempPath: previousTempPath ?? undefined,
  });

  const resolvedFormat = normalizeFormat(response.format, targetFormat);

  return {
    previewUrl: toPreviewUrl(response.outputPath),
    outputPath: response.outputPath,
    outputSizeBytes: response.outputSizeBytes,
    processingTimeMs: response.processingTimeMs,
    format: resolvedFormat,
    suggestedFileName: buildConvertedFileName(asset.name, resolvedFormat),
  };
}

export async function requestConvertedExport(
  result: ConvertResult,
): Promise<ConvertExportFeedback | null> {
  const extension = formatToExtension(result.format);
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
    message: `Saved ${savedName} (${formatBytes(savedBytes)}).`,
  };
}
