import { useState } from 'react';
import { MessageCircle, Phone, CheckCircle2, XCircle } from 'lucide-react';
import type { Brand, Category, Product } from '../types';
import { useStore } from '../context/StoreContext';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatINR,
  isValidSafeImageUrl,
} from '../lib/validators';
import { ProductPlaceholderVisual } from './MechanicalIcons';

interface ProductCardProps {
  product: Product;
  brand?: Brand;
  category?: Category;
}

export function ProductCard({ product, brand, category }: ProductCardProps) {
  const { settings } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  const brandName = brand?.name || 'Commercial';
  const categoryName = category?.name || 'Mechanical Parts';
  const hasPhoto = Boolean(product.image_url && isValidSafeImageUrl(product.image_url) && !imgFailed);

  const waMessage = `Hi, I want a bulk quote for ${product.name} (${brandName}).`;
  const waHref = buildWhatsAppHref(settings.whatsapp, waMessage);
  const telHref = buildTelHref(settings.phone);

  const minOrderText = product.min_bulk_order?.trim();

  return (
    <article className="flex flex-col h-full bg-[#0E223D] border border-[#1E3659] rounded-xl overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:border-[#FF6B00]/80">
      <div className="aspect-[4/3] w-full bg-[#071324] border-b border-[#1E3659] overflow-hidden">
        {hasPhoto ? (
          <img
            src={product.image_url}
            alt={`${product.name} for ${brandName} trucks – ${settings.shop_name} Raipur`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <ProductPlaceholderVisual categorySlug={category?.slug} title={brandName} />
        )}
      </div>

      <div className="flex flex-col flex-1 p-5">
        <p className="text-xs text-[#94A3B8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-semibold text-[#FF6B00]">{brandName}</span>
          <span aria-hidden="true">·</span>
          <span>{categoryName}</span>
        </p>

        <h3 className="mt-2 text-base font-bold text-white leading-snug">{product.name}</h3>

        <p className="mt-1.5 text-xs font-mono text-[#94A3B8] num-tabular">
          Part No. {product.part_number}
        </p>

        <div className="mt-4 pt-3 border-t border-[#1E3659] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-sm">
            {product.price_mode === 'show_price' && product.price !== null ? (
              <span className="font-bold text-white num-tabular">{formatINR(product.price)}</span>
            ) : product.price_mode === 'call_for_estimate' ? (
              <span className="font-semibold text-[#E2E8F0]">Call for estimate</span>
            ) : (
              <span className="text-xs text-[#94A3B8]">Availability</span>
            )}

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                product.in_stock ? 'text-[#4ADE80]' : 'text-[#F87171]'
              }`}
            >
              {product.in_stock ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>In stock</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Out of stock</span>
                </>
              )}
            </span>
          </div>

          {minOrderText ? (
            <p className="text-xs text-[#94A3B8] num-tabular">
              Minimum order: <span className="font-semibold text-white">{minOrderText}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto pt-5 flex flex-col gap-2">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#FF6B00] rounded-md hover:bg-[#E05E00] transition-colors duration-150"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Get bulk quote on WhatsApp</span>
          </a>
          <a
            href={telHref}
            className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#081529] border border-[#24446E] rounded-md hover:bg-[#12294A] transition-colors duration-150"
          >
            <Phone className="w-4 h-4 shrink-0 text-[#FF6B00]" aria-hidden="true" />
            <span>Call now</span>
          </a>
        </div>
      </div>
    </article>
  );
}
