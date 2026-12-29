export interface CompressResult {
  /** Preview URL of the compressed image file written by Rust. */
  previewUrl: string;
  /** Temporary output file path on disk (used for export and cleanup). */
  outputPath: string;
  originalSizeBytes: number;
  outputSizeBytes: number;
  processingTimeMs: number;
  format: string;
  suggestedFileName: string;
}

export interface CompressExportFeedback {
  message: string;
}
