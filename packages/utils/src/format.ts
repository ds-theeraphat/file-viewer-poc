/**
 * Format a duration in milliseconds: raw ms under a second, otherwise seconds truncated to 1 decimal.
 */
export function formatDuration(ms: number, locale: string) {
  if (ms < 1000) {
    return `${new Intl.NumberFormat(locale).format(ms)} ms`;
  }

  const seconds = Math.floor((ms / 1000) * 10) / 10;

  return `${new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(seconds)} s`;
}

/**
 * Format bytes as a human-readable string (Bytes, KB, MB, GB).
 */
function formatSize(bytes: number, locale: string) {
  if (!bytes) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const num = bytes / Math.pow(k, i);
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(num)} ${sizes[i]}`;
}

/**
 * Formatted filesize with a leading space, e.g. " 1.2 MB".
 */
export function formatFilesize(bytes: number, locale: string) {
  return ` ${formatSize(bytes, locale)}`;
}
