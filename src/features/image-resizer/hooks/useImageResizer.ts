import { useCallback, useEffect, useRef, useState } from "react";
import { clampDimension } from "../../../lib/format";
import type {
  ImageAsset,
  ImageFormat,
  ProcessingStatus,
  ResizeOptions,
  ResizeResult,
} from "../../../types/image";
import {
  requestImageExport,
  requestImageResize,
  type ExportFeedback,
} from "../services/imageResizerService";

const ACCEPTED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/bmp",
]);

function readImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      reject(new Error("Could not read image metadata."));
    };
    img.src = url;
  });
}

export function useImageResizer() {
  const [asset, setAsset] = useState<ImageAsset | null>(null);
  const [options, setOptions] = useState<ResizeOptions>({
    width: 1280,
    height: 720,
    maintainAspectRatio: true,
    outputFormat: "original",
    quality: 85,
  });
  const [status, setStatus] = useState<ProcessingStatus>("idle");
  const [result, setResult] = useState<ResizeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<ExportFeedback | null>(null);

  const objectUrlRef = useRef<string | null>(null);

  const revokeActiveUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => revokeActiveUrl, [revokeActiveUrl]);

  const loadFile = useCallback(
    async (file: File) => {
      setError(null);
      setExportFeedback(null);

      const isImage =
        ACCEPTED_MIME_TYPES.has(file.type) || file.type.startsWith("image/");
      if (!isImage) {
        setError("Unsupported file type. Drop a PNG, JPEG, WebP, or AVIF image.");
        return;
      }

      const previewUrl = URL.createObjectURL(file);

      try {
        // Strictly reads natural dimensions for UI state — zero pixel processing.
        const { width, height } = await readImageDimensions(previewUrl);
        revokeActiveUrl();
        objectUrlRef.current = previewUrl;

        const nextAsset: ImageAsset = {
          previewUrl,
          name: file.name,
          sizeBytes: file.size,
          mimeType: file.type || "image/png",
          width,
          height,
          lastModified: file.lastModified,
        };

        setAsset(nextAsset);
        setOptions((prev) => ({
          ...prev,
          width,
          height,
        }));
        setResult(null);
        setStatus("idle");
      } catch (err) {
        URL.revokeObjectURL(previewUrl);
        setError(err instanceof Error ? err.message : "Failed to inspect image.");
      }
    },
    [revokeActiveUrl],
  );

  const setWidth = useCallback(
    (rawWidth: number) => {
      const width = clampDimension(rawWidth);
      setExportFeedback(null);
      setOptions((prev) => {
        if (!prev.maintainAspectRatio || !asset || asset.width <= 0) {
          return { ...prev, width };
        }
        const ratio = asset.height / asset.width;
        return {
          ...prev,
          width,
          height: clampDimension(width * ratio),
        };
      });
    },
    [asset],
  );

  const setHeight = useCallback(
    (rawHeight: number) => {
      const height = clampDimension(rawHeight);
      setExportFeedback(null);
      setOptions((prev) => {
        if (!prev.maintainAspectRatio || !asset || asset.height <= 0) {
          return { ...prev, height };
        }
        const ratio = asset.width / asset.height;
        return {
          ...prev,
          height,
          width: clampDimension(height * ratio),
        };
      });
    },
    [asset],
  );

  const applyScalePreset = useCallback(
    (factor: number) => {
      if (!asset) return;
      setExportFeedback(null);
      setOptions((prev) => ({
        ...prev,
        width: clampDimension(asset.width * factor),
        height: clampDimension(asset.height * factor),
      }));
    },
    [asset],
  );

  const toggleAspectRatio = useCallback(() => {
    setOptions((prev) => {
      const nextMaintain = !prev.maintainAspectRatio;
      if (nextMaintain && asset && asset.width > 0) {
        const ratio = asset.height / asset.width;
        return {
          ...prev,
          maintainAspectRatio: true,
          height: clampDimension(prev.width * ratio),
        };
      }
      return { ...prev, maintainAspectRatio: nextMaintain };
    });
  }, [asset]);

  const setOutputFormat = useCallback((outputFormat: ImageFormat) => {
    setExportFeedback(null);
    setOptions((prev) => ({ ...prev, outputFormat }));
  }, []);

  const resetDimensions = useCallback(() => {
    if (!asset) return;
    setExportFeedback(null);
    setOptions((prev) => ({
      ...prev,
      width: asset.width,
      height: asset.height,
    }));
    setResult(null);
    setStatus("idle");
  }, [asset]);

  const clearImage = useCallback(() => {
    revokeActiveUrl();
    setAsset(null);
    setResult(null);
    setStatus("idle");
    setError(null);
    setExportFeedback(null);
  }, [revokeActiveUrl]);

  const runResize = useCallback(async () => {
    if (!asset) return;
    setStatus("processing");
    setError(null);
    setExportFeedback(null);

    try {
      const nextResult = await requestImageResize(asset, options);
      setResult(nextResult);
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Resize request failed.");
    }
  }, [asset, options]);

  const runExport = useCallback(async () => {
    if (!result) return;
    setIsExporting(true);
    setError(null);

    try {
      const feedback = await requestImageExport(result);
      setExportFeedback(feedback);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export request failed.");
    } finally {
      setIsExporting(false);
    }
  }, [result]);

  return {
    asset,
    options,
    status,
    result,
    error,
    isExporting,
    exportFeedback,
    loadFile,
    setWidth,
    setHeight,
    applyScalePreset,
    toggleAspectRatio,
    setOutputFormat,
    resetDimensions,
    clearImage,
    runResize,
    runExport,
  };
}
