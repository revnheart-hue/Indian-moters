/**
 * Input validation and URL safety helpers.
 * Ensures external URLs, WhatsApp links, Google Maps embeds, and public Supabase keys
 * stay safe and properly formatted.
 */

export function sanitizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits;
}

export function buildTelHref(phone: string): string {
  const digits = sanitizePhoneDigits(phone);
  if (!digits) return '#';
  // Add India country code prefix if a 10-digit Indian mobile number is entered
  if (digits.length === 10) {
    return `tel:+91${digits}`;
  }
  return `tel:+${digits}`;
}

export function buildWhatsAppHref(whatsapp: string, message?: string): string {
  let digits = sanitizePhoneDigits(whatsapp);
  if (!digits) return '#';
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${encoded}`;
}

export function formatDisplayPhone(phone: string): string {
  const digits = sanitizePhoneDigits(phone);
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phone.trim();
}

export function isValidSafeImageUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidGoogleMapsEmbedUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'www.google.com' ||
      host === 'google.com' ||
      host === 'maps.google.com' ||
      host === 'www.google.co.in' ||
      host === 'google.co.in'
    );
  } catch {
    return false;
  }
}

export function isValidSupabaseUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

/**
 * Checks whether a pasted Supabase key looks like a privileged service_role key
 * so we prevent secret keys from ever entering the browser.
 */
export function isServiceRoleKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('sb_secret_')) return true;

  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as { role?: string };
      if (payload.role && payload.role.toLowerCase() === 'service_role') {
        return true;
      }
    } catch {
      // Non-JWT or opaque publishable key format (e.g., sb_publishable_...)
      return false;
    }
  }
  return false;
}

export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const STAFF_USERNAME_REGEX = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const STAFF_INTERNAL_DOMAIN = 'staff.invalid';

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  return STAFF_USERNAME_REGEX.test(normalizeUsername(username));
}

export function resolveLoginEmail(
  identifier: string
): { ok: true; email: string; isUsername: boolean } | { ok: false; error: string } {
  const cleaned = identifier.trim().toLowerCase();
  if (!cleaned) {
    return { ok: false, error: 'Please enter your email or username.' };
  }
  if (/\s/.test(cleaned)) {
    return { ok: false, error: 'Email or username cannot contain spaces.' };
  }
  if (cleaned.includes('@')) {
    // Reject someone typing internal domain directly or malformed emails
    if (cleaned.endsWith(`@${STAFF_INTERNAL_DOMAIN}`)) {
      return { ok: false, error: 'Staff accounts should sign in with their username.' };
    }
    return { ok: true, email: cleaned, isUsername: false };
  }
  if (!STAFF_USERNAME_REGEX.test(cleaned)) {
    return { ok: false, error: 'Invalid email or username.' };
  }
  return { ok: true, email: `${cleaned}@${STAFF_INTERNAL_DOMAIN}`, isUsername: true };
}

export function sanitizeStaffError(message: string): string {
  return message.replace(/[a-z0-9._-]+@staff\.invalid/gi, 'that username');
}

export function isPublicShopEmail(email: string | null | undefined, ownerEmail?: string | null): boolean {
  const cleaned = (email || '').trim().toLowerCase();
  if (!cleaned) return false;
  if (cleaned.endsWith('.invalid')) return false;
  if (cleaned === 'revnheart@gmail.com') return false;
  if (ownerEmail && cleaned === ownerEmail.trim().toLowerCase()) return false;
  return true;
}

