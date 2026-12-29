import { useRef, useState } from "react";
import { cn } from "../../../lib/format";
import { isTauriRuntime } from "../../../lib/tauri-bridge";
import {
  DownloadIcon,
  PlusIcon,
  ResizeIcon,
  UploadIcon,
} from "../../../components/Icons";

interface DropZoneProps {
  onFileSelected: (file: File) => void;
  onNativeBrowse: () => void;
  isExternalDragging?: boolean;
  error: string | null;
}

const STEPS = [
  {
    number: "1",
    label: "Upload image",
    detail: "PNG, JPG, WebP",
    icon: UploadIcon,
  },
  {
    number: "2",
    label: "Set dimensions",
    detail: "Aspect-ratio lock",
    icon: ResizeIcon,
  },
  {
    number: "3",
    label: "Compare & export",
    detail: "Processed in Rust",
    icon: DownloadIcon,
  },
] as const;

export function DropZone({
  onFileSelected,
  onNativeBrowse,
  isExternalDragging = false,
  error,
}: DropZoneProps) {
  const [isBrowserDragging, setIsBrowserDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isNative = isTauriRuntime();
  const isDragging = isExternalDragging || isBrowserDragging;

  function triggerBrowse() {
    if (isNative) {
      onNativeBrowse();
    } else {
      inputRef.current?.click();
    }
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isNative && !isBrowserDragging) setIsBrowserDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (!isNative && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsBrowserDragging(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (isNative) return; // Handled by Tauri's onDragDropEvent with real OS paths.
    setIsBrowserDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    event.target.value = "";
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      {/* Main frosted drop area inspired by the reference glass aesthetic */}
      <div
        role="button"
        tabIndex={0}
        onClick={triggerBrowse}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            triggerBrowse();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "glass-panel group relative flex cursor-pointer items-center justify-between gap-6 overflow-hidden rounded-3xl px-8 py-12 transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 sm:px-12 sm:py-14",
          isDragging
            ? "border-white/30 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
            : "hover:border-white/[0.13] hover:bg-white/[0.04]",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleInputChange}
        />

        {/* Subtle grid hairline reflection inside the dropzone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 76% 50%, rgba(255,255,255,0.09) 0%, transparent 48%)",
          }}
        />

        <div className="relative z-10 min-w-0">
          <h2 className="text-[22px] font-medium tracking-[-0.02em] text-white sm:text-[26px]">
            {isDragging ? "Release to load" : "Drop an image"}
          </h2>
          <p className="mt-1.5 text-[13.5px] text-zinc-400">
            PNG, JPG, JPEG, or WebP — processed locally on device.
          </p>
        </div>

        {/* Floating glass plus tile */}
        <div className="relative z-10 shrink-0">
          <div
            className={cn(
              "glass-tile flex h-20 w-16 items-center justify-center rounded-2xl text-zinc-100 transition-all duration-200 sm:h-24 sm:w-[76px]",
              isDragging
                ? "scale-105 border-white/30 text-white"
                : "group-hover:-translate-y-0.5 group-hover:border-white/20",
            )}
          >
            <PlusIcon className="h-5 w-5" />
          </div>
          <span className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/[0.12] bg-[#141418]/90 px-2.5 py-0.5 text-[10.5px] font-medium text-zinc-300 shadow-lg backdrop-blur-md">
            Browse
          </span>
        </div>
      </div>

      {/* Inline error feedback */}
      {error && (
        <p className="rounded-xl border border-red-400/20 bg-red-500/[0.07] px-3.5 py-2 text-[12.5px] text-red-200">
          {error}
        </p>
      )}

      {/* Three frosted workflow step cards underneath */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {STEPS.map((step) => {
          const StepIcon = step.icon;
          return (
            <div
              key={step.number}
              className="glass-panel flex flex-col items-center rounded-2xl px-4 py-6 text-center"
            >
              <span className="glass-tile flex h-11 w-11 items-center justify-center rounded-xl text-zinc-200">
                <StepIcon className="h-4 w-4" />
              </span>
              <p className="mt-4 text-[12.5px] font-medium text-zinc-200">
                {step.label}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">{step.detail}</p>
              <span className="mt-3 flex h-5 w-5 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] font-mono text-[10px] text-zinc-500">
                {step.number}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
