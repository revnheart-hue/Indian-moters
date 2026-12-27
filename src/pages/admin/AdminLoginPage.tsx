import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Copy, Database, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { SeoHead } from '../../components/SeoHead';
import {
  saveCustomSupabaseConfig,
  testSupabaseConnection,
} from '../../lib/supabaseClient';
import { INDIAN_MOTORS_SQL_SCRIPT } from '../../lib/sqlSchema';
import type { TableCheckResult } from '../../types';

export function AdminLoginPage() {
  const { user, isAuthorized, authError, signIn } = useAuth();
  const { settings, dbConfig, reconfigureDatabase, refreshData } = useStore();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // First-time connection setup (only shown when no Supabase URL/anon key is configured yet)
  const [showInitialSetup, setShowInitialSetup] = useState(false);
  const [setupUrl, setSetupUrl] = useState(dbConfig.url);
  const [setupAnonKey, setSetupAnonKey] = useState(dbConfig.anonKey);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [testTables, setTestTables] = useState<TableCheckResult[]>([]);
  const [copiedSql, setCopiedSql] = useState(false);

  if (user && isAuthorized) {
    return <Navigate to="/admin" replace />;
  }

  const isConfigured = dbConfig.source !== 'none';

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      const result = await signIn(identifier, password);
      if (result.ok) {
        navigate('/admin');
      } else {
        setLocalError(result.error || 'Could not sign in.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestSetup = async () => {
    setTesting(true);
    setTestMessage(null);
    try {
      const res = await testSupabaseConnection(setupUrl, setupAnonKey);
      setTestMessage(res.message);
      setTestTables(res.tables);
    } finally {
      setTesting(false);
    }
  };

  const handleSaveInitialSetup = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    try {
      saveCustomSupabaseConfig(setupUrl, setupAnonKey);
      reconfigureDatabase();
      await refreshData();
      setShowInitialSetup(false);
      setTestMessage('Database connected. You can now sign in with your Owner account.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Invalid Supabase configuration.');
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(INDIAN_MOTORS_SQL_SCRIPT);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const combinedError = localError || authError;

  return (
    <>
      <SeoHead
        title={`Admin Login – ${settings.shop_name}`}
        description="Sign in to manage Indian Motors products, stock, and settings."
        noIndex
      />

      <div className="min-h-screen bg-[#0B1F3A] flex flex-col justify-center px-4 py-12">
        <div className="w-full max-w-md mx-auto">
          <div className="text-center mb-8">
            <Link
              to="/"
              className="text-2xl font-bold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {settings.shop_name}
            </Link>
            <p className="mt-1.5 text-sm text-[#FACC15]">Owner &amp; Staff Admin Sign In</p>
          </div>

          <div className="bg-white border border-[#1E3A5F] rounded-xl p-6 sm:p-8 shadow-xl">
            {!isConfigured && (
              <div className="mb-6 p-4 bg-[#F0F5F8] border border-[#C7D8E5] rounded-md text-xs text-[#222C36] space-y-2">
                <p className="font-semibold flex items-center gap-1.5 text-[#161D24]">
                  <Database className="w-4 h-4 text-[#325D7D]" aria-hidden="true" />
                  <span>Supabase connection not configured yet</span>
                </p>
                <p className="leading-relaxed text-[#4E5D6C]">
                  Paste your Supabase project URL and public anon key (either in environment
                  variables or below) after running the SQL setup script.
                </p>
                <button
                  type="button"
                  onClick={() => setShowInitialSetup((p) => !p)}
                  className="font-semibold text-[#325D7D] hover:underline"
                >
                  {showInitialSetup ? 'Hide database setup' : 'Configure Supabase connection'}
                </button>
              </div>
            )}

            {showInitialSetup ? (
              <form onSubmit={(e) => void handleSaveInitialSetup(e)} className="space-y-4">
                <div>
                  <label htmlFor="init-sb-url" className="block text-xs font-medium text-[#161D24] mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    id="init-sb-url"
                    type="url"
                    required
                    value={setupUrl}
                    onChange={(e) => setSetupUrl(e.target.value)}
                    placeholder="https://your-project.supabase.co"
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md bg-white text-[#161D24]"
                  />
                </div>
                <div>
                  <label htmlFor="init-sb-anon" className="block text-xs font-medium text-[#161D24] mb-1">
                    Public Anon Key (never service_role)
                  </label>
                  <textarea
                    id="init-sb-anon"
                    required
                    rows={3}
                    value={setupAnonKey}
                    onChange={(e) => setSetupAnonKey(e.target.value)}
                    placeholder="eyJ... or sb_publishable_..."
                    className="w-full p-2.5 text-xs font-mono border border-[#CBD5E0] rounded-md bg-white text-[#161D24]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleTestSetup()}
                    disabled={testing}
                    className="px-3.5 py-2 text-xs font-medium border border-[#CBD5E0] rounded-md text-[#161D24] hover:bg-[#F5F7F9] disabled:opacity-60"
                  >
                    {testing ? 'Testing...' : 'Test connection'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#325D7D] rounded-md hover:bg-[#264963]"
                  >
                    Save &amp; connect
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopySql()}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#4E5D6C] hover:text-[#161D24]"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copiedSql ? 'SQL copied' : 'Copy SQL'}</span>
                  </button>
                </div>

                {testMessage && (
                  <p className="text-xs text-[#222C36] bg-[#F5F7F9] border border-[#DDE3E9] rounded p-2.5">
                    {testMessage}
                  </p>
                )}

                {testTables.length > 0 && (
                  <ul className="grid grid-cols-2 gap-1.5 text-xs">
                    {testTables.map((t) => (
                      <li key={t.table} className="flex items-center gap-1.5">
                        {t.exists ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1E5C45]" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 text-[#8C2D2D]" aria-hidden="true" />
                        )}
                        <span className="font-mono">{t.table}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {isConfigured && (
                  <button
                    type="button"
                    onClick={() => setShowInitialSetup(false)}
                    className="text-xs text-[#325D7D] hover:underline"
                  >
                    Back to sign in
                  </button>
                )}
              </form>
            ) : (
              <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
                <div>
                  <label htmlFor="admin-identifier" className="block text-sm font-medium text-[#161D24] mb-1.5">
                    Email or username
                  </label>
                  <input
                    id="admin-identifier"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-[#CBD5E0] rounded-md bg-white text-[#161D24]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className="block text-sm font-medium text-[#161D24] mb-1.5">
                    Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-[#CBD5E0] rounded-md bg-white text-[#161D24]"
                  />
                </div>

                {combinedError && (
                  <div
                    role="alert"
                    className="p-3 text-xs text-[#8C2D2D] bg-[#FDF2F2] border border-[#F2CCCC] rounded-md flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{combinedError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !isConfigured}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] disabled:opacity-60 transition-colors"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
                </button>

                {isConfigured && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setSetupUrl(dbConfig.url);
                        setSetupAnonKey(dbConfig.anonKey);
                        setShowInitialSetup(true);
                      }}
                      className="text-xs text-[#475569] hover:text-[#0B1F3A] hover:underline"
                    >
                      Check database connection / Copy SQL
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-[#CBD5E1]">
            <Link to="/" className="hover:text-[#FACC15] hover:underline">
              Back to public website
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
