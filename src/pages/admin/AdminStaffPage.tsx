import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Trash2, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { getSupabaseClient } from '../../lib/supabaseClient';
import {
  isValidUsername,
  normalizeUsername,
  sanitizeStaffError,
} from '../../lib/validators';
import type { UserRoleRow } from '../../types';

const EDGE_FUNCTION_NAME = 'manage-staff';

async function extractFunctionError(error: unknown, fallback: string): Promise<string> {
  if (error && typeof error === 'object') {
    const errObj = error as { message?: string; context?: Response };
    if (errObj.context && typeof errObj.context.clone === 'function') {
      try {
        const body = (await errObj.context.clone().json()) as { error?: string; message?: string };
        if (body?.error) return sanitizeStaffError(body.error);
        if (body?.message) return sanitizeStaffError(body.message);
      } catch {
        // Not JSON; fall back to message check
      }
    }
    const rawMsg = errObj.message || '';
    const lower = rawMsg.toLowerCase();
    if (
      lower.includes('failed to send a request to the edge function') ||
      lower.includes('edge function returned a non-2xx') ||
      lower.includes('not found')
    ) {
      return lower.includes('failed to send')
        ? 'Could not reach the manage-staff Edge Function. Deploy it in Supabase Dashboard → Edge Functions and try again.'
        : sanitizeStaffError(rawMsg) || fallback;
    }
    if (rawMsg) return sanitizeStaffError(rawMsg);
  }
  return fallback;
}

export function AdminStaffPage() {
  const [roles, setRoles] = useState<UserRoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [migrationNeeded, setMigrationNeeded] = useState(false);

  // Create staff form (full name, unique username, password — no email)
  const [staffName, setStaffName] = useState('');
  const [staffUsername, setStaffUsername] = useState('');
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
    let { data, error } = await client
      .from('user_roles')
      .select('user_id, full_name, username, role, is_active, created_at')
      .order('created_at', { ascending: true });

    if (
      error &&
      (error.code === '42703' || (error.message || '').toLowerCase().includes('username'))
    ) {
      setMigrationNeeded(true);
      const fallback = await client
        .from('user_roles')
        .select('user_id, full_name, role, is_active, created_at')
        .order('created_at', { ascending: true });
      if (fallback.error) {
        error = fallback.error;
        data = null;
      } else {
        error = null;
        data = (fallback.data || []).map((r) => ({
          ...r,
          username: null,
        })) as unknown as typeof data;
      }
    } else {
      setMigrationNeeded(false);
    }

    if (error) {
      setFeedback({ type: 'error', text: sanitizeStaffError(error.message) });
    } else {
      setRoles((data as UserRoleRow[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const staffRows = roles.filter((r) => r.role === 'staff');

  const handleUsernameChange = (value: string) => {
    // Strip spaces immediately and lowercase
    setStaffUsername(value.toLowerCase().replace(/\s+/g, ''));
  };

  const invokeManageStaff = async (body: Record<string, unknown>) => {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase connection is not configured.');

    const { data, error } = await client.functions.invoke(EDGE_FUNCTION_NAME, {
      body,
    });

    if (error) {
      throw new Error(await extractFunctionError(error, 'Staff action failed.'));
    }

    const parsed = data as { error?: string } | null;
    if (parsed?.error) {
      throw new Error(sanitizeStaffError(parsed.error));
    }

    return data;
  };

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanName = staffName.trim();
    const cleanUsername = normalizeUsername(staffUsername);

    if (!cleanName) {
      setFeedback({ type: 'error', text: 'Full name is required.' });
      return;
    }
    if (!isValidUsername(cleanUsername)) {
      setFeedback({
        type: 'error',
        text: 'Username must be 3–32 characters using lowercase letters, numbers, dots, underscores, or hyphens, with no spaces.',
      });
      return;
    }
    if (staffRows.some((r) => (r.username || '').toLowerCase() === cleanUsername)) {
      setFeedback({ type: 'error', text: 'That username is already taken.' });
      return;
    }
    if (staffPassword.length < 8) {
      setFeedback({ type: 'error', text: 'Staff password must be at least 8 characters.' });
      return;
    }

    setCreating(true);
    try {
      await invokeManageStaff({
        action: 'create',
        full_name: cleanName,
        username: cleanUsername,
        password: staffPassword,
      });

      setStaffName('');
      setStaffUsername('');
      setStaffPassword('');
      await loadRoles();
      setFeedback({
        type: 'ok',
        text: `Staff account created for ${cleanName} (@${cleanUsername}). They can sign in immediately with their username and password.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: sanitizeStaffError(
          err instanceof Error ? err.message : 'Could not create staff login.'
        ),
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (row: UserRoleRow) => {
    setFeedback(null);
    const label = row.full_name?.trim() || row.username || 'staff member';
    try {
      await invokeManageStaff({
        action: 'toggle_active',
        user_id: row.user_id,
        is_active: !row.is_active,
      });
      await loadRoles();
      setFeedback({
        type: 'ok',
        text: row.is_active
          ? `Access disabled immediately for ${label}.`
          : `Access restored for ${label}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: sanitizeStaffError(err instanceof Error ? err.message : 'Could not update status.'),
      });
    }
  };

  const handleRemoveStaff = async (row: UserRoleRow) => {
    setFeedback(null);
    const label = row.full_name?.trim() || row.username || 'staff member';
    try {
      await invokeManageStaff({
        action: 'remove',
        user_id: row.user_id,
      });
      await loadRoles();
      setFeedback({
        type: 'ok',
        text: `Removed staff account for ${label}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: sanitizeStaffError(err instanceof Error ? err.message : 'Could not remove staff.'),
      });
    }
  };

  const handleResetStaffPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPassword.length < 8) {
      setFeedback({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }

    setResetting(true);
    setFeedback(null);
    const label = resetTarget.full_name?.trim() || resetTarget.username || 'staff member';

    try {
      await invokeManageStaff({
        action: 'reset_password',
        user_id: resetTarget.user_id,
        new_password: resetPassword,
      });

      setResetTarget(null);
      setResetPassword('');
      setFeedback({
        type: 'ok',
        text: `Password updated for ${label}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: sanitizeStaffError(err instanceof Error ? err.message : 'Password reset failed.'),
      });
    } finally {
      setResetting(false);
    }
  };

  return (
    <AdminLayout title="Staff Access" ownerOnly>
      <div className="space-y-6">
        {migrationNeeded && (
          <div
            role="alert"
            className="p-3.5 rounded-md border border-[#E5C99A] bg-[#FEF8EC] text-[#7A4B0E] text-sm"
          >
            Run the Staff Username migration SQL in your Supabase SQL Editor first so usernames are
            stored and checked for duplicates.
          </div>
        )}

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
              Staff can only add or edit products and update stock status. They sign in using their
              username and password, and you remain signed in while creating accounts.
            </p>
            <div>
              <label htmlFor="staff-full-name" className="block text-xs font-medium mb-1">
                Full name *
              </label>
              <input
                id="staff-full-name"
                required
                maxLength={100}
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="w-full h-10 px-3 text-sm border border-[#CBD5E0] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="staff-username" className="block text-xs font-medium mb-1">
                Username *
              </label>
              <input
                id="staff-username"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                minLength={3}
                maxLength={32}
                value={staffUsername}
                onChange={(e) => handleUsernameChange(e.target.value)}
                placeholder="e.g. ramesh.counter"
                className="w-full h-10 px-3 text-sm font-mono border border-[#CBD5E0] rounded-md"
              />
              <p className="mt-1 text-[11px] text-[#4E5D6C]">
                Lowercase only, no spaces (letters, numbers, dots, underscores, or hyphens).
              </p>
            </div>
            <div>
              <label htmlFor="staff-password" className="block text-xs font-medium mb-1">
                Password set by owner (min 8 chars) *
              </label>
              <input
                id="staff-password"
                type="password"
                autoComplete="new-password"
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
                {staffRows.map((row) => {
                  const displayName = row.full_name?.trim() || 'Counter Staff';
                  const usernameLabel = row.username ? `@${row.username}` : 'Username not set';
                  return (
                    <li
                      key={row.user_id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#161D24] truncate">
                          {displayName}
                        </p>
                        <p className="text-xs font-mono text-[#4E5D6C] truncate">{usernameLabel}</p>
                        <p
                          className={`mt-1 text-xs font-medium ${
                            row.is_active ? 'text-[#1E5C45]' : 'text-[#8C2D2D]'
                          }`}
                        >
                          {row.is_active ? 'Active access' : 'Disabled (blocked immediately)'}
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
                          aria-label={`Remove ${displayName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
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
              Set a new password for{' '}
              <strong className="text-[#161D24]">
                {resetTarget.full_name?.trim() || 'Counter Staff'}
              </strong>
              {resetTarget.username ? ` (@${resetTarget.username})` : ''}.
            </p>
            <div>
              <label htmlFor="reset-staff-pw" className="block text-xs font-medium mb-1">
                New password (min 8 chars)
              </label>
              <input
                id="reset-staff-pw"
                type="password"
                autoComplete="new-password"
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
