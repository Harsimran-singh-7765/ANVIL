import { open, save } from "@tauri-apps/plugin-dialog";
import { formatBytes } from "../../../lib/format";
import { invokeBackend, isTauriRuntime } from "../../../lib/tauri-bridge";
import type { MergePdfResult, PdfExportFeedback } from "../../../types/pdf";

interface NativeMergePdfResponse {
  outputPath: string;
  outputSizeBytes: number;
  pageCount: number;
  fileCount: number;
  processingTimeMs: number;
}

/**
 * Opens the native OS picker allowing selection of one or more PDF files.
 */
export async function selectPdfFiles(): Promise<string[]> {
  if (!isTauriRuntime()) {
    throw new Error(
      "Selecting local PDF files requires running ANVIL as a desktop app (`pnpm tauri dev`).",
    );
  }

  const selected = await open({
    multiple: true,
    directory: false,
    filters: [
      {
        name: "PDF Documents",
        extensions: ["pdf"],
      },
    ],
  });

  if (Array.isArray(selected)) {
    return selected.filter((item): item is string => typeof item === "string");
  }

  if (typeof selected === "string") {
    return [selected];
  }

  return [];
}

/**
 * Calls the Rust `merge_pdfs` command with ordered absolute PDF paths.
 */
export async function requestMergePdfs(
  inputPaths: string[],
  previousTempPath?: string | null,
): Promise<MergePdfResult> {
  if (!isTauriRuntime()) {
    throw new Error(
      "Merging PDFs requires running ANVIL as a desktop app (`pnpm tauri dev`).",
    );
  }

  if (inputPaths.length < 2) {
    throw new Error("Add at least 2 PDF files to merge.");
  }

  const response = await invokeBackend<
    Record<string, unknown>,
    NativeMergePdfResponse
  >("merge_pdfs", {
    inputPaths,
    previousTempPath: previousTempPath ?? undefined,
  });

  return {
    outputPath: response.outputPath,
    outputSizeBytes: response.outputSizeBytes,
    pageCount: response.pageCount,
    fileCount: response.fileCount,
    processingTimeMs: response.processingTimeMs,
    suggestedFileName: "merged.pdf",
  };
}

/**
 * Opens a native Save dialog and copies the merged temp PDF to the destination.
 * Reuses the existing Rust `export_resized_image` file-copy command.
 */
export async function requestMergedPdfExport(
  result: MergePdfResult,
): Promise<PdfExportFeedback | null> {
  const destination = await save({
    defaultPath: result.suggestedFileName,
    filters: [
      {
        name: "PDF Document",
        extensions: ["pdf"],
      },
    ],
  });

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

export async function cleanupTempPdf(path: string | null): Promise<void> {
  if (!path || !isTauriRuntime()) return;
  try {
    await invokeBackend<{ path: string }, void>("cleanup_temp_image", { path });
  } catch {
    // Cleanup is best-effort.
  }
}
