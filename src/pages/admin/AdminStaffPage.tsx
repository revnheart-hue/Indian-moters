import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Trash2, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import {
  createEphemeralSupabaseClient,
  getSupabaseClient,
} from '../../lib/supabaseClient';
import type { UserRoleRow } from '../../types';

export function AdminStaffPage() {
  const [roles, setRoles] = useState<UserRoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Create staff form
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [creating, setCreating] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<UserRoleRow | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const loadRoles = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await client
      .from('user_roles')
      .select('user_id, email, full_name, role, is_active, created_at')
      .order('created_at', { ascending: true });

    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      setRoles((data as UserRoleRow[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (staffPassword.length < 8) {
      setFeedback({ type: 'error', text: 'Staff password must be at least 8 characters.' });
      return;
    }

    const ownerClient = getSupabaseClient();
    const ephemeralClient = createEphemeralSupabaseClient();
    if (!ownerClient || !ephemeralClient) return;

    setCreating(true);
    try {
      // Use a non-persisting client so the Owner's active session stays intact
      const { data: signUpData, error: signUpErr } = await ephemeralClient.auth.signUp({
        email: staffEmail.trim(),
        password: staffPassword,
        options: {
          data: { full_name: staffName.trim() },
        },
      });

      if (signUpErr) throw new Error(signUpErr.message);
      const newUserId = signUpData.user?.id;
      if (!newUserId) {
        throw new Error(
          'Supabase did not return a user ID. Ensure email confirmation is disabled or confirm the user in Supabase Auth.'
        );
      }

      const { error: roleErr } = await ownerClient.from('user_roles').insert({
        user_id: newUserId,
        email: staffEmail.trim().toLowerCase(),
        full_name: staffName.trim() || 'Counter Staff',
        role: 'staff',
        is_active: true,
      });

      if (roleErr) throw new Error(roleErr.message);

      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      await loadRoles();
      setFeedback({
        type: 'ok',
        text: 'Staff login created. They can sign in immediately with the password you set.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not create staff login.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (row: UserRoleRow) => {
    const client = getSupabaseClient();
    if (!client) return;
    setFeedback(null);

    const { error } = await client
      .from('user_roles')
      .update({ is_active: !row.is_active })
      .eq('user_id', row.user_id);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    await loadRoles();
    setFeedback({
      type: 'ok',
      text: row.is_active
        ? `Access disabled immediately for ${row.email}.`
        : `Access restored for ${row.email}.`,
    });
  };

  const handleRemoveStaff = async (row: UserRoleRow) => {
    const client = getSupabaseClient();
    if (!client) return;
    setFeedback(null);

    const { error } = await client
      .from('user_roles')
      .delete()
      .eq('user_id', row.user_id)
      .eq('role', 'staff');

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    await loadRoles();
    setFeedback({
      type: 'ok',
      text: `Removed staff access for ${row.email}. This takes effect immediately.`,
    });
  };

  const handleResetStaffPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPassword.length < 8) {
      setFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }

    const client = getSupabaseClient();
    if (!client) return;
    setResetting(true);
    setFeedback(null);

    try {
      const { error } = await client.rpc('owner_reset_staff_password', {
        target_user_id: resetTarget.user_id,
        new_password: resetPassword,
      });
      if (error) throw new Error(error.message);

      setResetTarget(null);
      setResetPassword('');
      setFeedback({
        type: 'ok',
        text: `Password updated for ${resetTarget.email}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Password reset failed.',
      });
    } finally {
      setResetting(false);
    }
  };

  const staffRows = roles.filter((r) => r.role === 'staff');

  return (
    <AdminLayout title="Staff Access" ownerOnly>
      <div className="space-y-6">
        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-md border text-sm flex items-center justify-between gap-3 ${
              feedback.type === 'ok'
                ? 'bg-[#F0F7F4] border-[#BCDAC9] text-[#1E5C45]'
                : 'bg-[#FDF2F2] border-[#F2CCCC] text-[#8C2D2D]'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Create Staff Login */}
          <form
            onSubmit={(e) => void handleCreateStaff(e)}
            className="lg:col-span-5 bg-white border border-[#DDE3E9] rounded-lg p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-[#161D24]">Create Staff Login</h2>
            <p className="text-xs leading-relaxed text-[#4E5D6C]">
              Staff can only add/edit products and change stock status. They cannot delete
              anything, open settings, view database connection, or change any password.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">Staff full name</label>
              <input
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. Counter Billing Staff"
                className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Staff email *</label>
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="staff@indianmotors.example"
                className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Password set by owner (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#325D7D] rounded-md hover:bg-[#264963] disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>{creating ? 'Creating...' : 'Create staff login'}</span>
            </button>
            <p className="text-[11px] text-[#4E5D6C] leading-relaxed">
              Tip: In Supabase Dashboard &rarr; Authentication &rarr; Providers &rarr; Email, disable
              &ldquo;Confirm email&rdquo; so newly created staff logins work right away.
            </p>
          </form>

          {/* Existing Staff List */}
          <div className="lg:col-span-7 bg-white border border-[#DDE3E9] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DDE3E9] bg-[#FAFBFD]">
              <h2 className="text-sm font-semibold text-[#161D24]">
                Staff Accounts ({staffRows.length})
              </h2>
            </div>

            {loading ? (
              <div className="p-8 text-sm text-[#4E5D6C]">Loading staff list...</div>
            ) : staffRows.length === 0 ? (
              <div className="p-8 text-sm text-[#4E5D6C]">
                No staff accounts yet. Create one using the form on the left.
              </div>
            ) : (
              <ul className="divide-y divide-[#EEF2F5]">
                {staffRows.map((row) => (
                  <li
                    key={row.user_id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#161D24] truncate">
                        {row.full_name || 'Counter Staff'}
                      </p>
                      <p className="text-xs text-[#4E5D6C] truncate">{row.email}</p>
                      <p
                        className={`mt-1 text-xs font-medium ${
                          row.is_active ? 'text-[#1E5C45]' : 'text-[#8C2D2D]'
                        }`}
                      >
                        {row.is_active ? 'Active access' : 'Disabled (blocked immediately by RLS)'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(row);
                          setResetPassword('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
                      >
                        <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reset password</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleActive(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
                      >
                        {row.is_active ? (
                          <>
                            <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Disable</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Enable</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleRemoveStaff(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#8C2D2D] border border-[#E8C5C5] rounded-md hover:bg-[#FDF2F2]"
                        aria-label={`Remove ${row.email}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Reset Staff Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleResetStaffPassword(e)}
            className="w-full max-w-md bg-white border border-[#DDE3E9] rounded-lg p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-[#161D24]">Reset Staff Password</h2>
            <p className="text-xs text-[#4E5D6C]">
              Set a new password for <strong className="text-[#161D24]">{resetTarget.email}</strong>.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">New password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 text-sm border border-[#CBD5E0] rounded-md hover:bg-[#F5F7F9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="px-4 py-2 text-sm font-medium text-white bg-[#325D7D] rounded-md hover:bg-[#264963] disabled:opacity-60"
              >
                {resetting ? 'Updating...' : 'Save password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
