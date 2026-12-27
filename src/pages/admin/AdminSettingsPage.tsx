import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { getSupabaseClient } from '../../lib/supabaseClient';
import { compressProductImage, formatBytes } from '../../lib/imageCompressor';
import { DEFAULT_HERO_SLIDES } from '../../lib/seedData';
import { isPublicShopEmail, isValidGoogleMapsEmbedUrl } from '../../lib/validators';
import type { HeroSlide } from '../../types';

export function AdminSettingsPage() {
  const { user } = useAuth();
  const { settings, heroSlides, refreshData } = useStore();
  const [form, setForm] = useState(() => ({
    ...settings,
    email: isPublicShopEmail(settings.email, user?.email) ? settings.email : '',
  }));
  const [slides, setSlides] = useState<HeroSlide[]>(heroSlides);
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [slideStats, setSlideStats] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Hero save section state
  const [heroSaving, setHeroSaving] = useState(false);
  const [heroFeedback, setHeroFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );

  // Owner password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setForm({
      ...settings,
      email: isPublicShopEmail(settings.email, user?.email) ? settings.email : '',
    });
  }, [settings, user?.email]);

  useEffect(() => {
    setSlides(heroSlides);
  }, [heroSlides]);

  const handleHeroPhotoUpload = async (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const client = getSupabaseClient();
    if (!client) {
      setHeroFeedback({ type: 'error', text: 'Connect Supabase before uploading hero photos.' });
      return;
    }

    setUploadingIdx(idx);
    setHeroFeedback(null);
    try {
      const compressed = await compressProductImage(file);
      const storagePath = `hero/${slides[idx]?.id || `slide-${idx}`}-${Date.now()}.${compressed.format.toLowerCase() === 'jpeg' ? 'jpg' : compressed.format.toLowerCase()}`;

      const { error: uploadError } = await client.storage
        .from('product-images')
        .upload(storagePath, compressed.file, {
          contentType: compressed.file.type,
          upsert: false,
        });

      if (uploadError) throw new Error(uploadError.message);

      const { data: pub } = client.storage.from('product-images').getPublicUrl(storagePath);

      setSlides((prev) =>
        prev.map((slide, i) =>
          i === idx ? { ...slide, image_url: pub.publicUrl, image_path: storagePath } : slide
        )
      );
      setSlideStats((prev) => ({
        ...prev,
        [idx]: `Compressed ${formatBytes(compressed.originalBytes)} → ${formatBytes(compressed.compressedBytes)} (${compressed.savedPercent}% smaller, ${compressed.width}×${compressed.height} ${compressed.format})`,
      }));
      setHeroFeedback({
        type: 'ok',
        text: `Slide ${idx + 1} photo uploaded. Click "Save hero showcase" below to apply it to the Home page.`,
      });
    } catch (err) {
      setHeroFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Hero photo upload failed.',
      });
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleResetSlide = (idx: number) => {
    const fallback = DEFAULT_HERO_SLIDES[idx];
    if (!fallback) return;
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...fallback } : s)));
    setSlideStats((prev) => {
      const next = { ...prev };
      delete next[idx];
      return next;
    });
  };

  const handleSaveHeroSlides = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;

    setHeroSaving(true);
    setHeroFeedback(null);
    try {
      const { error } = await client
        .from('site_settings')
        .update({
          hero_slides: slides.map((s) => ({
            id: s.id,
            label: s.label.trim(),
            detail: s.detail.trim(),
            image_url: s.image_url.trim(),
            image_path: s.image_path || '',
          })),
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      if (error) {
        if (error.message.toLowerCase().includes('hero_slides')) {
          throw new Error(
            'Run this once in Supabase SQL Editor first: ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS hero_slides jsonb;'
          );
        }
        throw new Error(error.message);
      }

      await refreshData();
      setHeroFeedback({ type: 'ok', text: 'Hero showcase photos and titles saved.' });
    } catch (err) {
      setHeroFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save hero showcase.',
      });
    } finally {
      setHeroSaving(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;

    if (form.map_embed_url.trim() && !isValidGoogleMapsEmbedUrl(form.map_embed_url)) {
      setFeedback({
        type: 'error',
        text: 'Map embed URL must be a valid https:// Google Maps link.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const { error } = await client.from('site_settings').upsert({
        id: 1,
        shop_name: form.shop_name.trim(),
        owner_name: form.owner_name.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        email: form.email.trim(),
        address_line: form.address_line.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postal_code: form.postal_code.trim(),
        opening_hours: form.opening_hours.trim(),
        map_embed_url: form.map_embed_url.trim(),
        hero_intro: form.hero_intro.trim(),
        about_heading: form.about_heading.trim(),
        about_body: form.about_body.trim(),
        updated_at: new Date().toISOString(),
      });

      if (error) throw new Error(error.message);
      await refreshData();
      setFeedback({ type: 'ok', text: 'Shop settings saved.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangeOwnPassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);

    if (newPassword.length < 6) {
      setPwFeedback({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwFeedback({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    const client = getSupabaseClient();
    if (!client) return;

    setPwSaving(true);
    try {
      const { error } = await client.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      setNewPassword('');
      setConfirmPassword('');
      setPwFeedback({ type: 'ok', text: 'Your owner password has been updated.' });
    } catch (err) {
      setPwFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update password.',
      });
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <AdminLayout title="Shop Settings" ownerOnly>
      <div className="space-y-8">
        {/* Hero Showcase Photos (Owner-only with Browser Compression) */}
        <form
          onSubmit={(e) => void handleSaveHeroSlides(e)}
          className="bg-white border border-[#D6E0EC] rounded-lg p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A]">Hero Showcase Photos</h2>
            <p className="mt-1 text-xs text-[#475569]">
              Replace any of the 4 Home page hero photos. Uploaded photos are compressed in the
              browser (max 1200px wide, targeting under 200 KB WebP/JPEG) before saving to Supabase
              Storage.
            </p>
          </div>

          {heroFeedback && (
            <div
              role="status"
              className={`p-3 rounded-md border text-sm flex items-center justify-between gap-2 ${
                heroFeedback.type === 'ok'
                  ? 'bg-[#F0F7F4] border-[#BCDAC9] text-[#166534]'
                  : 'bg-[#FDF2F2] border-[#F2CCCC] text-[#991B1B]'
              }`}
            >
              <span>{heroFeedback.text}</span>
              <button type="button" onClick={() => setHeroFeedback(null)} aria-label="Dismiss">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {slides.map((slide, idx) => (
              <div
                key={slide.id}
                className="border border-[#D6E0EC] rounded-lg p-4 bg-[#F6F9FC] space-y-3"
              >
                <div className="flex items-start gap-4">
                  <div className="w-28 aspect-[4/3] rounded-md overflow-hidden bg-[#0B1F3A] border border-[#CBD5E1] shrink-0">
                    <img
                      src={slide.image_url}
                      alt={slide.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-xs font-bold text-[#0B1F3A]">Slide {idx + 1}</p>
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {uploadingIdx === idx ? 'Compressing...' : 'Upload photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          disabled={uploadingIdx === idx}
                          onChange={(e) => void handleHeroPhotoUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleResetSlide(idx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#475569] bg-white border border-[#CBD5E1] rounded-md hover:text-[#0B1F3A]"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>
                </div>

                {slideStats[idx] && (
                  <p className="text-[11px] text-[#166534] bg-[#F0F7F4] border border-[#BCDAC9] rounded px-2.5 py-1.5 num-tabular">
                    {slideStats[idx]}
                  </p>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-[#334155] mb-1">
                    Part title
                  </label>
                  <input
                    required
                    value={slide.label}
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s))
                      )
                    }
                    className="w-full h-9 px-2.5 text-sm bg-white border border-[#CBD5E1] rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#334155] mb-1">
                    Short description
                  </label>
                  <input
                    value={slide.detail}
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, detail: e.target.value } : s))
                      )
                    }
                    className="w-full h-9 px-2.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={heroSaving || uploadingIdx !== null}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#173A63] disabled:opacity-60"
            >
              {heroSaving ? 'Saving hero showcase...' : 'Save hero showcase'}
            </button>
          </div>
        </form>

        {/* Business, Contact & About Details */}
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="bg-white border border-[#D6E0EC] rounded-lg p-6 space-y-5"
        >
          <h2 className="text-base font-bold text-[#0B1F3A]">
            Business, Contact &amp; About Details
          </h2>

          {feedback && (
            <div
              role="status"
              className={`p-3 rounded-md border text-sm flex items-center justify-between ${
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Shop name *</label>
              <input
                required
                value={form.shop_name}
                onChange={(e) => setForm((p) => ({ ...p, shop_name: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Owner name *</label>
              <input
                required
                value={form.owner_name}
                onChange={(e) => setForm((p) => ({ ...p, owner_name: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Phone number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full h-10 px-3 text-sm num-tabular border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">WhatsApp number *</label>
              <input
                required
                value={form.whatsapp}
                onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
                className="w-full h-10 px-3 text-sm num-tabular border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">
                Public shop email (optional — leave blank to hide on website)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="Optional separate public business email"
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Street address *</label>
              <input
                required
                value={form.address_line}
                onChange={(e) => setForm((p) => ({ ...p, address_line: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">City *</label>
              <input
                required
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">State *</label>
                <input
                  required
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">PIN code *</label>
                <input
                  required
                  value={form.postal_code}
                  onChange={(e) => setForm((p) => ({ ...p, postal_code: e.target.value }))}
                  className="w-full h-10 px-3 text-sm num-tabular border border-[#CBD5E1] rounded-md"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Opening hours *</label>
              <input
                required
                value={form.opening_hours}
                onChange={(e) => setForm((p) => ({ ...p, opening_hours: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">
                Google Map embed URL (https://www.google.com/maps...)
              </label>
              <input
                type="url"
                value={form.map_embed_url}
                onChange={(e) => setForm((p) => ({ ...p, map_embed_url: e.target.value }))}
                className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Home page introduction</label>
              <textarea
                rows={2}
                value={form.hero_intro}
                onChange={(e) => setForm((p) => ({ ...p, hero_intro: e.target.value }))}
                className="w-full p-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">About page heading</label>
              <input
                value={form.about_heading}
                onChange={(e) => setForm((p) => ({ ...p, about_heading: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">
                About page text (separate paragraphs with a blank line)
              </label>
              <textarea
                rows={6}
                value={form.about_body}
                onChange={(e) => setForm((p) => ({ ...p, about_body: e.target.value }))}
                className="w-full p-3 text-sm border border-[#CBD5E1] rounded-md"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] disabled:opacity-60"
            >
              {saving ? 'Saving settings...' : 'Save shop settings'}
            </button>
          </div>
        </form>

        {/* Owner Password Change */}
        <form
          onSubmit={(e) => void handleChangeOwnPassword(e)}
          className="bg-white border border-[#D6E0EC] rounded-lg p-6 space-y-4 max-w-xl"
        >
          <h2 className="text-base font-bold text-[#0B1F3A]">Change Owner Password</h2>
          {pwFeedback && (
            <div
              role="status"
              className={`p-3 rounded-md border text-sm ${
                pwFeedback.type === 'ok'
                  ? 'bg-[#F0F7F4] border-[#BCDAC9] text-[#166534]'
                  : 'bg-[#FDF2F2] border-[#F2CCCC] text-[#991B1B]'
              }`}
            >
              {pwFeedback.text}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium mb-1">New password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Confirm new password</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md"
            />
          </div>
          <button
            type="submit"
            disabled={pwSaving}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#173A63] disabled:opacity-60"
          >
            {pwSaving ? 'Updating...' : 'Update owner password'}
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
