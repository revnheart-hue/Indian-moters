import { useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  Database,
  ExternalLink,
  LogOut,
  Menu,
  Package,
  Settings,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { SeoHead } from './SeoHead';

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  ownerOnly?: boolean;
}

export function AdminLayout({ children, title, ownerOnly = false }: AdminLayoutProps) {
  const { user, roleRecord, roleLoading, isOwner, isAuthorized, signOut } = useAuth();
  const { settings } = useStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F9] text-sm text-[#4E5D6C]">
        Verifying access...
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return <Navigate to="/admin/login" replace />;
  }

  // Strictly block Staff from Owner-only pages
  if (ownerOnly && !isOwner) {
    return <Navigate to="/admin" replace />;
  }

  const navItems = [
    { to: '/admin', label: 'Products & Stock', icon: Package, end: true, show: true },
    { to: '/admin/brands-categories', label: 'Categories & Brands', icon: Tags, end: false, show: isOwner },
    { to: '/admin/settings', label: 'Shop Settings', icon: Settings, end: false, show: isOwner },
    { to: '/admin/staff', label: 'Staff Access', icon: Users, end: false, show: isOwner },
    { to: '/admin/database', label: 'Database Connection', icon: Database, end: false, show: isOwner },
  ].filter((item) => item.show);

  const displayIdentity = isOwner
    ? 'Owner'
    : roleRecord?.full_name?.trim() || roleRecord?.username || 'Staff';

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  return (
    <>
      <SeoHead
        title={`${title} – ${settings.shop_name} Admin`}
        description="Admin management area for Indian Motors."
        noIndex
      />

      <div className="min-h-screen bg-[#EEF3F9] flex flex-col lg:flex-row text-[#0B1F3A]">
        {/* Mobile Admin Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#0B1F3A] text-white flex items-center justify-between border-b-2 border-[#EA580C]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              className="w-10 h-10 inline-flex items-center justify-center rounded-md hover:bg-[#17355E]"
              aria-label="Toggle admin navigation"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <span className="text-sm font-semibold truncate">{settings.shop_name} Admin</span>
          </div>
          <span className="text-xs text-[#FACC15] whitespace-nowrap shrink-0 truncate max-w-[140px]">
            {displayIdentity}
          </span>
        </header>

        {/* Sidebar Navigation */}
        <aside
          className={`${
            sidebarOpen ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-64 lg:min-h-screen bg-[#0B1F3A] text-[#DCE4EC] shrink-0`}
        >
          <div className="hidden lg:block px-6 py-5 border-b border-[#1A355C]">
            <p
              className="text-base font-bold text-white tracking-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {settings.shop_name}
            </p>
            <p className="mt-1 text-xs text-[#FACC15] truncate">
              {displayIdentity}
            </p>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Admin navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                      isActive
                        ? 'bg-[#EA580C] text-white'
                        : 'text-[#CBD5E1] hover:bg-[#17355E] hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#26323E] space-y-2">
            <p className="px-2 text-xs text-[#9AA8B6] truncate" title={displayIdentity}>
              {displayIdentity}
            </p>
            <Link
              to="/"
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#C2CDD8] rounded-md hover:bg-[#242F3A] hover:text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View public website</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#F0B4B4] rounded-md hover:bg-[#2C2426] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            <div className="mb-6 pb-4 border-b border-[#DDE3E9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#161D24]">{title}</h1>
              <p className="text-xs text-[#4E5D6C]">
                Role:{' '}
                <span className="font-semibold text-[#161D24]">
                  {isOwner ? 'Owner (Full access)' : 'Staff (Add & edit products only)'}
                </span>
              </p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </>
  );
}
