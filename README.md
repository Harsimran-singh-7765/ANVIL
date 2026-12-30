# ANVIL

A lightweight, offline-first desktop utility app built with **Tauri 2**, **Rust**, **React**, and **Tailwind CSS**.

No cloud uploads. No accounts. No ads. Everything runs locally on your machine.

## Working Tools

- **Image Resizer** — Resize PNG, JPG, JPEG, and WebP images with aspect-ratio lock, scale presets, format output, JPEG quality control, and Split / Side-by-side Before & After preview.
- **Image Compressor** — Compress images to JPEG locally with quality control (`1%`–`100%`), presets, exact size savings, and Before & After comparison.
- **Format Converter** — Convert images locally between PNG, JPEG, and WebP with optional JPEG quality control.
- **Merge PDF** — Combine multiple PDF files into one document with drag-and-drop, reordering, page/size summary, and built-in PDF preview.

## Download

Grab the latest Windows installer (`setup.exe` or `.msi`) from the [Releases](https://github.com/Harsimran-singh-7765/ANVIL/releases) page.

## Run Locally

```powershell
# Install dependencies
pnpm install

# Start desktop app in dev mode
pnpm tauri dev

# Build release executable & installers
pnpm tauri build
```

## Shortcuts

- `Ctrl K` (`⌘K` on macOS) — Quick tool search
- `Esc` — Close modal or go back to Workspace
