import { Link } from 'react-router-dom';
import { MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { buildTelHref, buildWhatsAppHref, formatDisplayPhone } from '../lib/validators';

export function AboutPage() {
  const { settings } = useStore();
  const paragraphs = settings.about_body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const waHref = buildWhatsAppHref(
    settings.whatsapp,
    `Hi, I want to enquire about bulk truck parts supply from ${settings.shop_name}.`
  );
  const telHref = buildTelHref(settings.phone);

  return (
    <>
      <SeoHead
        title={`About ${settings.shop_name} – ${settings.owner_name} | Raipur`}
        description="Learn about Indian Motors and Mr. MD Anwar, a bulk truck auto parts dealer in Raipur serving workshops, fleet owners, and spare parts shops."
      />

      <section className="bg-gradient-to-br from-[#0B1F3A] to-[#173A63] text-white border-b-4 border-[#EA580C]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
            About Our Shop
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {settings.about_heading}
          </h1>
          <p className="mt-3 text-sm text-[#CBD5E1]">
            Proprietor: <span className="font-semibold text-white">{settings.owner_name}</span>{' '}
            <span aria-hidden="true" className="text-[#FACC15]">·</span> {settings.city},{' '}
            {settings.state}
          </p>
        </div>
      </section>

      <section className="bg-[#EAF0F7]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
          <div className="p-6 sm:p-8 bg-white border border-[#D2DCE8] rounded-xl space-y-5 text-base leading-relaxed text-[#334155]">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 bg-[#0B1F3A] text-white border border-[#1C3A63] rounded-xl">
              <h2 className="text-base font-bold text-[#FACC15]">Bulk Dealer Focus</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                Supply tailored for commercial garages, transport fleets, and spare parts retailers
                sourcing mechanical components in volume.
              </p>
            </div>
            <div className="p-6 bg-[#122D52] text-white border border-[#EA580C]/60 rounded-xl">
              <h2 className="text-base font-bold text-[#FACC15]">Primary OEM Brands</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">
                Dedicated availability for Tata truck parts and Mahindra OEM parts, alongside
                replacement spares for every major truck brand in India.
              </p>
            </div>
            <div className="p-6 bg-[#173A63] text-white border border-[#274B7B] rounded-xl">
              <h2 className="text-base font-bold text-[#FACC15]">Direct Enquiry</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                No online checkout or waiting queues. Speak directly with the shop counter by phone
                or WhatsApp for availability and bulk quotes.
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 bg-[#0B1F3A] text-white rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h2 className="text-lg font-bold text-white">
                Need a bulk quote for your workshop or fleet?
              </h2>
              <p className="mt-1 text-sm text-[#CBD5E1]">
                Share your part list on WhatsApp or call {settings.shop_name} directly.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <a
                href={telHref}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] bg-[#FACC15] rounded-md hover:bg-[#EAB308] transition-colors whitespace-nowrap num-tabular"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>{formatDisplayPhone(settings.phone)}</span>
              </a>
            </div>
          </div>

          <div>
            <Link
              to="/catalogue"
              className="text-sm font-bold text-[#EA580C] hover:text-[#C2410C] hover:underline"
            >
              Browse truck parts catalogue
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
