export type ImageFormat = "original" | "png" | "jpeg" | "webp";

export interface ImageAsset {
  /** Local object URL strictly for browser preview (never uploaded or mutated in JS). */
  previewUrl: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  width: number;
  height: number;
  lastModified: number;
}

export interface ResizeOptions {
  width: number;
  height: number;
  maintainAspectRatio: boolean;
  outputFormat: ImageFormat;
  quality: number;
}

export interface ResizeResult {
  /** Preview URL returned by backend (in mock mode, reuses original URL without JS resizing). */
  previewUrl: string;
  originalWidth: number;
  originalHeight: number;
  targetWidth: number;
  targetHeight: number;
  outputFormat: ImageFormat;
  /** Estimated output size returned by mock or actual byte count from Rust backend. */
  outputSizeBytes: number;
  processingTimeMs: number;
  /** Explicitly indicates whether the result came from the temporary mock layer or Rust. */
  mode: "mock" | "native";
  suggestedFileName: string;
}

export type ProcessingStatus = "idle" | "processing" | "done" | "error";

export interface ResizeBackendPayload {
  sourceName: string;
  sourcePath?: string;
  width: number;
  height: number;
  maintainAspectRatio: boolean;
  outputFormat: ImageFormat;
  quality: number;
}
