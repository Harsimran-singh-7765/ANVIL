import { lazy, type ComponentType, type LazyExoticComponent } from "react";

/**
 * Code-split feature views mapped by tool ID.
 * Keeping tools lazy-loaded keeps the initial bundle minimal as the registry grows.
 */
export const TOOL_VIEWS: Partial<
  Record<string, LazyExoticComponent<ComponentType>>
> = {
  "image-resizer": lazy(() => import("../features/image-resizer/ImageResizerPage")),
};
