import { useStore } from '../context/StoreContext';
import { TruckBrandMark } from './MechanicalIcons';

/**
 * Refined endless right-to-left brands strip.
 * Deep navy surface with subtle edge fades so brands glide smoothly on mobile and desktop.
 * Intentionally does NOT pause on hover or touch.
 */
export function BrandsMarquee() {
  const { brands } = useStore();

  if (brands.length === 0) return null;

  return (
    <section
      aria-label="Commercial truck brands supplied"
      className="relative bg-[#0E223D] border-y border-[#1E3B61] py-4 sm:py-5 overflow-hidden select-none"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-3 flex items-center gap-3">
        <span className="h-[2px] w-5 bg-[#EA580C] shrink-0" aria-hidden="true" />
        <p className="text-[11px] sm:text-xs font-medium tracking-wide text-[#CBD5E1]">
          Supplying parts for all commercial truck brands in India
        </p>
      </div>

      <div className="relative overflow-hidden">
        {/* Soft left & right edge fades for a polished premium finish on narrow screens */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#0E223D] to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#0E223D] to-transparent z-10"
        />

        <div className="brand-marquee-track" aria-live="off">
          <div className="flex items-center">
            {brands.map((brand) => (
              <TruckBrandMark
                key={`a-${brand.id}`}
                slug={brand.slug}
                shortCode={brand.short_code || brand.name.slice(0, 3).toUpperCase()}
                name={brand.name}
                logoUrl={brand.logo_url}
              />
            ))}
          </div>
          <div className="flex items-center" aria-hidden="true">
            {brands.map((brand) => (
              <TruckBrandMark
                key={`b-${brand.id}`}
                slug={brand.slug}
                shortCode={brand.short_code || brand.name.slice(0, 3).toUpperCase()}
                name={brand.name}
                logoUrl={brand.logo_url}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
