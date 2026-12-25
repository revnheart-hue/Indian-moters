import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { getSupabaseClient } from '../../lib/supabaseClient';
import { compressProductImage, formatBytes } from '../../lib/imageCompressor';
import { formatINR } from '../../lib/validators';
import type { CompressedImageResult, PriceMode, Product } from '../../types';

interface ProductFormState {
  id: string | null;
  name: string;
  part_number: string;
  brand_id: string;
  category_id: string;
  description: string;
  price: string;
  price_mode: PriceMode;
  stock_quantity: string;
  in_stock: boolean;
  min_bulk_order: string;
  is_featured: boolean;
  image_url: string;
  image_path: string;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  name: '',
  part_number: '',
  brand_id: '',
  category_id: '',
  description: '',
  price: '',
  price_mode: 'call_for_estimate',
  stock_quantity: '0',
  in_stock: true,
  min_bulk_order: '',
  is_featured: false,
  image_url: '',
  image_path: '',
};

export function AdminProductsPage() {
  const { isOwner, refreshRole } = useAuth();
  const { products, brands, categories, refreshData } = useStore();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [compressionStats, setCompressionStats] = useState<CompressedImageResult | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const brandMap = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => {
      const b = p.brand_id ? brandMap.get(p.brand_id) || '' : '';
      const c = p.category_id ? categoryMap.get(p.category_id) || '' : '';
      return `${p.name} ${p.part_number} ${b} ${c}`.toLowerCase().includes(q);
    });
  }, [products, search, brandMap, categoryMap]);

  const openAddModal = () => {
    setForm({
      ...EMPTY_FORM,
      brand_id: brands[0]?.id || '',
      category_id: categories[0]?.id || '',
    });
    setCompressionStats(null);
    setFeedback(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      part_number: product.part_number,
      brand_id: product.brand_id || '',
      category_id: product.category_id || '',
      description: product.description || '',
      price: product.price !== null && product.price !== undefined ? String(product.price) : '',
      price_mode: product.price_mode,
      stock_quantity: String(product.stock_quantity ?? 0),
      in_stock: Boolean(product.in_stock),
      min_bulk_order: product.min_bulk_order || '',
      is_featured: Boolean(product.is_featured),
      image_url: product.image_url || '',
      image_path: product.image_path || '',
    });
    setCompressionStats(null);
    setFeedback(null);
    setModalOpen(true);
  };

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const client = getSupabaseClient();
    if (!client) {
      setFeedback({ type: 'error', text: 'Connect Supabase before uploading photos.' });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const compressed = await compressProductImage(file);
      const storagePath = `products/${compressed.file.name}`;

      const { error: uploadError } = await client.storage
        .from('product-images')
        .upload(storagePath, compressed.file, {
          contentType: compressed.file.type,
          upsert: false,
        });

      if (uploadError) {
        if (uploadError.message.toLowerCase().includes('row-level security')) {
          await refreshRole();
        }
        throw new Error(uploadError.message);
      }

      const { data: pub } = client.storage.from('product-images').getPublicUrl(storagePath);
      setCompressionStats(compressed);
      setForm((prev) => ({
        ...prev,
        image_url: pub.publicUrl,
        image_path: storagePath,
      }));
      setFeedback({
        type: 'ok',
        text: `Photo compressed to ${formatBytes(compressed.compressedBytes)} (${compressed.savedPercent}% smaller) and uploaded.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Photo upload failed.',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;

    setSaving(true);
    setFeedback(null);

    const parsedPrice = form.price.trim() === '' ? null : Number(form.price);
    const parsedStock = Math.max(0, Math.floor(Number(form.stock_quantity || 0)));

    const payload = {
      name: form.name.trim(),
      part_number: form.part_number.trim(),
      brand_id: form.brand_id || null,
      category_id: form.category_id || null,
      description: form.description.trim(),
      price: parsedPrice !== null && Number.isFinite(parsedPrice) ? parsedPrice : null,
      price_mode: form.price_mode,
      stock_quantity: parsedStock,
      in_stock: form.in_stock,
      min_bulk_order: form.min_bulk_order.trim() || null,
      is_featured: form.is_featured,
      image_url: form.image_url.trim(),
      image_path: form.image_path.trim(),
    };

    try {
      const { error } = form.id
        ? await client.from('products').update(payload).eq('id', form.id)
        : await client.from('products').insert(payload);

      if (error) {
        if (error.message.toLowerCase().includes('row-level security')) {
          await refreshRole();
        }
        throw new Error(error.message);
      }

      await refreshData();
      setModalOpen(false);
      setFeedback({
        type: 'ok',
        text: form.id ? 'Product updated.' : 'Product added to catalogue.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save product.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStockToggle = async (product: Product) => {
    const client = getSupabaseClient();
    if (!client) return;
    setFeedback(null);
    const { error } = await client
      .from('products')
      .update({ in_stock: !product.in_stock })
      .eq('id', product.id);
    if (error) {
      if (error.message.toLowerCase().includes('row-level security')) {
        await refreshRole();
      }
      setFeedback({ type: 'error', text: error.message });
      return;
    }
    await refreshData();
  };

  const handleQuickStockQty = async (product: Product, nextQty: number) => {
    const client = getSupabaseClient();
    if (!client) return;
    const safeQty = Math.max(0, Math.floor(nextQty));
    const { error } = await client
      .from('products')
      .update({ stock_quantity: safeQty, in_stock: safeQty > 0 ? product.in_stock : false })
      .eq('id', product.id);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }
    await refreshData();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !isOwner) return;
    const client = getSupabaseClient();
    if (!client) return;
    setFeedback(null);

    const { error } = await client.from('products').delete().eq('id', deleteTarget.id);
    if (error) {
      setFeedback({ type: 'error', text: error.message });
      setDeleteTarget(null);
      return;
    }

    if (deleteTarget.image_path) {
      await client.storage.from('product-images').remove([deleteTarget.image_path]);
    }

    setDeleteTarget(null);
    await refreshData();
    setFeedback({ type: 'ok', text: 'Product deleted.' });
  };

  return (
    <AdminLayout title="Products & Stock">
      <div className="space-y-5">
        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-md border text-sm flex items-center justify-between gap-3 ${
              feedback.type === 'ok'
                ? 'bg-[#F0F7F4] border-[#BCDAC9] text-[#1E5C45]'
                : 'bg-[#FDF2F2] border-[#F2CCCC] text-[#8C2D2D]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#4E5D6C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or part numbers..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#CBD5E0] rounded-md"
            />
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-white bg-[#325D7D] rounded-md hover:bg-[#264963] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add product</span>
          </button>
        </div>

        {/* Products Table */}
        <div className="bg-white border border-[#DDE3E9] rounded-lg overflow-hidden">
          <div className="overflow-x-auto clean-scroll">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFBFD] border-b border-[#DDE3E9] text-xs font-semibold text-[#4E5D6C]">
                <tr>
                  <th className="py-3 px-4">Part</th>
                  <th className="py-3 px-4">Brand / Category</th>
                  <th className="py-3 px-4">Price Mode</th>
                  <th className="py-3 px-4">Stock Qty</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F5]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-4 text-center text-sm text-[#4E5D6C]">
                      No products found. Click &ldquo;Add product&rdquo; to create your first item.
                    </td>
                  </tr>
                ) : (
                  filtered.map((product) => (
                    <tr key={product.id} className="hover:bg-[#FAFBFD]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <div className="w-11 h-11 rounded border border-[#DDE3E9] bg-[#F5F7F9] overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-[#4E5D6C]">
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              'No img'
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#161D24] truncate">{product.name}</p>
                            <p className="text-xs font-mono text-[#4E5D6C] num-tabular">
                              {product.part_number}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4E5D6C] whitespace-nowrap">
                        <p className="font-medium text-[#222C36]">
                          {product.brand_id ? brandMap.get(product.brand_id) || '—' : '—'}
                        </p>
                        <p>{product.category_id ? categoryMap.get(product.category_id) || '—' : '—'}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap num-tabular">
                        {product.price_mode === 'show_price'
                          ? formatINR(product.price) || 'Show price (unset)'
                          : product.price_mode === 'stock_only'
                            ? 'Stock only'
                            : 'Call for estimate'}
                        {product.min_bulk_order ? (
                          <p className="text-[11px] text-[#4E5D6C] mt-0.5">
                            Min: {product.min_bulk_order}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <input
                          key={`${product.id}-${product.stock_quantity}`}
                          type="number"
                          min={0}
                          aria-label={`Stock quantity for ${product.name}`}
                          defaultValue={product.stock_quantity}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== product.stock_quantity && Number.isFinite(val)) {
                              void handleQuickStockQty(product, val);
                            }
                          }}
                          className="w-20 h-9 px-2 text-sm num-tabular border border-[#CBD5E0] rounded-md bg-white"
                        />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleQuickStockToggle(product)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors ${
                            product.in_stock
                              ? 'text-[#1E5C45] border-[#BCDAC9] bg-[#F0F7F4] hover:bg-[#E1F0E8]'
                              : 'text-[#8C2D2D] border-[#E8C5C5] bg-[#FDF2F2] hover:bg-[#F9E3E3]'
                          }`}
                        >
                          {product.in_stock ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>In stock</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Out of stock</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="p-2 text-[#4E5D6C] hover:text-[#161D24] hover:bg-[#F0F5F8] rounded-md"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              className="p-2 text-[#8C2D2D] hover:bg-[#FDF2F2] rounded-md"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? 'Edit product' : 'Add product'}
        >
          <div className="w-full max-w-2xl bg-white rounded-lg border border-[#DDE3E9] max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#DDE3E9] flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#161D24]">
                {form.id ? 'Edit product' : 'Add new product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-[#4E5D6C] hover:bg-[#F5F7F9]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#161D24] mb-1">
                    Part name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Heavy Duty Clutch Plate Assembly (380mm)"
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#161D24] mb-1">
                    Part number *
                  </label>
                  <input
                    required
                    value={form.part_number}
                    onChange={(e) => setForm((p) => ({ ...p, part_number: e.target.value }))}
                    placeholder="e.g. IM-TATA-2525-CP"
                    className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E0] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#161D24] mb-1">
                    Minimum bulk order (optional)
                  </label>
                  <input
                    value={form.min_bulk_order}
                    onChange={(e) => setForm((p) => ({ ...p, min_bulk_order: e.target.value }))}
                    placeholder="Leave blank to hide (e.g. 5 units)"
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#161D24] mb-1">Brand</label>
                  <select
                    value={form.brand_id}
                    onChange={(e) => setForm((p) => ({ ...p, brand_id: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md bg-white"
                  >
                    <option value="">Select brand</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#161D24] mb-1">Category</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md bg-white"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#161D24] mb-1">
                    Price mode *
                  </label>
                  <select
                    value={form.price_mode}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, price_mode: e.target.value as PriceMode }))
                    }
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md bg-white"
                  >
                    <option value="show_price">Show price</option>
                    <option value="stock_only">Show only In stock / Out of stock</option>
                    <option value="call_for_estimate">Show Call for estimate</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#161D24] mb-1">
                    Price in ₹ {form.price_mode === 'show_price' ? '*' : '(optional)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required={form.price_mode === 'show_price'}
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="e.g. 6850"
                    className="w-full h-10 px-3 text-sm num-tabular border border-[#CBD5E0] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#161D24] mb-1">
                    Stock quantity
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock_quantity}
                    onChange={(e) => setForm((p) => ({ ...p, stock_quantity: e.target.value }))}
                    className="w-full h-10 px-3 text-sm num-tabular border border-[#CBD5E0] rounded-md"
                  />
                </div>

                <div className="flex items-end gap-5 pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-[#161D24] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.in_stock}
                      onChange={(e) => setForm((p) => ({ ...p, in_stock: e.target.checked }))}
                      className="w-4 h-4 accent-[#325D7D]"
                    />
                    <span>In stock</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm text-[#161D24] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                      className="w-4 h-4 accent-[#325D7D]"
                    />
                    <span>Featured</span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#161D24] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Brief part specification and vehicle compatibility..."
                    className="w-full p-3 text-sm border border-[#CBD5E0] rounded-md"
                  />
                </div>

                {/* Compressed Image Upload */}
                <div className="sm:col-span-2 p-4 bg-[#FAFBFD] border border-[#DDE3E9] rounded-md space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#161D24]">
                        Product photo (auto-compressed before upload)
                      </p>
                      <p className="text-[11px] text-[#4E5D6C]">
                        Resized to max 1200px wide, converted to WebP/JPEG targeting under 200 KB.
                      </p>
                    </div>
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        onChange={(e) => void handleImagePick(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-white border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9] disabled:opacity-60 whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{uploading ? 'Compressing & uploading...' : 'Upload photo'}</span>
                      </button>
                    </div>
                  </div>

                  {compressionStats && (
                    <p className="text-xs text-[#1E5C45] bg-[#F0F7F4] border border-[#BCDAC9] rounded px-3 py-2 num-tabular">
                      Saved {formatBytes(compressionStats.originalBytes)} →{' '}
                      <strong>{formatBytes(compressionStats.compressedBytes)}</strong> (
                      {compressionStats.savedPercent}% smaller, {compressionStats.width}×
                      {compressionStats.height} {compressionStats.format})
                    </p>
                  )}

                  {form.image_url && (
                    <div className="flex items-center gap-3">
                      <img
                        src={form.image_url}
                        alt="Product preview"
                        className="w-20 h-16 object-cover rounded border border-[#DDE3E9] bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, image_url: '', image_path: '' }))}
                        className="text-xs text-[#8C2D2D] hover:underline"
                      >
                        Remove photo
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-[#DDE3E9] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#4E5D6C] border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#325D7D] rounded-md hover:bg-[#264963] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : form.id ? 'Save changes' : 'Add product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner-only Delete Confirmation */}
      {deleteTarget && isOwner && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-lg border border-[#DDE3E9] p-6">
            <h2 className="text-lg font-semibold text-[#161D24]">Delete product?</h2>
            <p className="mt-2 text-sm text-[#4E5D6C]">
              Are you sure you want to permanently remove{' '}
              <strong className="text-[#161D24]">{deleteTarget.name}</strong>?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-sm font-medium text-white bg-[#8C2D2D] rounded-md hover:bg-[#732323]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
