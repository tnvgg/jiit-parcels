export const MAX_INPUT_LENGTH = 1000;

// Returns plain text: HTML tags removed, no angle brackets, trimmed and capped
// at maxLength. Store it as text and escape it wherever it is put into HTML
// (React does this automatically; lib/email.ts escapes its template values).
//
// Deliberately dependency-free: DOMPurify on the server pulls in jsdom, which
// crashes API routes on Vercel.
export function sanitizeInput(input: unknown, maxLength: number = MAX_INPUT_LENGTH): string {
  if (typeof input !== 'string') return '';

  const text = input
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '');

  return text.trim().slice(0, maxLength);
}

export function validatePhone(phone: unknown): boolean {
  if (typeof phone !== 'string') return false;
  const cleaned = phone.replace(/\s+/g, '');
  return /^[6-9]\d{9}$/.test(cleaned);
}