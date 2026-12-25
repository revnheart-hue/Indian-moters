import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfig, TableCheckResult } from '../types';
import { isServiceRoleKey, isValidSupabaseUrl } from './validators';

const STORAGE_URL_KEY = 'im_supabase_url';
const STORAGE_ANON_KEY = 'im_supabase_anon_key';

export const REQUIRED_TABLES = [
  'products',
  'categories',
  'brands',
  'site_settings',
  'user_roles',
  'keep_alive',
] as const;

export function getActiveSupabaseConfig(): SupabaseConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

  let customUrl = '';
  let customKey = '';
  try {
    customUrl = localStorage.getItem(STORAGE_URL_KEY)?.trim() || '';
    customKey = localStorage.getItem(STORAGE_ANON_KEY)?.trim() || '';
  } catch {
    // Ignore storage read errors in restricted contexts
  }

  if (customUrl && customKey && isValidSupabaseUrl(customUrl) && !isServiceRoleKey(customKey)) {
    return { url: customUrl, anonKey: customKey, source: 'custom' };
  }

  if (envUrl && envKey && isValidSupabaseUrl(envUrl) && !isServiceRoleKey(envKey)) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  return { url: '', anonKey: '', source: 'none' };
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const config = getActiveSupabaseConfig();
  if (!config.url || !config.anonKey) {
    cachedClient = null;
    cachedKey = '';
    return null;
  }

  const fingerprint = `${config.url}::${config.anonKey}`;
  if (cachedClient && cachedKey === fingerprint) {
    return cachedClient;
  }

  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedKey = fingerprint;
  return cachedClient;
}

/**
 * Creates a non-persisting client used when the Owner creates a new staff login
 * so that the Owner's own authenticated session stays untouched.
 */
export function createEphemeralSupabaseClient(): SupabaseClient | null {
  const config = getActiveSupabaseConfig();
  if (!config.url || !config.anonKey) return null;
  return createClient(config.url, config.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function saveCustomSupabaseConfig(url: string, anonKey: string): void {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();

  if (!isValidSupabaseUrl(cleanUrl)) {
    throw new Error('Please enter a valid https:// Supabase Project URL.');
  }
  if (!cleanKey) {
    throw new Error('Please enter the Supabase public anon key.');
  }
  if (isServiceRoleKey(cleanKey)) {
    throw new Error(
      'Service role keys are not allowed here. Please paste only the public anon key.'
    );
  }

  localStorage.setItem(STORAGE_URL_KEY, cleanUrl);
  localStorage.setItem(STORAGE_ANON_KEY, cleanKey);
  cachedClient = null;
  cachedKey = '';
}

export function clearCustomSupabaseConfig(): void {
  try {
    localStorage.removeItem(STORAGE_URL_KEY);
    localStorage.removeItem(STORAGE_ANON_KEY);
  } catch {
    // Ignore storage removal errors
  }
  cachedClient = null;
  cachedKey = '';
}

/**
 * Tests reachability of a Supabase project URL + anon key and inspects each required table.
 */
export async function testSupabaseConnection(
  url: string,
  anonKey: string,
  existingClient?: SupabaseClient | null
): Promise<{ connected: boolean; message: string; tables: TableCheckResult[] }> {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();

  if (!isValidSupabaseUrl(cleanUrl)) {
    return {
      connected: false,
      message: 'Project URL must start with https://',
      tables: REQUIRED_TABLES.map((table) => ({ table, exists: false, error: 'Invalid URL' })),
    };
  }
  if (!cleanKey) {
    return {
      connected: false,
      message: 'Anon key is required.',
      tables: REQUIRED_TABLES.map((table) => ({ table, exists: false, error: 'Missing anon key' })),
    };
  }
  if (isServiceRoleKey(cleanKey)) {
    return {
      connected: false,
      message: 'Blocked: service_role key detected. Only the public anon key is permitted.',
      tables: REQUIRED_TABLES.map((table) => ({ table, exists: false, error: 'Invalid key type' })),
    };
  }

  const probeClient =
    existingClient ||
    createClient(cleanUrl, cleanKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

  const tables: TableCheckResult[] = [];
  let anyReachable = false;
  let authFailed = false;

  for (const table of REQUIRED_TABLES) {
    try {
      const { error, status } = await probeClient
        .from(table)
        .select('*', { head: true, count: 'exact' });

      if (!error) {
        anyReachable = true;
        tables.push({ table, exists: true });
      } else {
        const msg = (error.message || '').toLowerCase();
        const code = error.code || '';

        if (
          code === '42P01' ||
          code === 'PGRST205' ||
          status === 404 ||
          msg.includes('could not find the table') ||
          msg.includes('does not exist')
        ) {
          anyReachable = true;
          tables.push({ table, exists: false, error: 'Table missing' });
        } else if (
          code === '42501' ||
          status === 403 ||
          msg.includes('permission denied')
        ) {
          // Table exists in Postgres, intentionally restricted from anon role by GRANT/RLS
          anyReachable = true;
          tables.push({ table, exists: true });
        } else if (
          status === 401 &&
          (msg.includes('invalid api key') || msg.includes('jwt'))
        ) {
          authFailed = true;
          tables.push({ table, exists: false, error: 'Invalid anon key' });
        } else if (status === 401) {
          // Protected table rejecting unauthenticated probe confirms it exists
          anyReachable = true;
          tables.push({ table, exists: true });
        } else {
          tables.push({ table, exists: false, error: error.message || 'Check failed' });
        }
      }
    } catch (err) {
      tables.push({
        table,
        exists: false,
        error: err instanceof Error ? err.message : 'Network error',
      });
    }
  }

  if (authFailed) {
    return {
      connected: false,
      message: 'Authentication failed: check that you pasted the correct public anon key.',
      tables,
    };
  }

  const existingCount = tables.filter((t) => t.exists).length;
  if (!anyReachable) {
    return {
      connected: false,
      message: 'Could not reach the Supabase project. Verify the URL and network connection.',
      tables,
    };
  }

  if (existingCount === REQUIRED_TABLES.length) {
    return {
      connected: true,
      message: 'Connected successfully. All required tables are ready.',
      tables,
    };
  }

  return {
    connected: true,
    message: `Connected, but ${REQUIRED_TABLES.length - existingCount} required table(s) are missing. Run the SQL script first.`,
    tables,
  };
}
