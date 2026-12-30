export type ConvertibleFormat = "png" | "jpeg" | "webp";

export interface ConvertResult {
  /** Preview URL of the converted image written by Rust. */
  previewUrl: string;
  /** Temporary output file path on disk (used for export and cleanup). */
  outputPath: string;
  outputSizeBytes: number;
  processingTimeMs: number;
  format: ConvertibleFormat;
  suggestedFileName: string;
}

export interface ConvertExportFeedback {
  message: string;
}
