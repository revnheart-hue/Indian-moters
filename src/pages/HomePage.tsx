import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cog,
  Droplets,
  Gauge,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { BrandsMarquee } from '../components/BrandsMarquee';
import { Reveal } from '../components/Reveal';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatDisplayPhone,
  isValidSafeImageUrl,
} from '../lib/validators';

const SHORT_PILL_LABELS = ['Engine', 'Inline 6', 'Gearbox', 'Clutch'];

function getCategoryIcon(slug: string, name: string) {
  const key = `${slug} ${name}`.toLowerCase();
  if (key.includes('gear') || key.includes('trans')) return Cog;
  if (key.includes('brake') || key.includes('susp')) return ShieldCheck;
  if (key.includes('filter') || key.includes('lub')) return Droplets;
  if (key.includes('electr')) return Zap;
  if (key.includes('body') || key.includes('cabin')) return Truck;
  return Gauge;
}

const TRUST_STATS = [
  { value: '12+', label: 'Commercial Brands' },
  { value: '500+', label: 'Bulk SKUs Stocked' },
  { value: 'Pan-India', label: 'Dispatch Network' },
  { value: 'OEM-Grade', label: 'Verified Parts' },
];

const WHY_ITEMS = [
  {
    num: '01',
    title: 'OEM-Grade Parts',
    text: 'Genuine-spec Tata, Mahindra, and multi-brand mechanical assemblies engineered for heavy commercial duty cycles.',
  },
  {
    num: '02',
    title: 'Bulk Pricing',
    text: 'Direct wholesale margins structured for workshops, fleet owners, transport contractors, and retail counters.',
  },
  {
    num: '03',
    title: 'Pan-India Supply',
    text: 'Secure carton packing and prompt transport dispatch from Raipur to major highway corridors nationwide.',
  },
  {
    num: '04',
    title: 'Led by Mr. MD Anwar',
    text: 'Direct owner-supervised counter support on phone and WhatsApp so part numbers and fitment are confirmed fast.',
  },
];

const HOW_STEPS = [
  {
    step: 'Step 01',
    title: 'Send part list on WhatsApp',
    text: 'Share part numbers, names, or vehicle model with required bulk quantities.',
  },
  {
    step: 'Step 02',
    title: 'Get bulk quote',
    text: 'Our counter confirms live stock availability and sends wholesale pricing within business hours.',
  },
  {
    step: 'Step 03',
    title: 'Dispatch across India',
    text: 'Approved bulk orders are packed securely and dispatched directly from Raipur.',
  },
];

export function HomePage() {
  const { settings, heroSlides, categories } = useStore();
  const [slideIndex, setSlideIndex] = useState(0);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const safeIndex = heroSlides.length > 0 ? slideIndex % heroSlides.length : 0;
  const currentSlide = heroSlides[safeIndex];

  const waHref = buildWhatsAppHref(
    settings.whatsapp,
    `Hi, I want a bulk quote for truck auto parts from ${settings.shop_name}.`
  );
  const telHref = buildTelHref(settings.phone);

  // Ensure crisp 6-card showcase on home while linking to real slugs
  const displayCategories =
    categories.length >= 4
      ? categories.slice(0, 6)
      : [
          { id: 'c1', name: 'Truck Engine', slug: 'engine-parts', description: 'Piston kits, overhaul gaskets, liners, oil pumps, and cylinder heads.' },
          { id: 'c2', name: 'Transmission & Gearbox', slug: 'gearbox-parts', description: 'Gearbox assemblies, synchro rings, counter shafts, and bearings.' },
          { id: 'c3', name: 'Brakes & Suspension', slug: 'suspension-brakes', description: 'Leaf springs, kingpin kits, brake liners, and air brake chambers.' },
          { id: 'c4', name: 'Filters & Lubricants', slug: 'filters-lubricants', description: 'Oil, fuel, and air filtration kits plus heavy-duty diesel fluids.' },
          { id: 'c5', name: 'Electricals', slug: 'electrical', description: 'Starter motors, 24V alternators, wiring harnesses, and sensors.' },
          { id: 'c6', name: 'Body & Cabin', slug: 'body-cabin', description: 'Mirrors, wiper motors, cabin mounts, latches, and heavy lighting.' },
        ];

  return (
    <>
      <SeoHead
        title={`${settings.shop_name} – Heavy-Duty Bulk Truck Auto Parts in Raipur`}
        description="Indian Motors supplies bulk Tata and Mahindra OEM truck parts, engines, gearboxes, brakes, and electricals from Raipur, Chhattisgarh with Pan-India dispatch."
      />

      {/* HERO SECTION */}
      <section className="industrial-grain bg-gradient-to-b from-[#071324] via-[#091930] to-[#081529] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-[13px] sm:text-[14px] font-semibold uppercase tracking-[0.08em] text-[#FF6B00]">
                Raipur, Chhattisgarh · Bulk Commercial Supply
              </p>

              <h1
                className="mt-4 font-bold tracking-tight leading-[1.05]"
                style={{ fontSize: 'clamp(2.3rem, 4.6vw, 3.85rem)' }}
              >
                <span className="block text-white">Heavy-Duty Truck Parts.</span>
                <span className="block bg-gradient-to-r from-[#FF6B00] via-[#FF8524] to-[#FFA94D] bg-clip-text text-transparent">
                  Supplied at Scale.
                </span>
              </h1>

              <p className="mt-4 text-[15px] sm:text-[17px] leading-relaxed text-[#CBD5E1] max-w-xl">
                {settings.hero_intro}
              </p>

              {/* Tightened gap (~30% closer) between subheadline and CTAs */}
              <div className="mt-5 flex flex-col sm:flex-row gap-3">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 text-sm font-semibold text-white bg-[#FF6B00] rounded-md hover:bg-[#E05E00] transition-colors duration-150 whitespace-nowrap shadow-md shadow-[#FF6B00]/20"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Get Bulk Quote on WhatsApp</span>
                </a>
                <a
                  href={telHref}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 text-sm font-semibold text-white bg-[#0F2442] border border-[#284A78] rounded-md hover:bg-[#163156] hover:border-[#FF6B00]/70 transition-colors duration-150 whitespace-nowrap num-tabular"
                >
                  <Phone className="w-4 h-4 shrink-0 text-[#FF6B00]" aria-hidden="true" />
                  <span>Call {formatDisplayPhone(settings.phone)}</span>
                </a>
              </div>

              <p className="mt-3 text-xs text-[#94A3B8]">
                Response within business hours. Direct counter support — no online cart or middlemen.
              </p>
            </div>

            {/* Right Integrated Photo Showcase Card */}
            <div className="lg:col-span-6">
              <div className="bg-[#06101F] border border-[#1E3659] rounded-xl overflow-hidden shadow-2xl shadow-black/40">
                {/* Seamless vignette photo stage (zero halo/glow cutout) */}
                <div className="relative aspect-[4/3] w-full bg-[#06101F] overflow-hidden">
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
                            alt={`${slide.label} – heavy commercial truck auto part`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedSlides((prev) => ({ ...prev, [slide.id]: true }))
                            }
                            className="w-full h-full object-cover brightness-95 contrast-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-[#081529] text-sm text-[#94A3B8] px-6 text-center">
                            {slide.label}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Dark radial vignette blends photo cleanly into #06101F frame */}
                  <div
                    className="hero-photo-vignette absolute inset-0 z-20 pointer-events-none"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#06101F] via-[#06101F]/65 to-transparent z-20 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>

                {/* Progress bar + controls */}
                {currentSlide && (
                  <div className="px-5 pt-2 pb-5 sm:px-6 sm:pb-6 bg-[#06101F]">
                    {/* Animated slide progress bar */}
                    <div className="h-[2px] w-full bg-[#172B47] overflow-hidden rounded-full mb-4">
                      <div
                        key={`prog-${safeIndex}`}
                        className="h-full w-full bg-[#FF6B00] anim-hero-progress"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4 min-h-[54px]">
                      <div key={currentSlide.id} className="anim-hero-enter">
                        <p
                          className="text-lg sm:text-xl font-bold text-white"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {currentSlide.label}
                        </p>
                        <p className="mt-1 text-xs sm:text-sm text-[#94A3B8] leading-snug">
                          {currentSlide.detail}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-medium text-[#FF6B00] num-tabular whitespace-nowrap shrink-0 pt-1">
                        0{safeIndex + 1} / 0{heroSlides.length}
                      </span>
                    </div>

                    {/* Clean non-truncating pills (horizontal scroll fallback on tiny screens) */}
                    <div
                      className="mt-4 flex sm:grid sm:grid-cols-4 gap-2 overflow-x-auto clean-scroll pb-0.5"
                      role="tablist"
                      aria-label="Hero assembly selector"
                    >
                      {heroSlides.map((slide, idx) => {
                        const shortLabel =
                          slide.label.length <= 10
                            ? slide.label
                            : SHORT_PILL_LABELS[idx] || slide.label.split(' ')[0];
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={idx === safeIndex}
                            onClick={() => setSlideIndex(idx)}
                            className={`px-3 py-2 text-xs font-semibold rounded-md border text-center transition-colors duration-150 whitespace-nowrap shrink-0 ${
                              idx === safeIndex
                                ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                                : 'bg-[#0C1D35] text-[#CBD5E1] border-[#1E3659] hover:text-white hover:border-[#FF6B00]/70'
                            }`}
                          >
                            {shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STATS ROW */}
      <section aria-label="Key supply capabilities" className="bg-[#0B1C33] border-t border-[#1A3152]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-5 lg:gap-y-0">
            {TRUST_STATS.map((stat, idx) => (
              <div
                key={stat.label}
                className={`px-3 sm:px-6 text-center ${
                  idx > 0 ? 'lg:border-l lg:border-[#FF6B00]/45' : ''
                } ${idx % 2 === 1 ? 'border-l border-[#FF6B00]/35 lg:border-[#FF6B00]/45' : ''}`}
              >
                <p
                  className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-white num-tabular"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {stat.value}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BRAND LOGO MARQUEE (Fade-out masks, pause on hover, monochrome -> color) */}
      <BrandsMarquee />

      {/* PRODUCT CATEGORIES (6 sleek dark cards) */}
      <section className="industrial-grain bg-[#09182D] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#FF6B00]">
                  Product Categories
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
                  Built for Every Heavy-Duty System
                </h2>
              </div>
              <Link
                to="/catalogue"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF6B00] hover:text-[#FFA94D] transition-colors whitespace-nowrap"
              >
                <span>Open full catalogue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayCategories.map((cat, idx) => {
              const Icon = getCategoryIcon(cat.slug, cat.name);
              return (
                <Reveal key={cat.id} delayMs={idx * 45}>
                  <Link
                    to={`/catalogue?category=${encodeURIComponent(cat.slug)}`}
                    className="group flex flex-col justify-between h-full p-6 bg-[#0E223D] border border-[#1E3659] rounded-xl transition-all duration-200 hover:-translate-y-1 hover:border-[#FF6B00]/80 hover:bg-[#112A4C]"
                  >
                    <div>
                      <div className="w-11 h-11 rounded-lg bg-[#081529] border border-[#1E3659] text-[#FF6B00] flex items-center justify-center group-hover:border-[#FF6B00]/60 transition-colors">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-white group-hover:text-[#FFA94D] transition-colors">
                        {cat.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
                        {cat.description}
                      </p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6B00]">
                      <span>View parts</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY INDIAN MOTORS (4 numbered editorial blocks) */}
      <section className="bg-[#071324] border-y border-[#1A3152] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#FF6B00]">
              Why Indian Motors
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white max-w-2xl">
              Reliable Wholesale Counter. Zero Guesswork.
            </h2>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_ITEMS.map((item, idx) => (
              <Reveal key={item.num} delayMs={idx * 55}>
                <div className="h-full pt-5 border-t-2 border-[#FF6B00]/80">
                  <span className="text-xs font-mono font-bold text-[#FF6B00] num-tabular">
                    {item.num}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS (3-step workflow) */}
      <section className="industrial-grain bg-[#0B1C33] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#FF6B00]">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
              Bulk Enquiry to Dispatch in 3 Steps
            </h2>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            {HOW_STEPS.map((s, idx) => (
              <Reveal key={s.step} delayMs={idx * 60}>
                <div className="h-full p-6 sm:p-7 bg-[#071324] border border-[#1E3659] rounded-xl flex flex-col">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#FF6B00]">
                    {s.step}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-white">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FULL-WIDTH SAFETY ORANGE CTA BAND */}
      <section className="bg-[#FF6B00] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
              Need bulk truck parts pricing today?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-white/95 max-w-xl">
              Send your part list on WhatsApp or call our {settings.city} counter for current stock
              and wholesale quotes. Response within business hours.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 text-sm font-bold text-white bg-[#071324] rounded-md hover:bg-[#0F2442] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0 text-[#FF6B00]" aria-hidden="true" />
              <span>Get Quote on WhatsApp</span>
            </a>
            <a
              href={telHref}
              className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 text-sm font-bold text-[#071324] bg-white rounded-md hover:bg-[#F1F5F9] transition-colors whitespace-nowrap num-tabular"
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
