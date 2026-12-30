use image::codecs::jpeg::JpegEncoder;
use image::ImageFormat;
use serde::Serialize;
use std::fs::{self, File};
use std::io::BufWriter;
use std::path::{Path, PathBuf};
use std::time::{Instant, SystemTime, UNIX_EPOCH};
use std::collections::BTreeMap;
use lopdf::{Document, Object, ObjectId};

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


#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct MergePdfResult {
    output_path: String,
    output_size_bytes: u64,
    page_count: usize,
    file_count: usize,
    processing_time_ms: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ConvertResult {
    output_path: String,
    output_size_bytes: u64,
    processing_time_ms: u64,
    format: String,
}

//----------------------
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


#[tauri::command]
async fn merge_pdfs(
    input_paths: Vec<String>,
    previous_temp_path: Option<String>,
) -> Result<MergePdfResult, String> {

    
    if input_paths.len() < 2 {
        return Err("Please select at least two PDF files.".to_string());
    }

    tauri::async_runtime::spawn_blocking(move || {

        let started_at = Instant::now();

        let mut max_id = 1;
        let mut documents_pages: BTreeMap<ObjectId, Object> = BTreeMap::new();
        let mut documents_objects: BTreeMap<ObjectId, Object> = BTreeMap::new();

        let mut page_count = 0usize;

        
        for path in &input_paths {

            let mut doc = Document::load(path)
                .map_err(|e| format!("Failed to load PDF {}: {}", path, e))?;

            
            doc.renumber_objects_with(max_id);
            max_id = doc.max_id + 1;

            let pages = doc.get_pages();

            page_count += pages.len();

            for (_, object_id) in pages {
                let page_object = doc
                    .get_object(object_id)
                    .map_err(|e| format!("Failed to read PDF page: {}", e))?
                    .to_owned();

                documents_pages.insert(object_id, page_object);
            }

            documents_objects.extend(doc.objects);
        }

       
        let mut document = Document::with_version("1.5");

        let mut catalog_object: Option<(ObjectId, Object)> = None;
        let mut pages_object: Option<(ObjectId, Object)> = None;

     
        for (object_id, object) in documents_objects {

            match object.type_name().unwrap_or(b"") {

                b"Catalog" => {
                    let id = catalog_object
                        .as_ref()
                        .map(|(id, _)| *id)
                        .unwrap_or(object_id);

                    catalog_object = Some((id, object));
                }

                b"Pages" => {
                    if let Ok(dictionary) = object.as_dict() {

                        let mut dictionary = dictionary.clone();

                        if let Some((_, old_object)) = &pages_object {
                            if let Ok(old_dictionary) = old_object.as_dict() {
                                dictionary.extend(old_dictionary);
                            }
                        }

                        let id = pages_object
                            .as_ref()
                            .map(|(id, _)| *id)
                            .unwrap_or(object_id);

                        pages_object = Some((
                            id,
                            Object::Dictionary(dictionary),
                        ));
                    }
                }

                b"Page" => {}

                b"Outlines" => {}

                b"Outline" => {}

                _ => {
                    document.objects.insert(object_id, object);
                }
            }
        }

      
        let (catalog_id, catalog_object) = catalog_object
            .ok_or_else(|| "PDF catalog not found.".to_string())?;

        let (pages_id, pages_object) = pages_object
            .ok_or_else(|| "PDF pages tree not found.".to_string())?;

      
        for (object_id, object) in &documents_pages {

            let mut dictionary = object
                .as_dict()
                .map_err(|e| format!("Invalid PDF page: {}", e))?
                .clone();

            dictionary.set("Parent", pages_id);

            document.objects.insert(
                *object_id,
                Object::Dictionary(dictionary),
            );
        }

        
        let mut pages_dictionary = pages_object
            .as_dict()
            .map_err(|e| format!("Invalid PDF pages tree: {}", e))?
            .clone();

        pages_dictionary.set("Count", page_count as u32);

        let kids = documents_pages
            .keys()
            .map(|id| Object::Reference(*id))
            .collect::<Vec<_>>();

        pages_dictionary.set("Kids", kids);

        document.objects.insert(
            pages_id,
            Object::Dictionary(pages_dictionary),
        );

        let mut catalog_dictionary = catalog_object
            .as_dict()
            .map_err(|e| format!("Invalid PDF catalog: {}", e))?
            .clone();

        catalog_dictionary.set("Pages", pages_id);

        catalog_dictionary.remove(b"Outlines");

        document.objects.insert(
            catalog_id,
            Object::Dictionary(catalog_dictionary),
        );

        document.trailer.set("Root", catalog_id);

        document.max_id = document.objects.len() as u32;
        document.renumber_objects();

        let dir = temp_output_dir()?;

        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);

        let output_path = dir.join(format!("merged-{}.pdf", stamp));

        document
            .save(&output_path)
            .map_err(|e| format!("Failed to save merged PDF: {}", e))?;

        if let Some(prev) = previous_temp_path {
            remove_if_inside_temp(&prev);
        }

        let output_size_bytes = fs::metadata(&output_path)
            .map_err(|e| format!("Failed to read output file size: {}", e))?
            .len();

        let processing_time_ms = started_at.elapsed().as_millis() as u64;

        
        Ok(MergePdfResult {
            output_path: output_path.to_string_lossy().into_owned(),
            output_size_bytes,
            page_count,
            file_count: input_paths.len(),
            processing_time_ms,
        })

    })
    .await
    .map_err(|e| format!("PDF merge task failed: {}", e))?
}



#[tauri::command]
async fn convert_image(
    input_path: String,
    target_format: String,              // "png" | "jpeg" | "webp"
    quality: Option<u8>,                // sirf JPEG ke liye
    previous_temp_path: Option<String>,
) -> Result<ConvertResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let started_at = Instant::now();
        let src = Path::new(&input_path);
        if !src.is_file() {
            return Err("Source image not found.".to_string());
        }

        
        let (format_key, format) = resolve_target_format(src, Some(&target_format))?;
        let ext = if format_key == "jpeg" { "jpg" } else { format_key };

       
        let img = image::open(src)
            .map_err(|e| format!("Failed to open image: {}", e))?;

        let dir = temp_output_dir()?;
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let output_path = dir.join(format!("converted-{}.{}", stamp, ext));

       match format {
    
    ImageFormat::Jpeg => {
       
        let file = File::create(&output_path)
            .map_err(|e| format!("Failed to create output file: {}", e))?;

       
        let mut writer = BufWriter::new(file);

        let q = quality.unwrap_or(85).clamp(1, 100);
        let mut encoder = JpegEncoder::new_with_quality(&mut writer, q);

        let rgb = img.to_rgb8();

       
        encoder
            .encode_image(&rgb)
            .map_err(|e| format!("Failed to encode JPEG: {}", e))?;
    }

  
    ImageFormat::Png | ImageFormat::WebP => {
        img.save_with_format(&output_path, format)
            .map_err(|e| format!("Failed to save image: {}", e))?;
    }


    _ => return Err("Unsupported format.".to_string()),
}     
  if let Some(prev) = previous_temp_path {
    remove_if_inside_temp(&prev);
}

        let output_size_bytes = fs::metadata(&output_path)
            .map_err(|e| format!("Failed to read output file size: {}", e))?
            .len();

        let processing_time_ms = started_at.elapsed().as_millis() as u64;

        Ok(ConvertResult {
            output_path: output_path.to_string_lossy().into_owned(),
            output_size_bytes,
            processing_time_ms,
            format: format_key.to_string(),
        })
    })
    .await
    .map_err(|e| format!("Convert task failed: {}", e))?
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
            merge_pdfs,
            convert_image,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
