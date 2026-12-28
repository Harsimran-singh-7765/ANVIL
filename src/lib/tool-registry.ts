import type { ToolCategory, ToolCategoryId, ToolDefinition } from "../types/tool";

/**
 * Ordered sidebar and launcher categories.
 */
export const TOOL_CATEGORIES: readonly ToolCategory[] = [
  {
    id: "image-studio",
    label: "Image Studio",
    description: "Resize, optimize, and convert raster images locally.",
  },
  {
    id: "pdf-studio",
    label: "PDF Studio",
    description: "Merge, split, and compress PDF documents offline.",
  },
  {
    id: "documents",
    label: "Documents",
    description: "Transform and inspect text and office files.",
  },
];

/**
 * Single source of truth for all tools in ANVIL.
 *
 * To add a new tool in the future:
 * 1. Append a `ToolDefinition` entry below with its planned `backendCommand`.
 * 2. Create `src/features/<tool-id>/` with its UI + service module calling `invokeBackend`.
 * 3. Map the tool id to a lazy import inside `src/lib/tool-views.ts`.
 */
export const TOOL_REGISTRY: readonly ToolDefinition[] = [
  {
    id: "image-resizer",
    name: "Image Resizer",
    shortLabel: "Resizer",
    description: "Scale images to exact dimensions while locking aspect ratio.",
    category: "image-studio",
    status: "ready",
    icon: "resize",
    backendCommand: "resize_image",
    keywords: ["resize", "scale", "dimensions", "width", "height", "image", "png", "jpg", "webp"],
    shortcutHint: "R",
  },
  {
    id: "image-compressor",
    name: "Image Compressor",
    shortLabel: "Compressor",
    description: "Reduce image file sizes without leaving your machine.",
    category: "image-studio",
    status: "planned",
    icon: "compress",
    backendCommand: "compress_image",
    keywords: ["compress", "optimize", "shrink", "size", "image", "quality"],
  },
  {
    id: "image-converter",
    name: "Format Converter",
    shortLabel: "Converter",
    description: "Convert between PNG, JPEG, WebP, and AVIF formats.",
    category: "image-studio",
    status: "planned",
    icon: "convert",
    backendCommand: "convert_image",
    keywords: ["convert", "format", "png", "jpeg", "webp", "avif", "image"],
  },
  {
    id: "pdf-merge",
    name: "Merge PDF",
    shortLabel: "Merge",
    description: "Combine multiple PDF files into a single ordered document.",
    category: "pdf-studio",
    status: "planned",
    icon: "pdf-merge",
    backendCommand: "merge_pdfs",
    keywords: ["pdf", "merge", "combine", "join", "pages"],
  },
  {
    id: "pdf-split",
    name: "Split PDF",
    shortLabel: "Split",
    description: "Extract page ranges or split a PDF into individual files.",
    category: "pdf-studio",
    status: "planned",
    icon: "pdf-split",
    backendCommand: "split_pdf",
    keywords: ["pdf", "split", "extract", "pages", "separate"],
  },
  {
    id: "pdf-compress",
    name: "Compress PDF",
    shortLabel: "Compress",
    description: "Optimize PDF streams and embedded assets for sharing.",
    category: "pdf-studio",
    status: "planned",
    icon: "pdf-compress",
    backendCommand: "compress_pdf",
    keywords: ["pdf", "compress", "reduce", "optimize", "size"],
  },
  {
    id: "doc-converter",
    name: "Document Converter",
    shortLabel: "Converter",
    description: "Convert Markdown, plain text, and structured docs offline.",
    category: "documents",
    status: "planned",
    icon: "doc-convert",
    backendCommand: "convert_document",
    keywords: ["document", "doc", "markdown", "txt", "convert", "html"],
  },
  {
    id: "doc-text-extract",
    name: "Text Extractor",
    shortLabel: "Extract",
    description: "Pull clean plain text and metadata from local documents.",
    category: "documents",
    status: "planned",
    icon: "doc-extract",
    backendCommand: "extract_document_text",
    keywords: ["document", "extract", "text", "metadata", "read"],
  },
];

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((tool) => tool.id === id);
}

export function getToolsByCategory(categoryId: ToolCategoryId): readonly ToolDefinition[] {
  return TOOL_REGISTRY.filter((tool) => tool.category === categoryId);
}

export function getCategoryById(id: ToolCategoryId): ToolCategory | undefined {
  return TOOL_CATEGORIES.find((category) => category.id === id);
}

export function searchTools(query: string): readonly ToolDefinition[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return TOOL_REGISTRY;
  }

  return TOOL_REGISTRY.filter((tool) => {
    const category = getCategoryById(tool.category);
    return (
      tool.name.toLowerCase().includes(normalized) ||
      tool.description.toLowerCase().includes(normalized) ||
      tool.backendCommand.toLowerCase().includes(normalized) ||
      (category?.label.toLowerCase().includes(normalized) ?? false) ||
      tool.keywords.some((kw) => kw.includes(normalized))
    );
  });
}
