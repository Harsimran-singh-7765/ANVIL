import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useCallback, useEffect, useRef, useState } from "react";
import { isTauriRuntime, toPreviewUrl } from "../../../lib/tauri-bridge";
import type { CompressExportFeedback, CompressResult } from "../../../types/compress";
import type { ImageAsset, ProcessingStatus } from "../../../types/image";
import {
  inspectImageFile,
  selectImageFile,
} from "../../image-resizer/services/fileService";
import { cleanupTempImage } from "../../image-resizer/services/imageResizerService";
import {
  requestCompressedExport,
  requestImageCompress,
} from "../services/compressorService";

const DEFAULT_QUALITY = 75;
const ACCEPTED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function readImageDimensions(
  url: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not read image metadata."));
    img.src = url;
  });
}

export function useImageCompressor() {
  const [asset, setAsset] = useState<ImageAsset | null>(null);
  const [sourcePath, setSourcePath] = useState<string | null>(null);
  const [quality, setQualityState] = useState(DEFAULT_QUALITY);
  const [status, setStatus] = useState<ProcessingStatus>("idle");
  const [result, setResult] = useState<CompressResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isNativeDragging, setIsNativeDragging] = useState(false);
  const [exportFeedback, setExportFeedback] =
    useState<CompressExportFeedback | null>(null);

  const objectUrlRef = useRef<string | null>(null);
  const tempOutputPathRef = useRef<string | null>(null);

  const revokeActiveUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const discardTempOutput = useCallback(() => {
    if (tempOutputPathRef.current) {
      const stale = tempOutputPathRef.current;
      tempOutputPathRef.current = null;
      void cleanupTempImage(stale);
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeActiveUrl();
      discardTempOutput();
    };
  }, [revokeActiveUrl, discardTempOutput]);

  const loadFileFromPath = useCallback(
    async (filePath: string) => {
      setError(null);
      setExportFeedback(null);

      try {
        const meta = await inspectImageFile(filePath);

        revokeActiveUrl();
        discardTempOutput();

        setSourcePath(meta.path);
        setAsset({
          previewUrl: toPreviewUrl(meta.path),
          sourcePath: meta.path,
          name: meta.name,
          sizeBytes: meta.sizeBytes,
          mimeType: meta.mimeType,
          width: meta.width,
          height: meta.height,
          lastModified: Date.now(),
        });
        setResult(null);
        setStatus("idle");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : typeof err === "string"
              ? err
              : "Failed to load selected image.",
        );
      }
    },
    [revokeActiveUrl, discardTempOutput],
  );

  // Listen for native Tauri drag-and-drop events (real OS paths).
  useEffect(() => {
    if (!isTauriRuntime()) return;

    let isDisposed = false;
    let unlisten: (() => void) | undefined;

    getCurrentWebview()
      .onDragDropEvent((event) => {
        if (isDisposed) return;

        const payload = event.payload;
        if (payload.type === "enter" || payload.type === "over") {
          setIsNativeDragging(true);
        } else if (payload.type === "leave") {
          setIsNativeDragging(false);
        } else if (payload.type === "drop") {
          setIsNativeDragging(false);
          const droppedPath = payload.paths?.[0];
          if (droppedPath) {
            void loadFileFromPath(droppedPath);
          }
        }
      })
      .then((fn) => {
        if (isDisposed) fn();
        else unlisten = fn;
      })
      .catch(() => {
        // Ignore if WebView drag-drop listener is unavailable.
      });

    return () => {
      isDisposed = true;
      unlisten?.();
    };
  }, [loadFileFromPath]);

  const selectAndLoadImage = useCallback(async () => {
    try {
      setError(null);
      const filePath = await selectImageFile();
      if (!filePath) return;
      await loadFileFromPath(filePath);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to open file dialog.",
      );
    }
  }, [loadFileFromPath]);

  // Browser-only fallback when running `pnpm dev` outside Tauri.
  const loadFile = useCallback(
    async (file: File) => {
      setError(null);
      setExportFeedback(null);

      if (!ACCEPTED_MIME_TYPES.has(file.type)) {
        setError("Unsupported image format. Choose PNG, JPG, JPEG, or WebP.");
        return;
      }

      const previewUrl = URL.createObjectURL(file);

      try {
        const { width, height } = await readImageDimensions(previewUrl);
        revokeActiveUrl();
        discardTempOutput();
        objectUrlRef.current = previewUrl;

        setSourcePath(null);
        setAsset({
          previewUrl,
          name: file.name,
          sizeBytes: file.size,
          mimeType: file.type,
          width,
          height,
          lastModified: file.lastModified,
        });
        setResult(null);
        setStatus("idle");
      } catch (err) {
        URL.revokeObjectURL(previewUrl);
        setError(
          err instanceof Error ? err.message : "Failed to inspect image.",
        );
      }
    },
    [revokeActiveUrl, discardTempOutput],
  );

  const setQuality = useCallback((value: number) => {
    setExportFeedback(null);
    setQualityState(Math.max(1, Math.min(100, Math.round(value))));
  }, []);

  const resetQuality = useCallback(() => {
    setQualityState(DEFAULT_QUALITY);
    setExportFeedback(null);
  }, []);

  const clearImage = useCallback(() => {
    revokeActiveUrl();
    discardTempOutput();
    setSourcePath(null);
    setAsset(null);
    setResult(null);
    setStatus("idle");
    setError(null);
    setExportFeedback(null);
  }, [revokeActiveUrl, discardTempOutput]);

  const runCompress = useCallback(async () => {
    if (!asset) return;

    setStatus("processing");
    setError(null);
    setExportFeedback(null);

    try {
      const nextResult = await requestImageCompress(
        asset,
        sourcePath,
        quality,
        tempOutputPathRef.current,
      );
      tempOutputPathRef.current = nextResult.outputPath;
      setResult(nextResult);
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Compression failed.",
      );
    }
  }, [asset, sourcePath, quality]);

  const runExport = useCallback(async () => {
    if (!result) return;

    setIsExporting(true);
    setError(null);

    try {
      const feedback = await requestCompressedExport(result);
      if (feedback) {
        setExportFeedback(feedback);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Export failed.",
      );
    } finally {
      setIsExporting(false);
    }
  }, [result]);

  return {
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
  };
}
