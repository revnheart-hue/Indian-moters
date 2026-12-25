import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, Phone, Cog, Disc3, Gauge, ShieldCheck, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { BrandsMarquee } from '../components/BrandsMarquee';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatDisplayPhone,
  isValidSafeImageUrl,
} from '../lib/validators';

function getCategoryIcon(slug: string) {
  if (slug.includes('gear')) return Cog;
  if (slug.includes('clutch')) return Disc3;
  if (slug.includes('suspension') || slug.includes('brake')) return ShieldCheck;
  if (slug.includes('electrical')) return Zap;
  return Gauge;
}

const CATEGORY_CARD_STYLES = [
  'bg-[#0B1F3A] text-white border-[#1C3A63] hover:border-[#EA580C]',
  'bg-[#122D52] text-white border-[#224472] hover:border-[#EA580C]',
  'bg-[#163661] text-white border-[#274B7B] hover:border-[#FACC15]',
  'bg-[#0F2747] text-white border-[#20406B] hover:border-[#EA580C]',
  'bg-[#183354] text-white border-[#2B4B74] hover:border-[#FACC15]',
];

export function HomePage() {
  const { settings, heroSlides, categories } = useStore();
  const [slideIndex, setSlideIndex] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const safeIndex = heroSlides.length > 0 ? slideIndex % heroSlides.length : 0;
  const currentSlide = heroSlides[safeIndex];

  const waHref = buildWhatsAppHref(
    settings.whatsapp,
    `Hi, I want a bulk quote for truck auto parts from ${settings.shop_name}.`
  );
  const telHref = buildTelHref(settings.phone);

  return (
    <>
      <SeoHead
        title={`${settings.shop_name} – Bulk Truck Auto Parts Dealer in Raipur`}
        description="Indian Motors is a bulk truck auto parts dealer in Raipur, Chhattisgarh supplying Tata truck parts, Mahindra OEM parts, engine, gearbox, and clutch components."
      />

      {/* Deep Navy Hero Section with Real Photo Crossfade Showcase */}
      <section className="bg-gradient-to-br from-[#0B1F3A] via-[#0F294D] to-[#173A63] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-[11px] sm:text-xs font-semibold tracking-wider text-[#FACC15] uppercase">
                Raipur, Chhattisgarh · Bulk Commercial Supply
              </p>
              <h1
                className="mt-2.5 sm:mt-3 text-white font-bold tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(1.95rem, 4.2vw, 3.5rem)' }}
              >
                Bulk Truck Auto Parts Dealer in Raipur
              </h1>
              <p className="mt-4 sm:mt-5 text-[15px] sm:text-lg leading-relaxed text-[#CBD5E1] max-w-xl">
                {settings.hero_intro}
              </p>

              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors duration-150 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Get bulk quote</span>
                </a>
                <a
                  href={telHref}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm font-semibold text-white bg-[#132F55] border border-[#3B6294] rounded-md hover:bg-[#1B3E6D] transition-colors duration-150 whitespace-nowrap num-tabular"
                >
                  <Phone className="w-4 h-4 shrink-0 text-[#FACC15]" aria-hidden="true" />
                  <span>Call {formatDisplayPhone(settings.phone)}</span>
                </a>
              </div>

              <div className="mt-6 sm:mt-8 pt-5 border-t border-[#22416A] flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1.5 text-xs text-[#E2E8F0]">
                <span>Tata OEM Parts</span>
                <span aria-hidden="true" className="text-[#FACC15]">·</span>
                <span>Mahindra OEM Parts</span>
                <span aria-hidden="true" className="text-[#FACC15]">·</span>
                <span>Workshops, Fleets &amp; Shops</span>
              </div>
            </div>

            {/* Right Real Photo Showcase with Smooth Crossfade */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="flex-1 flex flex-col bg-[#08172B] border border-[#244775] rounded-xl overflow-hidden shadow-lg">
                {/* Large crossfading photo frame */}
                <div className="relative aspect-[4/3] w-full bg-[#071527] overflow-hidden">
                  {heroSlides.map((slide, idx) => {
                    const isActive = idx === safeIndex;
                    const showImg =
                      Boolean(slide.image_url) &&
                      isValidSafeImageUrl(slide.image_url) &&
                      !failedSlides[slide.id];
                    return (
                      <div
                        key={slide.id}
                        aria-hidden={!isActive}
                        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                          isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                        }`}
                      >
                        {showImg ? (
                          <img
                            src={slide.image_url}
                            alt={`${slide.label} – commercial truck auto part`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-[#0B1F3A] text-sm text-[#CBD5E1] px-6 text-center">
                            {slide.label}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div
                    className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#08172B] via-[#08172B]/50 to-transparent z-20 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>

                {/* Part name & selector tabs below photo */}
                {currentSlide && (
                  <div className="p-5 sm:p-6 bg-[#08172B] flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-4 min-h-[56px]">
                      <div key={currentSlide.id} className="anim-hero-enter">
                        <p
                          className="text-xl font-bold text-white"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {currentSlide.label}
                        </p>
                        <p className="mt-1 text-sm text-[#CBD5E1]">{currentSlide.detail}</p>
                      </div>
                      <span className="text-xs font-mono text-[#FACC15] num-tabular whitespace-nowrap shrink-0 pt-1">
                        0{safeIndex + 1} / 0{heroSlides.length}
                      </span>
                    </div>

                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                      role="tablist"
                      aria-label="Hero truck parts showcase"
                    >
                      {heroSlides.map((slide, idx) => (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={idx === safeIndex}
                          onClick={() => setSlideIndex(idx)}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-md border text-center transition-colors duration-150 whitespace-nowrap truncate ${
                            idx === safeIndex
                              ? 'bg-[#EA580C] text-white border-[#EA580C]'
                              : 'bg-[#102746] text-[#CBD5E1] border-[#244775] hover:text-white hover:border-[#FACC15]'
                          }`}
                        >
                          {slide.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Endless Right-to-Left Truck Brands Strip (High-energy Yellow band) */}
      <BrandsMarquee />

      {/* Colored Bulk Dealer Introduction Band */}
      <section className="bg-[#EAF0F7] border-b border-[#D2DCE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
                Wholesale Truck Spare Parts
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
                Bulk supply built for commercial vehicle businesses
              </h2>
            </div>
            <div className="lg:col-span-7 p-6 sm:p-8 bg-white border border-[#D2DCE8] rounded-xl space-y-4 text-base leading-relaxed text-[#334155]">
              <p>
                Led by {settings.owner_name}, {settings.shop_name} focuses exclusively on bulk
                truck auto parts in {settings.city}. We supply mechanical spare parts for Tata and
                Mahindra OEM vehicles alongside replacement components for all heavy commercial
                truck brands operating across India.
              </p>
              <p>
                Workshops, fleet operators, and retail parts counters can browse our catalogue for
                Tata truck parts Raipur and Mahindra truck parts Raipur, then request bulk pricing
                directly on WhatsApp or by phone.
              </p>
              <div className="pt-2">
                <Link
                  to="/catalogue"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C] transition-colors"
                >
                  <span>Browse the full parts catalogue</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Colored Highlighted Category Cards */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
                Core Inventory
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1F3A]">
                Highlighted Part Categories
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#475569]">
                Select a mechanical assembly group to filter bulk truck parts in our catalogue.
              </p>
            </div>
            <Link
              to="/catalogue"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A] hover:text-[#EA580C] transition-colors whitespace-nowrap"
            >
              <span>View all products</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat, index) => {
              const Icon = getCategoryIcon(cat.slug);
              const cardTheme = CATEGORY_CARD_STYLES[index % CATEGORY_CARD_STYLES.length];
              return (
                <Link
                  key={cat.id}
                  to={`/catalogue?category=${encodeURIComponent(cat.slug)}`}
                  className={`group flex flex-col justify-between p-6 border-2 rounded-xl transition-all duration-150 hover:-translate-y-0.5 ${cardTheme}`}
                >
                  <div>
                    <div className="w-11 h-11 rounded-lg bg-[#FACC15] text-[#0B1F3A] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-white">{cat.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/85">
                      {cat.description}
                    </p>
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#FACC15]">
                    <span>Explore {cat.name.toLowerCase()}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bold Orange Bulk Enquiry CTA Band */}
      <section className="bg-[#EA580C] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Need bulk truck parts pricing today?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-white/90 max-w-xl">
              Send your part list or part numbers directly on WhatsApp or call our {settings.city}{' '}
              counter for current stock and bulk quotes.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm font-semibold text-[#0B1F3A] bg-[#FACC15] rounded-md hover:bg-[#EAB308] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp Quote</span>
            </a>
            <a
              href={telHref}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122D52] transition-colors whitespace-nowrap num-tabular"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Call {formatDisplayPhone(settings.phone)}</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
