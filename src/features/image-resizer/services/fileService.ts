import { open, save } from "@tauri-apps/plugin-dialog";
import { invokeBackend } from "../../../lib/tauri-bridge";
import type { NativeImageMetadata } from "../../../types/image";

const SUPPORTED_EXTENSIONS = ["png", "jpg", "jpeg", "webp"];

/**
 * Opens the native OS file picker and returns the selected absolute file path.
 */
export async function selectImageFile(): Promise<string | null> {
  const selected = await open({
    multiple: false,
    directory: false,
    filters: [
      {
        name: "Images",
        extensions: SUPPORTED_EXTENSIONS,
      },
    ],
  });

  if (typeof selected === "string") {
    return selected;
  }

  return null;
}

/**
 * Reads file size, name, mime type, and dimensions directly from the Rust backend
 * without loading the full pixel buffer into memory.
 */
export async function inspectImageFile(
  path: string,
): Promise<NativeImageMetadata> {
  return invokeBackend<{ path: string }, NativeImageMetadata>("inspect_image", {
    path,
  });
}

/**
 * Opens the native OS save dialog and returns the destination file path.
 */
export async function selectExportDestination(
  defaultFileName: string,
  extension: string,
): Promise<string | null> {
  return save({
    defaultPath: defaultFileName,
    filters: [
      {
        name: "Image",
        extensions: [extension],
      },
    ],
  });
}
