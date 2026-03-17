import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Open a base64 data URI in a new browser tab by converting it to a Blob URL.
 * Browsers block direct navigation to data: URIs, so this is needed for PDFs etc.
 */
export function openDataUrl(dataUrl: string, filename?: string) {
  // If it's not a data URL, just open directly
  if (!dataUrl.startsWith('data:')) {
    window.open(dataUrl, '_blank');
    return;
  }

  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:(.*?);/)?.[1] || 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mime });
  const blobUrl = URL.createObjectURL(blob);
  window.open(blobUrl, '_blank');
  // Revoke after a delay to allow the new tab to load
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}

/** Safely format a number with toFixed, returning fallback for null/undefined/NaN */
export function safeFixed(value: number | null | undefined, digits = 1, fallback = '--'): string {
  if (value == null || isNaN(value)) return fallback;
  return value.toFixed(digits);
}
