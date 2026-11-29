/**
 * Validate a `returnTo` value as a same-origin relative path.
 * Accepts only strings starting with a single "/" (rejects "//…", "/\…",
 * schemes, control characters, and empty input). Defaults to "/".
 */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/";
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return "/";
  return value;
}
