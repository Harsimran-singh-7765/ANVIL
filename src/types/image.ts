export type ImageFormat = "original" | "png" | "jpeg" | "webp";

export interface ImageAsset {
  /** Display URL for UI preview (`convertFileSrc` in Tauri, object URL in browser fallback). */
  previewUrl: string;
  /** Real absolute filesystem path used by Rust commands (only available in Tauri runtime). */
  sourcePath?: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  width: number;
  height: number;
  lastModified: number;
}

export interface NativeImageMetadata {
  path: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  width: number;
  height: number;
}

export interface ResizeOptions {
  width: number;
  height: number;
  maintainAspectRatio: boolean;
  outputFormat: ImageFormat;
  quality: number;
}

export interface ResizeResult {
  /** Preview URL of the actual resized image written by Rust. */
  previewUrl: string;
  /** Temporary output file path on disk (used when exporting). */
  outputPath: string;
  originalWidth: number;
  originalHeight: number;
  targetWidth: number;
  targetHeight: number;
  outputFormat: ImageFormat;
  /** Actual saved byte count returned by Rust. */
  outputSizeBytes: number;
  processingTimeMs: number;
  mode: "mock" | "native";
  suggestedFileName: string;
}

export type ProcessingStatus = "idle" | "processing" | "done" | "error";

export interface ResizeBackendPayload {
  inputPath: string;
  width: number;
  height: number;
  outputFormat: ImageFormat;
  quality: number;
  previousTempPath?: string;
}
