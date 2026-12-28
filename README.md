# ANVIL

Offline-first desktop utility suite built with **Tauri 2**, **React**, **TypeScript**, **Vite**, and **Tailwind CSS v4**.

All tools are designed to run locally through native Rust commands with zero external APIs, no accounts, and no file uploads.

## Current Status

- Minimal dark monochrome glassy desktop shell
- Responsive sidebar with **Image Studio**, **PDF Studio**, and **Documents** categories
- Global searchable tool launcher (`Ctrl+K` / `Cmd+K`) with keyboard navigation
- Home dashboard with category filters and command contract overview
- **Image Resizer** UI:
  - Drag-and-drop / file picker upload zone
  - Local image preview and natural dimension inspection
  - Width and height controls with scale presets (`25%`–`200%`)
  - Maintain aspect ratio toggle
  - Output format metadata selector
  - Before / After comparison (`Split` slider and `Side by side` modes)
  - Isolated mock processing and export service (no JS image processing)

## Project Structure

```text
src/
├── components/              # Reusable shell and UI components
│   ├── CommandLauncher.tsx  # Searchable Ctrl/Cmd+K tool launcher
│   ├── HomeDashboard.tsx    # Workspace overview & tool list
│   ├── Icons.tsx            # Inline SVG icons (zero icon library dep)
│   ├── Sidebar.tsx          # Glassy navigation sidebar & branding
│   ├── ToolPlaceholder.tsx  # Pre-wired view for planned tools
│   └── TopBar.tsx           # Breadcrumbs, mobile drawer & quick launch
├── features/
│   └── image-resizer/       # Image Resizer feature module
│       ├── components/      # DropZone, ResizeControls, BeforeAfterPreview
│       ├── hooks/           # useImageResizer state hook
│       ├── services/        # Isolated mock/native Tauri IPC boundary
│       ├── ImageResizerPage.tsx
│       └── index.ts
├── hooks/                   # Shared hooks (navigation, command palette)
├── lib/                     # Tool registry, lazy view map, Tauri bridge, utils
└── types/                   # Explicit TypeScript contracts
```

## Getting Started

```powershell
# Install dependencies
pnpm install

# Run the desktop app (Tauri + Vite)
pnpm tauri dev

# Run frontend-only preview in a browser
pnpm dev

# Typecheck and build the frontend
pnpm build
```

## Adding a New Tool

ANVIL keeps new tool registration minimal and code-split:

1. Add a `ToolDefinition` entry in `src/lib/tool-registry.ts` with its category, keywords, and future Rust `backendCommand`.
2. Create a feature folder at `src/features/<tool-id>/` and call native Rust handlers through `invokeBackend` in `src/lib/tauri-bridge.ts`.
3. Register a `React.lazy` import in `src/lib/tool-views.ts` so the initial bundle stays small.

## Connecting the Rust Backend

Image Resizer calls are isolated inside `src/features/image-resizer/services/imageResizerService.ts`.

Once the corresponding `#[tauri::command]` handlers (`resize_image` and `export_resized_image`) are implemented in `src-tauri`, set `USE_NATIVE_BACKEND = true` to switch from mock preview metadata to native processing.

## Design Principles

- Offline-first and local-only (zero uploads, zero network requests)
- No JavaScript image resizing or encoding
- Minimal bundle footprint (no extra runtime UI/icon/animation dependencies)
