import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useCallback, useEffect, useRef, useState } from "react";
import { clampDimension } from "../../../lib/format";
import { isTauriRuntime, toPreviewUrl } from "../../../lib/tauri-bridge";
import type {
  ImageAsset,
  ImageFormat,
  ProcessingStatus,
  ResizeOptions,
  ResizeResult,
} from "../../../types/image";
import { inspectImageFile, selectImageFile } from "../services/fileService";
import {
  cleanupTempImage,
  requestImageExport,
  requestImageResize,
  type ExportFeedback,
} from "../services/imageResizerService";

const ACCEPTED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function readImageDimensions(
  url: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => reject(new Error("Could not read image metadata."));
    img.src = url;
  });
}

export function useImageResizer() {
  const [asset, setAsset] = useState<ImageAsset | null>(null);
  const [sourcePath, setSourcePath] = useState<string | null>(null);
  const [isNativeDragging, setIsNativeDragging] = useState(false);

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
  const [exportFeedback, setExportFeedback] = useState<ExportFeedback | null>(
    null,
  );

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

  /**
   * Loads an image from a real absolute filesystem path (shared by both the
   * native file picker and Tauri drag-and-drop events).
   */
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

        setOptions((prev) => ({
          ...prev,
          width: meta.width,
          height: meta.height,
        }));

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

  // Subscribe to native Tauri drag-and-drop events so dropped files include real OS paths.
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
        if (isDisposed) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(() => {
        // Ignore if WebView drag-drop listener is unavailable.
      });

    return () => {
      isDisposed = true;
      unlisten?.();
    };
  }, [loadFileFromPath]);

  // Opens the native OS file picker and loads the chosen file path.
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

  // Browser-only fallback (used when previewing via `pnpm dev` outside Tauri).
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

        setOptions((prev) => ({
          ...prev,
          width,
          height,
        }));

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

  const setWidth = useCallback(
    (rawWidth: number) => {
      const width = clampDimension(rawWidth);
      setExportFeedback(null);

      setOptions((prev) => {
        if (!prev.maintainAspectRatio || !asset || asset.width <= 0) {
          return { ...prev, width };
        }
        return {
          ...prev,
          width,
          height: clampDimension((width * asset.height) / asset.width),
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
        return {
          ...prev,
          height,
          width: clampDimension((height * asset.width) / asset.height),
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
      const maintainAspectRatio = !prev.maintainAspectRatio;
      if (maintainAspectRatio && asset && asset.width > 0) {
        return {
          ...prev,
          maintainAspectRatio: true,
          height: clampDimension((prev.width * asset.height) / asset.width),
        };
      }
      return { ...prev, maintainAspectRatio };
    });
  }, [asset]);

  const setOutputFormat = useCallback((outputFormat: ImageFormat) => {
    setExportFeedback(null);
    setOptions((prev) => ({ ...prev, outputFormat }));
  }, []);

  const setQuality = useCallback((quality: number) => {
    setExportFeedback(null);
    const clamped = Math.max(1, Math.min(100, Math.round(quality)));
    setOptions((prev) => ({ ...prev, quality: clamped }));
  }, []);

  const resetDimensions = useCallback(() => {
    if (!asset) return;
    setOptions((prev) => ({
      ...prev,
      width: asset.width,
      height: asset.height,
    }));
    setResult(null);
    setStatus("idle");
    setExportFeedback(null);
    discardTempOutput();
  }, [asset, discardTempOutput]);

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

  const runResize = useCallback(async () => {
    if (!asset) return;

    setStatus("processing");
    setError(null);
    setExportFeedback(null);

    try {
      const nextResult = await requestImageResize(
        asset,
        options,
        sourcePath,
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
            : "Resize request failed.",
      );
    }
  }, [asset, options, sourcePath]);

  const runExport = useCallback(async () => {
    if (!result) return;

    setIsExporting(true);
    setError(null);

    try {
      const feedback = await requestImageExport(result);
      if (feedback) {
        setExportFeedback(feedback);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Export request failed.",
      );
    } finally {
      setIsExporting(false);
    }
  }, [result]);

  return {
    asset,
    sourcePath,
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
  };
}
