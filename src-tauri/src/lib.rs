use image::codecs::jpeg::JpegEncoder;
use image::ImageFormat;
use serde::Serialize;
use std::fs::{self, File};
use std::io::BufWriter;
use std::path::{Path, PathBuf};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

const MAX_DIMENSION: u32 = 16_384;
const TEMP_SUBDIR: &str = "anvil";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ImageMetadata {
    path: String,
    name: String,
    size_bytes: u64,
    mime_type: String,
    width: u32,
    height: u32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ResizeResult {
    output_path: String,
    width: u32,
    height: u32,
    output_size_bytes: u64,
    processing_time_ms: u64,
    format: String,
}


#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CompressResult {
    output_path: String,
    original_size_bytes: u64,
    output_size_bytes: u64,
    processing_time_ms: u64,
    format: String,
}
fn normalized_extension(path: &Path) -> Option<String> {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| ext.to_ascii_lowercase())
}

fn extension_to_mime(ext: &str) -> Option<&'static str> {
    match ext {
        "png" => Some("image/png"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "webp" => Some("image/webp"),
        _ => None,
    }
}

fn resolve_target_format(input_path: &Path, requested: Option<&str>) -> Result<(&'static str, ImageFormat), String> {
    let raw = match requested {
        Some(fmt) if !fmt.trim().is_empty() && fmt != "original" => fmt.to_ascii_lowercase(),
        _ => normalized_extension(input_path)
            .ok_or_else(|| "Input image must have a supported extension (png, jpg, jpeg, webp).".to_string())?,
    };

    match raw.as_str() {
        "png" => Ok(("png", ImageFormat::Png)),
        "jpg" | "jpeg" => Ok(("jpeg", ImageFormat::Jpeg)),
        "webp" => Ok(("webp", ImageFormat::WebP)),
        other => Err(format!("Unsupported output format: {}. Supported: png, jpg, jpeg, webp.", other)),
    }
}

fn temp_output_dir() -> Result<PathBuf, String> {
    let dir = std::env::temp_dir().join(TEMP_SUBDIR);
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create temp folder: {}", e))?;
    Ok(dir)
}

fn remove_if_inside_temp(path_str: &str) {
    let temp_root = std::env::temp_dir().join(TEMP_SUBDIR);
    let candidate = PathBuf::from(path_str);

    if let (Ok(canon_root), Ok(canon_file)) = (fs::canonicalize(&temp_root), fs::canonicalize(&candidate)) {
        if canon_file.starts_with(canon_root) && canon_file.is_file() {
            let _ = fs::remove_file(canon_file);
        }
    }
}

/// Inspects basic image metadata without decoding the full pixel buffer.
#[tauri::command]
fn inspect_image(path: String) -> Result<ImageMetadata, String> {
    let file_path = Path::new(&path);

    if !file_path.is_file() {
        return Err("Selected file does not exist.".to_string());
    }

    let ext = normalized_extension(file_path)
        .ok_or_else(|| "Unsupported file format. Please choose PNG, JPG, JPEG, or WebP.".to_string())?;
    let mime_type = extension_to_mime(&ext)
        .ok_or_else(|| "Unsupported file format. Please choose PNG, JPG, JPEG, or WebP.".to_string())?
        .to_string();

    let name = file_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("image")
        .to_string();

    let size_bytes = fs::metadata(file_path)
        .map_err(|e| format!("Failed to read file metadata: {}", e))?
        .len();

    let (width, height) = image::image_dimensions(file_path)
        .map_err(|e| format!("Failed to read image dimensions: {}", e))?;

    Ok(ImageMetadata {
        path,
        name,
        size_bytes,
        mime_type,
        width,
        height,
    })
}

/// Resizes an image locally using Lanczos3 and writes the result to ANVIL's temp folder.
#[tauri::command]
async fn resize_image(
    input_path: String,
    width: u32,
    height: u32,
    output_format: Option<String>,
    quality: Option<u8>,
    previous_temp_path: Option<String>,
) -> Result<ResizeResult, String> {
    if width == 0 || height == 0 || width > MAX_DIMENSION || height > MAX_DIMENSION {
        return Err(format!("Dimensions must be between 1 and {} pixels.", MAX_DIMENSION));
    }

    tauri::async_runtime::spawn_blocking(move || {
        let started_at = Instant::now();
        let src = Path::new(&input_path);

        if !src.is_file() {
            return Err("Source image file could not be found.".to_string());
        }

        let (format_key, format) = resolve_target_format(src, output_format.as_deref())?;
        let file_ext = if format_key == "jpeg" { "jpg" } else { format_key };

        let img = image::open(src).map_err(|e| format!("Failed to open image: {}", e))?;
        let resized = img.resize_exact(width, height, image::imageops::FilterType::Lanczos3);

        let dir = temp_output_dir()?;
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let output_path = dir.join(format!("resized-{}-{}.{}", stamp, width, file_ext));

        match format {
            ImageFormat::Jpeg => {
                let file = File::create(&output_path)
                    .map_err(|e| format!("Failed to create output file: {}", e))?;
                let mut writer = BufWriter::new(file);
                let mut encoder = JpegEncoder::new_with_quality(
                    &mut writer,
                    quality.unwrap_or(85).clamp(1, 100),
                );
                // JPEG does not support alpha channels, so convert cleanly to RGB8.
                let rgb = resized.to_rgb8();
                encoder
                    .encode_image(&rgb)
                    .map_err(|e| format!("Failed to encode JPEG image: {}", e))?;
            }
            ImageFormat::Png | ImageFormat::WebP => {
                resized
                    .save_with_format(&output_path, format)
                    .map_err(|e| format!("Failed to save resized image: {}", e))?;
            }
            _ => return Err("Unsupported output format.".to_string()),
        }

        if let Some(prev) = previous_temp_path {
            remove_if_inside_temp(&prev);
        }

        let output_size_bytes = fs::metadata(&output_path)
            .map_err(|e| format!("Failed to read output file size: {}", e))?
            .len();

        let processing_time_ms = started_at.elapsed().as_millis() as u64;

        Ok(ResizeResult {
            output_path: output_path.to_string_lossy().into_owned(),
            width,
            height,
            output_size_bytes,
            processing_time_ms,
            format: format_key.to_string(),
        })
    })
    .await
    .map_err(|e| format!("Image resize task failed: {}", e))?
}

/// Copies the resized temporary file to the destination selected by the user.
#[tauri::command]
fn export_resized_image(source_path: String, destination_path: String) -> Result<u64, String> {
    let src = Path::new(&source_path);
    if !src.is_file() {
        return Err("Resized image file is no longer available. Please resize again.".to_string());
    }

    fs::copy(src, &destination_path)
        .map_err(|e| format!("Failed to save image to destination: {}", e))
}

/// Safely removes a temporary preview file if it lives inside ANVIL's temp directory.
#[tauri::command]
fn cleanup_temp_image(path: String) -> Result<(), String> {
    remove_if_inside_temp(&path);
    Ok(())
}


#[tauri::command]
async fn compress_image(
    input_path: String,
    quality: u8,
    previous_temp_path: Option<String>,
) -> Result<CompressResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        
        let started_at = Instant::now();

       
        let src = Path::new(&input_path);

        if !src.is_file() {
            return Err("Source image file could not be found.".to_string());
        }

        let original_size_bytes = fs::metadata(src)
            .map_err(|e| format!("Failed to read original file size: {}", e))?
            .len();

      
        let img = image::open(src)
            .map_err(|e| format!("Failed to open image: {}", e))?;

        let dir = temp_output_dir()?;

        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);

        let output_path = dir.join(format!("compressed-{}.jpg", stamp));

        
        let file = File::create(&output_path)
            .map_err(|e| format!("Failed to create output file: {}", e))?;

        let mut writer = BufWriter::new(file);

        let mut encoder = JpegEncoder::new_with_quality(
            &mut writer,
            quality.clamp(1, 100),
        );

        let rgb = img.to_rgb8();

        encoder
            .encode_image(&rgb)
            .map_err(|e| format!("Failed to encode JPEG image: {}", e))?;

        
        if let Some(prev) = previous_temp_path {
            remove_if_inside_temp(&prev);
        }

        
        let output_size_bytes = fs::metadata(&output_path)
            .map_err(|e| format!("Failed to read output file size: {}", e))?
            .len();

        
        let processing_time_ms = started_at.elapsed().as_millis() as u64;

        
        Ok(CompressResult {
            output_path: output_path.to_string_lossy().into_owned(),
            original_size_bytes,
            output_size_bytes,
            processing_time_ms,
            format: "jpeg".to_string(),
        })
    })
    .await
    .map_err(|e| format!("Image compression task failed: {}", e))?
}
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            inspect_image,
            resize_image,
            export_resized_image,
            cleanup_temp_image,
            compress_image,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
