# ANVIL

Lightweight, offline-first desktop utility suite built with **Tauri 2**, **Rust**, **React**, **TypeScript**, **Vite**, and **Tailwind CSS v4**.

Everything runs locally on your machine with zero cloud uploads, no accounts, no ads, and no analytics.

## Features (v0.1.0)

### Image Studio
- **Image Resizer** — Resize PNG, JPG, JPEG, and WebP locally using Rust (`Lanczos3`) with aspect-ratio lock, scale presets (`25%`–`200%`), output format selection, JPEG quality slider, Split / Side-by-side Before & After preview, and native Save export.
- **Image Compressor** — Compress images locally to JPEG with quality control (`1%`–`100%`), quick presets, exact size savings, Before & After preview, and native export.
- **Format Converter** — Convert locally between PNG, JPEG, and WebP with optional JPEG quality control and size delta preview.

### PDF Studio
- **Merge PDF** — Combine multiple PDF files locally using `lopdf` with native multi-file selection, drag-and-drop, ordering controls (`↑` / `↓`), page count & size summary, and built-in export.
- **Built-in PDF Viewer** — Zero-dependency preview modal (`PdfPreview`) powered by the desktop WebView's native PDF renderer, shared across PDF Studio tools.

### Workspace
- Minimal dark monochrome glassy desktop shell
- Responsive sidebar with **Image Studio**, **PDF Studio**, and **Documents** categories
- Keyboard-navigable searchable tool launcher (`Ctrl K` on Windows/Linux, `⌘K` on macOS)
- `Esc` navigation back to Workspace (or closes active modals/drawers)

## Project Structure

```text
src/
├── components/              # Shared shell & UI (Sidebar, TopBar, CommandLauncher, PdfPreview, Icons)
├── features/
│   ├── image-resizer/       # Image Resizer (UI, hook, fileService, resizer service)
│   ├── image-compressor/    # Image Compressor (UI, hook, service)
│   ├── image-converter/     # Format Converter (UI, hook, service)
│   └── pdf-merge/           # Merge PDF (UI, hook, service)
├── hooks/                   # Shared hooks (navigation, command palette)
├── lib/                     # Tool registry, lazy view map, typed Tauri IPC bridge, helpers
└── types/                   # Explicit TypeScript contracts

src-tauri/
├── capabilities/            # Tauri 2 permissions (dialog:default, core, opener)
├── src/lib.rs               # Rust commands (inspect_image, resize_image, compress_image,
│                            # convert_image, merge_pdfs, export_resized_image, cleanup_temp_image)
├── Cargo.toml               # Rust deps (tauri protocol-asset, image, lopdf, tauri-plugin-dialog)
└── tauri.conf.json          # Window & asset protocol configuration
```

## Getting Started

```powershell
# Install frontend dependencies
pnpm install

# Run the desktop app in development mode
pnpm tauri dev

# Frontend-only browser preview (no native Rust commands)
pnpm dev

# Typecheck and build the frontend
pnpm build

# Build optimized release executable & Windows installers
pnpm tauri build
```

## Adding a New Tool

1. Add a `#[tauri::command]` handler in `src-tauri/src/lib.rs` and register it in `tauri::generate_handler![...]`.
2. Add matching TypeScript types in `src/types/`.
3. Create `src/features/<tool-id>/` with its service (using `invokeBackend` from `src/lib/tauri-bridge.ts`), hook, and page UI.
4. Add a `React.lazy` entry in `src/lib/tool-views.ts`.
5. Set `status: "ready"` in `src/lib/tool-registry.ts`.

## Design Principles

- **Offline-first & local-only:** Zero uploads, zero external APIs, zero accounts.
- **Native processing:** All image and PDF processing runs in Rust; zero JS image resizing or PDF libraries.
- **Minimal footprint:** Code-split lazy views, inline SVG icons, system fonts, and release profile optimizations (`lto`, `opt-level = 3`, `strip`).
