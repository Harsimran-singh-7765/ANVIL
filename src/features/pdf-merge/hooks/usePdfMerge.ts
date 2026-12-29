import { getCurrentWebview } from "@tauri-apps/api/webview";
import { useCallback, useEffect, useRef, useState } from "react";
import { isTauriRuntime } from "../../../lib/tauri-bridge";
import type { ProcessingStatus } from "../../../types/image";
import type {
  MergePdfResult,
  PdfExportFeedback,
  PdfInputFile,
} from "../../../types/pdf";
import {
  cleanupTempPdf,
  requestMergedPdfExport,
  requestMergePdfs,
  selectPdfFiles,
} from "../services/pdfMergeService";

function getFileNameFromPath(filePath: string): string {
  return filePath.split(/[/\\]/).pop() || filePath;
}

function isPdfPath(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(".pdf");
}

function createPdfItem(path: string): PdfInputFile {
  return {
    id: `${path}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    path,
    name: getFileNameFromPath(path),
  };
}

export function usePdfMerge() {
  const [files, setFiles] = useState<PdfInputFile[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>("idle");
  const [result, setResult] = useState<MergePdfResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isNativeDragging, setIsNativeDragging] = useState(false);
  const [exportFeedback, setExportFeedback] =
    useState<PdfExportFeedback | null>(null);

  const tempOutputPathRef = useRef<string | null>(null);

  const discardTempOutput = useCallback(() => {
    if (tempOutputPathRef.current) {
      const stale = tempOutputPathRef.current;
      tempOutputPathRef.current = null;
      void cleanupTempPdf(stale);
    }
  }, []);

  useEffect(() => {
    return () => {
      discardTempOutput();
    };
  }, [discardTempOutput]);

  const addPaths = useCallback(
    (incomingPaths: string[]) => {
      const validPaths = incomingPaths.filter(isPdfPath);
      const skippedCount = incomingPaths.length - validPaths.length;

      if (validPaths.length === 0) {
        if (incomingPaths.length > 0) {
          setError("Only PDF files (.pdf) are supported here.");
        }
        return;
      }

      setError(
        skippedCount > 0
          ? `Skipped ${skippedCount} non-PDF file${skippedCount === 1 ? "" : "s"}.`
          : null,
      );
      setExportFeedback(null);
      setResult(null);
      setStatus("idle");

      setFiles((prev) => {
        const nextItems = validPaths.map(createPdfItem);
        return [...prev, ...nextItems];
      });
    },
    [],
  );

  // Subscribe to native Tauri drag-and-drop events for real OS paths.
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
          if (payload.paths?.length) {
            addPaths(payload.paths);
          }
        }
      })
      .then((fn) => {
        if (isDisposed) fn();
        else unlisten = fn;
      })
      .catch(() => {
        // Ignore if drag-drop listener is unavailable.
      });

    return () => {
      isDisposed = true;
      unlisten?.();
    };
  }, [addPaths]);

  const browsePdfs = useCallback(async () => {
    try {
      setError(null);
      const selected = await selectPdfFiles();
      if (selected.length > 0) {
        addPaths(selected);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Failed to select PDF files.",
      );
    }
  }, [addPaths]);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((item) => item.id !== id));
    setResult(null);
    setStatus("idle");
    setExportFeedback(null);
    setError(null);
  }, []);

  const moveFile = useCallback((index: number, direction: -1 | 1) => {
    setFiles((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return next;
    });
    setResult(null);
    setStatus("idle");
    setExportFeedback(null);
  }, []);

  const clearAll = useCallback(() => {
    discardTempOutput();
    setFiles([]);
    setResult(null);
    setStatus("idle");
    setError(null);
    setExportFeedback(null);
  }, [discardTempOutput]);

  const runMerge = useCallback(async () => {
    if (files.length < 2) {
      setError("Add at least 2 PDF files to merge.");
      return;
    }

    setStatus("processing");
    setError(null);
    setExportFeedback(null);

    try {
      const nextResult = await requestMergePdfs(
        files.map((file) => file.path),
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
            : "Failed to merge PDF files.",
      );
    }
  }, [files]);

  const runExport = useCallback(async () => {
    if (!result) return;

    setIsExporting(true);
    setError(null);

    try {
      const feedback = await requestMergedPdfExport(result);
      if (feedback) {
        setExportFeedback(feedback);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Failed to export merged PDF.",
      );
    } finally {
      setIsExporting(false);
    }
  }, [result]);

  return {
    files,
    status,
    result,
    error,
    isExporting,
    isNativeDragging,
    exportFeedback,
    browsePdfs,
    removeFile,
    moveFile,
    clearAll,
    runMerge,
    runExport,
  };
}
