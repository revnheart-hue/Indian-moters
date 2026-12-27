import { useStore } from '../context/StoreContext';
import { TruckBrandMark } from './MechanicalIcons';

/**
 * Premium endless right-to-left brand marquee:
 * - Soft left/right navy fade-out masks
 * - Smooth pause on hover
 * - Monochrome logos that reveal full color on hover
 */
export function BrandsMarquee() {
  const { brands } = useStore();

  if (brands.length === 0) return null;

  return (
    <section
      aria-label="Commercial truck brands supplied"
      className="relative bg-[#071324] border-y border-[#1A3152] py-5 overflow-hidden select-none brand-marquee-wrapper"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="h-[2px] w-5 bg-[#FF6B00] shrink-0" aria-hidden="true" />
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
            Trusted across India&apos;s commercial truck fleet brands
          </p>
        </div>
        <span className="hidden sm:inline text-[11px] text-[#64748B]">
          Hover to pause
        </span>
      </div>

      <div className="relative overflow-hidden">
        {/* Fade-out masks (transparent -> navy) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-28 bg-gradient-to-r from-[#071324] via-[#071324]/80 to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-28 bg-gradient-to-l from-[#071324] via-[#071324]/80 to-transparent z-10"
        />

        <div className="brand-marquee-track" aria-live="off">
          <div className="flex items-center">
            {brands.map((brand) => (
              <div
                key={`a-${brand.id}`}
                className="grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all duration-200"
              >
                <TruckBrandMark
                  slug={brand.slug}
                  shortCode={brand.short_code || brand.name.slice(0, 3).toUpperCase()}
                  name={brand.name}
                  logoUrl={brand.logo_url}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center" aria-hidden="true">
            {brands.map((brand) => (
              <div
                key={`b-${brand.id}`}
                className="grayscale opacity-70 hover:grayscale-0 hover:opacity-100 transition-all duration-200"
              >
                <TruckBrandMark
                  slug={brand.slug}
                  shortCode={brand.short_code || brand.name.slice(0, 3).toUpperCase()}
                  name={brand.name}
                  logoUrl={brand.logo_url}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
