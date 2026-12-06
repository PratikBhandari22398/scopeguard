/**
 * Normalizes and strips control characters from untrusted user transcripts
 * and AI-generated text payloads before downstream storage or processing.
 */
export function sanitizePlainText(input: string, maxLength = 100_000): string {
  const withoutControlChars = input.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
    '',
  );
  return withoutControlChars.trim().slice(0, maxLength);
}
