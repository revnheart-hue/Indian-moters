import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useStore } from '../../context/StoreContext';
import { getSupabaseClient } from '../../lib/supabaseClient';
import { compressProductImage } from '../../lib/imageCompressor';
import { slugify } from '../../lib/validators';
import type { Brand, Category } from '../../types';

export function AdminTaxonomyPage() {
  const { categories, brands, refreshData } = useStore();
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Category state
  const [catId, setCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSort, setCatSort] = useState('0');

  // Brand state
  const [brandId, setBrandId] = useState<string | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandCode, setBrandCode] = useState('');
  const [brandLogoUrl, setBrandLogoUrl] = useState('');
  const [brandPrimary, setBrandPrimary] = useState(false);
  const [brandSort, setBrandSort] = useState('0');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const resetCat = () => {
    setCatId(null);
    setCatName('');
    setCatDesc('');
    setCatSort('0');
  };

  const resetBrand = () => {
    setBrandId(null);
    setBrandName('');
    setBrandCode('');
    setBrandLogoUrl('');
    setBrandPrimary(false);
    setBrandSort('0');
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;
    setFeedback(null);

    const payload = {
      name: catName.trim(),
      slug: slugify(catName),
      description: catDesc.trim(),
      sort_order: Number(catSort) || 0,
    };

    const { error } = catId
      ? await client.from('categories').update(payload).eq('id', catId)
      : await client.from('categories').insert(payload);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    resetCat();
    await refreshData();
    setFeedback({ type: 'ok', text: catId ? 'Category updated.' : 'Category added.' });
  };

  const handleDeleteCategory = async (cat: Category) => {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.from('categories').delete().eq('id', cat.id);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }
    await refreshData();
    setFeedback({ type: 'ok', text: `Deleted category "${cat.name}".` });
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const client = getSupabaseClient();
    if (!client) return;

    setUploadingLogo(true);
    setFeedback(null);
    try {
      const compressed = await compressProductImage(file);
      const ext = compressed.format.toLowerCase() === 'jpeg' ? 'jpg' : compressed.format.toLowerCase();
      const path = `brands/${slugify(brandName || 'brand')}-${Date.now()}.${ext}`;
      const { error } = await client.storage.from('product-images').upload(path, compressed.file, {
        contentType: compressed.file.type,
        upsert: false,
      });
      if (error) throw new Error(error.message);
      const { data: pub } = client.storage.from('product-images').getPublicUrl(path);
      setBrandLogoUrl(pub.publicUrl);
      setFeedback({ type: 'ok', text: 'Brand logo uploaded. Click Save/Add to apply.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Logo upload failed.',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveBrand = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;
    setFeedback(null);

    const payload: Record<string, unknown> = {
      name: brandName.trim(),
      slug: slugify(brandName),
      short_code: (brandCode.trim() || brandName.trim().slice(0, 3)).toUpperCase().slice(0, 4),
      is_primary: brandPrimary,
      sort_order: Number(brandSort) || 0,
    };
    if (brandLogoUrl.trim() || brandId) {
      payload.logo_url = brandLogoUrl.trim();
    }

    const { error } = brandId
      ? await client.from('brands').update(payload).eq('id', brandId)
      : await client.from('brands').insert(payload);

    if (error) {
      if (error.message.toLowerCase().includes('logo_url')) {
        setFeedback({
          type: 'error',
          text: "Run this once in Supabase SQL Editor first: ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS logo_url text NOT NULL DEFAULT '';",
        });
      } else {
        setFeedback({ type: 'error', text: error.message });
      }
      return;
    }

    resetBrand();
    await refreshData();
    setFeedback({ type: 'ok', text: brandId ? 'Brand updated.' : 'Brand added.' });
  };

  const handleDeleteBrand = async (brand: Brand) => {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.from('brands').delete().eq('id', brand.id);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }
    await refreshData();
    setFeedback({ type: 'ok', text: `Deleted brand "${brand.name}".` });
  };

  return (
    <AdminLayout title="Categories & Brands" ownerOnly>
      <div className="space-y-8">
        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-md border text-sm flex items-center justify-between gap-2 ${
              feedback.type === 'ok'
                ? 'bg-[#F0F7F4] border-[#BCDAC9] text-[#166534]'
                : 'bg-[#FDF2F2] border-[#F2CCCC] text-[#991B1B]'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Categories Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSaveCategory(e)}
            className="lg:col-span-4 bg-white border border-[#D6E0EC] rounded-lg p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0B1F3A]">
              {catId ? 'Edit category' : 'Add category'}
            </h2>
            <div>
              <label className="block text-xs font-medium mb-1">Category name *</label>
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Differential Parts"
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Short description</label>
              <textarea
                rows={3}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Parts covered in this category..."
                className="w-full p-2.5 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sort order</label>
              <input
                type="number"
                value={catSort}
                onChange={(e) => setCatSort(e.target.value)}
                className="w-full h-10 px-3 text-sm num-tabular border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{catId ? 'Save' : 'Add'}</span>
              </button>
              {catId && (
                <button
                  type="button"
                  onClick={resetCat}
                  className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-md hover:bg-[#F5F7F9]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#D6E0EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D6E0EC] bg-[#F6F9FC]">
              <h2 className="text-sm font-bold text-[#0B1F3A]">
                Categories ({categories.length})
              </h2>
            </div>
            <ul className="divide-y divide-[#EEF2F5]">
              {categories.map((cat) => (
                <li key={cat.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B1F3A]">{cat.name}</p>
                    <p className="text-xs text-[#475569] mt-0.5 line-clamp-2">{cat.description}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCatId(cat.id);
                        setCatName(cat.name);
                        setCatDesc(cat.description);
                        setCatSort(String(cat.sort_order));
                      }}
                      className="p-2 text-[#475569] hover:text-[#0B1F3A] hover:bg-[#EEF3F9] rounded"
                      aria-label={`Edit ${cat.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat)}
                      className="p-2 text-[#991B1B] hover:bg-[#FDF2F2] rounded"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Brands Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleSaveBrand(e)}
            className="lg:col-span-4 bg-white border border-[#D6E0EC] rounded-lg p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-[#0B1F3A]">
              {brandId ? 'Edit brand' : 'Add truck brand'}
            </h2>
            <div>
              <label className="block text-xs font-medium mb-1">Brand name *</label>
              <input
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Ashok Leyland"
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Short emblem code (max 4 chars)</label>
              <input
                maxLength={4}
                value={brandCode}
                onChange={(e) => setBrandCode(e.target.value)}
                placeholder="e.g. AL"
                className="w-full h-10 px-3 text-sm font-mono uppercase border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="space-y-2 p-3 bg-[#F6F9FC] border border-[#D6E0EC] rounded-md">
              <p className="text-xs font-semibold text-[#0B1F3A]">Original logo (optional)</p>
              <p className="text-[11px] text-[#475569]">
                Upload a brand logo PNG/WebP to replace the built-in emblem on the brands strip.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#173A63] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingLogo ? 'Uploading...' : 'Upload logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingLogo}
                    onChange={(e) => void handleLogoUpload(e)}
                    className="hidden"
                  />
                </label>
                {brandLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setBrandLogoUrl('')}
                    className="text-xs text-[#991B1B] hover:underline"
                  >
                    Remove logo
                  </button>
                )}
              </div>
              {brandLogoUrl && (
                <div className="p-2 rounded bg-[#0E223D] inline-flex items-center">
                  <img src={brandLogoUrl} alt="Brand logo preview" className="h-7 w-auto object-contain" />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="w-24">
                <label className="block text-xs font-medium mb-1">Sort order</label>
                <input
                  type="number"
                  value={brandSort}
                  onChange={(e) => setBrandSort(e.target.value)}
                  className="w-full h-10 px-3 text-sm num-tabular border border-[#CBD5E1] rounded-md"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#0B1F3A] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={brandPrimary}
                  onChange={(e) => setBrandPrimary(e.target.checked)}
                  className="w-4 h-4 accent-[#EA580C]"
                />
                <span>Primary brand</span>
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={uploadingLogo}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] disabled:opacity-60"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{brandId ? 'Save' : 'Add'}</span>
              </button>
              {brandId && (
                <button
                  type="button"
                  onClick={resetBrand}
                  className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-md hover:bg-[#F5F7F9]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#D6E0EC] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D6E0EC] bg-[#F6F9FC]">
              <h2 className="text-sm font-bold text-[#0B1F3A]">
                Truck Brands ({brands.length})
              </h2>
            </div>
            <ul className="divide-y divide-[#EEF2F5]">
              {brands.map((brand) => (
                <li key={brand.id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {brand.logo_url ? (
                      <span className="w-10 h-8 rounded bg-[#0E223D] flex items-center justify-center p-1 shrink-0">
                        <img
                          src={brand.logo_url}
                          alt={brand.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </span>
                    ) : (
                      <span className="w-10 h-8 rounded border border-[#D6E0EC] bg-[#EEF3F9] flex items-center justify-center text-[10px] font-bold font-mono text-[#0B1F3A] shrink-0">
                        {brand.short_code || brand.name.slice(0, 3).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                        {brand.name}
                        {brand.is_primary ? (
                          <span className="ml-2 text-xs font-medium text-[#EA580C]">Primary</span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setBrandId(brand.id);
                        setBrandName(brand.name);
                        setBrandCode(brand.short_code);
                        setBrandLogoUrl(brand.logo_url || '');
                        setBrandPrimary(brand.is_primary);
                        setBrandSort(String(brand.sort_order));
                      }}
                      className="p-2 text-[#475569] hover:text-[#0B1F3A] hover:bg-[#EEF3F9] rounded"
                      aria-label={`Edit ${brand.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteBrand(brand)}
                      className="p-2 text-[#991B1B] hover:bg-[#FDF2F2] rounded"
                      aria-label={`Delete ${brand.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
