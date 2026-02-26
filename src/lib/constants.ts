export const ALLOWED_EMAILS = [
  "johannes.golda@posteo.de",
  "nicole.golda@posteo.de",
] as const;

export function isEmailAllowed(email: string): boolean {
  return ALLOWED_EMAILS.includes(
    email.toLowerCase().trim() as (typeof ALLOWED_EMAILS)[number]
  );
}
