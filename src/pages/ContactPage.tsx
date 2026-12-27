import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatDisplayPhone,
  isPublicShopEmail,
  isValidGoogleMapsEmbedUrl,
} from '../lib/validators';

export function ContactPage() {
  const { settings } = useStore();

  const telHref = buildTelHref(settings.phone);
  const waHref = buildWhatsAppHref(
    settings.whatsapp,
    `Hi, I want to enquire about bulk truck parts from ${settings.shop_name} in ${settings.city}.`
  );
  const fullAddress = `${settings.address_line}, ${settings.city}, ${settings.state} ${settings.postal_code}`;
  const validMap = isValidGoogleMapsEmbedUrl(settings.map_embed_url);

  return (
    <>
      <SeoHead
        title={`Contact ${settings.shop_name} – Bulk Truck Parts Shop in Raipur`}
        description="Contact Indian Motors in Raipur, Chhattisgarh for bulk Tata and Mahindra truck auto parts. Call, message on WhatsApp, or visit our counter during opening hours."
      />

      <section className="bg-gradient-to-br from-[#0B1F3A] to-[#173A63] text-white border-b-4 border-[#EA580C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
            Shop Details &amp; Location
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Contact {settings.shop_name}
          </h1>
          <p className="mt-3 text-base text-[#CBD5E1] max-w-2xl">
            Reach our Raipur counter for bulk truck auto parts pricing, part number verification,
            and stock availability across commercial vehicle brands.
          </p>
        </div>
      </section>

      <section className="bg-[#EAF0F7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Contact Info Column */}
            <div className="lg:col-span-5 bg-white border border-[#D2DCE8] rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-8">
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#0B1F3A] text-[#FACC15] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">Shop Address</h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#475569]">{fullAddress}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">Phone &amp; WhatsApp</h2>
                    <p className="mt-1 text-sm text-[#475569] num-tabular">
                      <a href={telHref} className="font-semibold text-[#0B1F3A] hover:underline">
                        {formatDisplayPhone(settings.phone)}
                      </a>
                    </p>
                    <p className="text-xs text-[#475569] mt-0.5 num-tabular">
                      WhatsApp: {formatDisplayPhone(settings.whatsapp)}
                    </p>
                  </div>
                </div>

                {isPublicShopEmail(settings.email) && (
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-[#173A63] text-[#FACC15] flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#0B1F3A]">Email</h2>
                      <p className="mt-1 text-sm text-[#475569]">
                        <a
                          href={`mailto:${settings.email}`}
                          className="font-semibold text-[#0B1F3A] hover:underline"
                        >
                          {settings.email}
                        </a>
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#FACC15] text-[#0B1F3A] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1F3A]">Opening Hours</h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                      {settings.opening_hours}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row gap-3">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors flex-1"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Message on WhatsApp</span>
                </a>
                <a
                  href={telHref}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#173A63] transition-colors flex-1"
                >
                  <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Call now</span>
                </a>
              </div>
            </div>

            {/* Map Embed Column */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="flex-1 min-h-[360px] lg:min-h-[440px] rounded-xl border border-[#D2DCE8] overflow-hidden bg-white">
                {validMap ? (
                  <iframe
                    title={`${settings.shop_name} location map in ${settings.city}`}
                    src={settings.map_embed_url}
                    className="w-full h-full min-h-[360px] border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="w-full h-full min-h-[360px] flex flex-col items-center justify-center p-8 text-center">
                    <MapPin className="w-8 h-8 text-[#475569]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-[#0B1F3A]">
                      Map embed URL not configured
                    </p>
                    <p className="mt-1 text-xs text-[#475569] max-w-sm">
                      Add a valid https:// Google Maps embed link in the Owner Admin Settings page.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
