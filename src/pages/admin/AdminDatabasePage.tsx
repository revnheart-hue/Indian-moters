import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  RefreshCw,
  Upload,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import {
  clearCustomSupabaseConfig,
  getActiveSupabaseConfig,
  getSupabaseClient,
  saveCustomSupabaseConfig,
  testSupabaseConnection,
} from '../../lib/supabaseClient';
import { INDIAN_MOTORS_SQL_SCRIPT } from '../../lib/sqlSchema';
import type { Brand, Category, Product, SiteSettings, TableCheckResult } from '../../types';

interface ExportPayload {
  exported_at: string;
  shop: string;
  categories: Category[];
  brands: Brand[];
  products: Product[];
  site_settings: SiteSettings | null;
}

export function AdminDatabasePage() {
  const { signOut } = useAuth();
  const { dbConfig, reconfigureDatabase, refreshData } = useStore();

  const [url, setUrl] = useState(dbConfig.url);
  const [anonKey, setAnonKey] = useState(dbConfig.anonKey);
  const [testing, setTesting] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [tables, setTables] = useState<TableCheckResult[]>([]);

  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const runCheck = async (targetUrl: string, targetKey: string) => {
    setTesting(true);
    setStatusMessage('');
    try {
      const active = getActiveSupabaseConfig();
      const isSameActiveProject =
        active.url &&
        active.url.replace(/\/+$/, '') === targetUrl.trim().replace(/\/+$/, '') &&
        active.anonKey === targetKey.trim();
      const res = await testSupabaseConnection(
        targetUrl,
        targetKey,
        isSameActiveProject ? getSupabaseClient() : null
      );
      setConnected(res.connected);
      setStatusMessage(res.message);
      setTables(res.tables);
    } finally {
      setTesting(false);
    }
  };

  useEffect(() => {
    const active = getActiveSupabaseConfig();
    if (active.url && active.anonKey) {
      setUrl(active.url);
      setAnonKey(active.anonKey);
      void runCheck(active.url, active.anonKey);
    }
  }, []);

  const handleConfirmSwitch = async () => {
    setFeedback(null);
    try {
      saveCustomSupabaseConfig(url, anonKey);
      setConfirmSaveOpen(false);
      await signOut();
      reconfigureDatabase();
      await refreshData();
      setFeedback({
        type: 'ok',
        text: 'Database switched successfully. Please sign in with an Owner account from the new Supabase project.',
      });
    } catch (err) {
      setConfirmSaveOpen(false);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save database connection.',
      });
    }
  };

  const handleResetToEnv = async () => {
    clearCustomSupabaseConfig();
    await signOut();
    reconfigureDatabase();
    await refreshData();
    const next = getActiveSupabaseConfig();
    setUrl(next.url);
    setAnonKey(next.anonKey);
    setFeedback({ type: 'ok', text: 'Reverted to default environment Supabase keys.' });
  };

  const handleExportJson = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    setFeedback(null);
    try {
      const [catRes, brandRes, prodRes, setRes] = await Promise.all([
        client.from('categories').select('*').order('sort_order', { ascending: true }),
        client.from('brands').select('*').order('sort_order', { ascending: true }),
        client.from('products').select('*').order('created_at', { ascending: true }),
        client.from('site_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (catRes.error || brandRes.error || prodRes.error || setRes.error) {
        throw new Error(
          catRes.error?.message ||
            brandRes.error?.message ||
            prodRes.error?.message ||
            setRes.error?.message ||
            'Failed to export data.'
        );
      }

      const payload: ExportPayload = {
        exported_at: new Date().toISOString(),
        shop: 'Indian Motors',
        categories: (catRes.data as Category[]) || [],
        brands: (brandRes.data as Brand[]) || [],
        products: (prodRes.data as Product[]) || [],
        site_settings: (setRes.data as SiteSettings) || null,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `indian-motors-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);

      setFeedback({
        type: 'ok',
        text: `Exported ${payload.products.length} products, ${payload.categories.length} categories, and ${payload.brands.length} brands.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const client = getSupabaseClient();
    if (!client) return;

    setFeedback(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ExportPayload>;

      const importedCategories = Array.isArray(parsed.categories) ? parsed.categories : [];
      const importedBrands = Array.isArray(parsed.brands) ? parsed.brands : [];
      const importedProducts = Array.isArray(parsed.products) ? parsed.products : [];

      // Upsert categories first & build slug->id lookup
      if (importedCategories.length > 0) {
        const cleanCats = importedCategories.map((c) => ({
          name: c.name,
          slug: c.slug,
          description: c.description || '',
          sort_order: c.sort_order ?? 0,
        }));
        const { error } = await client.from('categories').upsert(cleanCats, { onConflict: 'slug' });
        if (error) throw new Error(`Categories import failed: ${error.message}`);
      }

      if (importedBrands.length > 0) {
        const cleanBrands = importedBrands.map((b) => ({
          name: b.name,
          slug: b.slug,
          short_code: b.short_code || '',
          is_primary: Boolean(b.is_primary),
          sort_order: b.sort_order ?? 0,
        }));
        const { error } = await client.from('brands').upsert(cleanBrands, { onConflict: 'slug' });
        if (error) throw new Error(`Brands import failed: ${error.message}`);
      }

      const [liveCats, liveBrands] = await Promise.all([
        client.from('categories').select('id, slug'),
        client.from('brands').select('id, slug'),
      ]);

      const oldCatIdToSlug = new Map(importedCategories.map((c) => [c.id, c.slug]));
      const oldBrandIdToSlug = new Map(importedBrands.map((b) => [b.id, b.slug]));
      const liveCatSlugToId = new Map((liveCats.data || []).map((c) => [c.slug, c.id]));
      const liveBrandSlugToId = new Map((liveBrands.data || []).map((b) => [b.slug, b.id]));

      let productCount = 0;
      for (const p of importedProducts) {
        const catSlug = p.category_id ? oldCatIdToSlug.get(p.category_id) : undefined;
        const brandSlug = p.brand_id ? oldBrandIdToSlug.get(p.brand_id) : undefined;

        const row = {
          name: p.name,
          part_number: p.part_number,
          category_id: catSlug ? liveCatSlugToId.get(catSlug) || null : null,
          brand_id: brandSlug ? liveBrandSlugToId.get(brandSlug) || null : null,
          description: p.description || '',
          image_url: '', // Photos must be re-uploaded or copied separately between buckets
          image_path: '',
          price: p.price ?? null,
          price_mode: p.price_mode || 'call_for_estimate',
          stock_quantity: p.stock_quantity ?? 0,
          in_stock: Boolean(p.in_stock),
          min_bulk_order: p.min_bulk_order ?? null,
          is_featured: Boolean(p.is_featured),
        };

        const { data: existing } = await client
          .from('products')
          .select('id')
          .eq('part_number', p.part_number)
          .maybeSingle();

        if (existing?.id) {
          await client.from('products').update(row).eq('id', existing.id);
        } else {
          await client.from('products').insert(row);
        }
        productCount += 1;
      }

      if (parsed.site_settings) {
        const s = parsed.site_settings;
        const { error } = await client.from('site_settings').upsert({
          id: 1,
          shop_name: s.shop_name,
          owner_name: s.owner_name,
          phone: s.phone,
          whatsapp: s.whatsapp,
          email: s.email,
          address_line: s.address_line,
          city: s.city,
          state: s.state,
          postal_code: s.postal_code,
          opening_hours: s.opening_hours,
          map_embed_url: s.map_embed_url,
          hero_intro: s.hero_intro,
          about_heading: s.about_heading,
          about_body: s.about_body,
          updated_at: new Date().toISOString(),
        });
        if (error) throw new Error(`Settings import failed: ${error.message}`);
      }

      await refreshData();
      setFeedback({
        type: 'ok',
        text: `Imported ${importedCategories.length} categories, ${importedBrands.length} brands, ${productCount} products, and shop settings. Please re-upload product photos in the new project.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Invalid JSON backup file.',
      });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(INDIAN_MOTORS_SQL_SCRIPT);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <AdminLayout title="Database Connection" ownerOnly>
      <div className="space-y-6">
        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-md border text-sm ${
              feedback.type === 'ok'
                ? 'bg-[#F0F7F4] border-[#BCDAC9] text-[#1E5C45]'
                : 'bg-[#FDF2F2] border-[#F2CCCC] text-[#8C2D2D]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Current Status & Table Checks */}
        <section className="bg-white border border-[#DDE3E9] rounded-lg p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#161D24]">Connection Status</h2>
              <p className="text-xs text-[#4E5D6C] mt-0.5">
                Active source:{' '}
                <strong className="text-[#161D24]">
                  {dbConfig.source === 'custom'
                    ? 'Custom connection saved in browser'
                    : dbConfig.source === 'env'
                      ? 'Environment variables'
                      : 'Not configured'}
                </strong>
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm font-medium">
              {connected === true ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#1E5C45]" aria-hidden="true" />
                  <span className="text-[#1E5C45]">Connected</span>
                </>
              ) : connected === false ? (
                <>
                  <XCircle className="w-5 h-5 text-[#8C2D2D]" aria-hidden="true" />
                  <span className="text-[#8C2D2D]">Not connected</span>
                </>
              ) : (
                <span className="text-xs text-[#4E5D6C]">Click &ldquo;Test connection&rdquo; to check</span>
              )}
            </div>
          </div>

          {statusMessage && (
            <p className="text-xs text-[#33404D] bg-[#FAFBFD] border border-[#DDE3E9] rounded-md px-3.5 py-2.5">
              {statusMessage}
            </p>
          )}

          {tables.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {tables.map((t) => (
                <div
                  key={t.table}
                  className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs ${
                    t.exists
                      ? 'bg-[#F0F7F4] border-[#BCDAC9] text-[#1E5C45]'
                      : 'bg-[#FDF2F2] border-[#E8C5C5] text-[#8C2D2D]'
                  }`}
                >
                  <span className="font-mono font-medium">{t.table}</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    {t.exists ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Exists</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Missing</span>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Connection Form */}
        <section className="bg-white border border-[#DDE3E9] rounded-lg p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#161D24]">Switch Supabase Project</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4E5D6C]">
              Run the same SQL script in the new Supabase project first, then paste the new URL and
              public anon key here. Never paste or store a <code className="font-mono">service_role</code>{' '}
              secret key.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="db-url" className="block text-xs font-medium text-[#161D24] mb-1">
                Supabase Project URL
              </label>
              <input
                id="db-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://xxxxxxxx.supabase.co"
                className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E0] rounded-md"
              />
            </div>

            <div>
              <label htmlFor="db-anon" className="block text-xs font-medium text-[#161D24] mb-1">
                Supabase Public Anon Key (only anon / publishable key allowed)
              </label>
              <textarea
                id="db-anon"
                rows={3}
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJ... or sb_publishable_..."
                className="w-full p-3 text-xs font-mono border border-[#CBD5E0] rounded-md"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={testing}
              onClick={() => void runCheck(url, anonKey)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-[#CBD5E0] rounded-md text-[#161D24] hover:bg-[#F5F7F9] disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${testing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{testing ? 'Testing...' : 'Test connection'}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmSaveOpen(true)}
              className="px-5 py-2 text-sm font-medium text-white bg-[#325D7D] rounded-md hover:bg-[#264963]"
            >
              Save &amp; switch database
            </button>

            {dbConfig.source === 'custom' && (
              <button
                type="button"
                onClick={() => void handleResetToEnv()}
                className="px-3 py-2 text-xs font-medium text-[#4E5D6C] hover:text-[#161D24] underline"
              >
                Reset to environment keys
              </button>
            )}
          </div>
        </section>

        {/* Export / Import Catalogue Backup */}
        <section className="bg-white border border-[#DDE3E9] rounded-lg p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#161D24]">Export &amp; Import Data (JSON)</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4E5D6C]">
              Move products, categories, brands, and shop settings between Supabase projects using a
              single JSON file. Product photos should be re-uploaded or copied between storage
              buckets separately.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void handleExportJson()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#161D24] bg-white border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export data (JSON)</span>
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportJson(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#161D24] bg-white border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Import data (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopySql()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#325D7D] border border-[#C7D8E5] bg-[#F0F5F8] rounded-md hover:bg-[#E4EEF5]"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span>{copiedSql ? 'SQL script copied' : 'Copy setup SQL'}</span>
            </button>
          </div>
        </section>

        {/* Keep-Alive Scheduled Job Note */}
        <section className="bg-[#FAFBFD] border border-[#DDE3E9] rounded-lg p-6 space-y-2 text-xs leading-relaxed text-[#4E5D6C]">
          <h2 className="text-sm font-semibold text-[#161D24]">Keep Free-Tier Supabase Awake</h2>
          <p>
            The website already reads one tiny row from <code className="font-mono">keep_alive</code>{' '}
            on every visit and every 6 hours while open. To guarantee the database never pauses even
            when nobody visits, schedule a free twice-daily HTTP GET request (e.g. via{' '}
            <strong>cron-job.org</strong> or <strong>GitHub Actions</strong> at 08:00 and 20:00
            IST) to:
          </p>
          <p className="font-mono bg-white border border-[#DDE3E9] rounded p-2.5 text-[#161D24] break-all">
            GET {url || 'https://YOUR-PROJECT.supabase.co'}/rest/v1/keep_alive?select=id&amp;limit=1
            {'  '}Header: apikey: YOUR_PUBLIC_ANON_KEY
          </p>
        </section>
      </div>

      {/* Warning Modal before Switching Database */}
      {confirmSaveOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-[#DDE3E9] rounded-lg p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#8C5A1E] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-semibold text-[#161D24]">Switch active database?</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4E5D6C]">
                  Warning: Saving these keys switches the entire website and admin panel to the new
                  Supabase project immediately and signs you out of the current session. Make sure
                  you have already run the SQL script in the new project.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSaveOpen(false)}
                className="px-4 py-2 text-sm border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSwitch()}
                className="px-4 py-2 text-sm font-medium text-white bg-[#8C2D2D] rounded-md hover:bg-[#732323]"
              >
                Yes, switch database
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
