import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildTelHref, buildWhatsAppHref, formatDisplayPhone } from '../lib/validators';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/catalogue', label: 'Catalogue', end: false },
  { to: '/about', label: 'About', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const { settings } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const generalWaHref = buildWhatsAppHref(
    settings.whatsapp,
    `Hi, I want a bulk quote for truck auto parts from ${settings.shop_name}.`
  );
  const telHref = buildTelHref(settings.phone);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B1F3A]">
      {/* Strictly 3-zone top bar: Wordmark — 4 nav links — 1 primary action */}
      <header className="sticky top-0 z-40 bg-[#0B1F3A] border-b border-[#1A355C] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {settings.shop_name}
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-[#CBD5E1]"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150 ${
                    isActive
                      ? 'text-white border-[#FACC15]'
                      : 'border-transparent hover:text-white hover:border-[#EA580C]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center shrink-0">
            <a
              href={generalWaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Get Bulk Quote
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-white hover:bg-[#163156] transition-colors"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#1A355C] bg-[#0B1F3A] px-4 py-4 space-y-1"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-3 text-base font-medium rounded-md transition-colors ${
                    isActive
                      ? 'bg-[#17355E] text-[#FACC15]'
                      : 'text-[#DCE5F0] hover:bg-[#142D50] hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-3 mt-2 border-t border-[#1A355C]">
              <a
                href={generalWaHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center w-full py-3 px-4 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors"
              >
                Get Bulk Quote on WhatsApp
              </a>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#071527] text-[#E2E8F0] mt-auto border-t-4 border-[#EA580C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div>
              <p
                className="text-lg font-bold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {settings.shop_name}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#B6C4D4] max-w-sm">
                Bulk truck auto parts dealer in {settings.city}, {settings.state}. Supplying Tata
                and Mahindra OEM parts and commercial mechanical spares to workshops, fleet owners,
                and retail shops.
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-[#FACC15]">Pages</p>
              <ul className="mt-3 space-y-2 text-sm text-[#B6C4D4]">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/admin" className="hover:text-white transition-colors">
                    Admin Login
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-sm font-semibold text-[#FACC15]">Direct Contact</p>
              <address className="mt-3 not-italic space-y-2 text-sm text-[#B6C4D4]">
                <p>
                  {settings.address_line}, {settings.city}, {settings.state} {settings.postal_code}
                </p>
                <p className="num-tabular">
                  Phone:{' '}
                  <a href={telHref} className="text-white hover:text-[#FACC15] transition-colors">
                    {formatDisplayPhone(settings.phone)}
                  </a>
                </p>
                <p>
                  Email:{' '}
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-white hover:text-[#FACC15] transition-colors"
                  >
                    {settings.email}
                  </a>
                </p>
                <p>{settings.opening_hours}</p>
              </address>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#183050] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#94A3B8]">
            <p>
              © {new Date().getFullYear()} {settings.shop_name}, {settings.city}. All rights
              reserved.
            </p>
            <p>All brand names and logos belong to their respective owners.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
