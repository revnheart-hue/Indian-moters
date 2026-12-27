import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { isPublicShopEmail, sanitizePhoneDigits } from '../lib/validators';

interface SeoHeadProps {
  title: string;
  description: string;
  noIndex?: boolean;
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SeoHead({ title, description, noIndex = false }: SeoHeadProps) {
  const { pathname } = useLocation();
  const { settings } = useStore();

  useEffect(() => {
    document.title = title;
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:site_name', settings.shop_name);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    const canonicalUrl = `${window.location.origin}${pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    setMetaTag('property', 'og:url', canonicalUrl);

    // LocalBusiness JSON-LD structured data for Raipur search visibility
    const phoneDigits = sanitizePhoneDigits(settings.phone);
    const formattedPhone =
      phoneDigits.length === 10 ? `+91-${phoneDigits}` : `+${phoneDigits}`;

    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'AutoPartsStore',
      name: settings.shop_name,
      description:
        'Bulk truck auto parts dealer in Raipur, Chhattisgarh supplying Tata and Mahindra OEM parts and commercial vehicle mechanical components.',
      url: window.location.origin,
      telephone: formattedPhone,
      ...(isPublicShopEmail(settings.email) ? { email: settings.email } : {}),
      founder: {
        '@type': 'Person',
        name: settings.owner_name,
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.address_line,
        addressLocality: settings.city,
        addressRegion: settings.state,
        postalCode: settings.postal_code,
        addressCountry: 'IN',
      },
      openingHours: settings.opening_hours,
      areaServed: {
        '@type': 'City',
        name: settings.city,
      },
    };

    const scriptId = 'indian-motors-local-business-ld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(structuredData);
  }, [title, description, noIndex, pathname, settings]);

  return null;
}
