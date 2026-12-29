export interface PdfInputFile {
  /** Stable local ID for React rendering and reordering. */
  id: string;
  /** Real absolute filesystem path passed to the Rust `merge_pdfs` command. */
  path: string;
  name: string;
}

export interface MergePdfResult {
  /** Temporary merged PDF path returned by Rust. */
  outputPath: string;
  outputSizeBytes: number;
  pageCount: number;
  fileCount: number;
  processingTimeMs: number;
  suggestedFileName: string;
}

export interface PdfExportFeedback {
  message: string;
}
