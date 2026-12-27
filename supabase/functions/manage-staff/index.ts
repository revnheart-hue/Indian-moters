// Supabase Edge Function: manage-staff
// Deploy in Supabase Dashboard -> Edge Functions -> New Function -> Name: manage-staff
// Keep "Verify JWT with legacy secret" / "Verify JWT" enabled (default).
// SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY are provided
// automatically by Supabase inside Edge Functions — never place them in frontend code.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const USERNAME_REGEX = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function buildCorsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get('Origin') || '';
  const allowlistRaw = Deno.env.get('ALLOWED_ORIGINS') || '';
  const allowlist = allowlistRaw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  let allowedOrigin = origin;
  if (allowlist.length > 0 && origin && !allowlist.includes(origin)) {
    allowedOrigin = allowlist[0];
  }

  return {
    ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin, Vary: 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

function jsonResponse(
  req: Request,
  status: number,
  body: Record<string, unknown>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      'Content-Type': 'application/json',
    },
  });
}

function sanitizeMessage(msg: string): string {
  return msg.replace(/[a-z0-9._-]+@staff\.invalid/gi, 'that username');
}

function normalizeUsername(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse(req, 405, { error: 'Method not allowed.' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse(req, 500, { error: 'Server configuration is incomplete.' });
  }

  // 1. Require and verify the caller's Bearer JWT
  const authHeader = req.headers.get('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return jsonResponse(req, 401, { error: 'Missing authorization token.' });
  }
  const token = match[1].trim();

  const callerClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const {
    data: { user: callerUser },
    error: callerErr,
  } = await callerClient.auth.getUser(token);

  if (callerErr || !callerUser) {
    return jsonResponse(req, 401, { error: 'Invalid or expired session.' });
  }

  // 2. Verify caller is an active Owner using service-role client (bypasses RLS)
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: callerRole, error: roleLookupErr } = await adminClient
    .from('user_roles')
    .select('role, is_active')
    .eq('user_id', callerUser.id)
    .maybeSingle();

  if (roleLookupErr || !callerRole || callerRole.role !== 'owner' || !callerRole.is_active) {
    return jsonResponse(req, 403, { error: 'Only the active owner can manage staff accounts.' });
  }

  // 3. Parse JSON request body
  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse(req, 400, { error: 'Invalid JSON request body.' });
  }

  const action = typeof payload.action === 'string' ? payload.action : '';

  try {
    // -----------------------------------------------------------------------
    // ACTION: create
    // -----------------------------------------------------------------------
    if (action === 'create') {
      const fullName = typeof payload.full_name === 'string' ? payload.full_name.trim() : '';
      const username = normalizeUsername(payload.username);
      const password = typeof payload.password === 'string' ? payload.password : '';

      if (!fullName) {
        return jsonResponse(req, 400, { error: 'Full name is required.' });
      }
      if (fullName.length > 100) {
        return jsonResponse(req, 400, { error: 'Full name must be 100 characters or fewer.' });
      }
      if (!USERNAME_REGEX.test(username)) {
        return jsonResponse(req, 400, {
          error:
            'Username must be 3–32 characters using lowercase letters, numbers, dots, underscores, or hyphens, with no spaces.',
        });
      }
      if (password.length < 8) {
        return jsonResponse(req, 400, { error: 'Password must be at least 8 characters.' });
      }

      // Check duplicate username in user_roles first
      const { data: existingRole, error: existingErr } = await adminClient
        .from('user_roles')
        .select('user_id')
        .ilike('username', username)
        .maybeSingle();

      if (existingErr) {
        return jsonResponse(req, 500, { error: sanitizeMessage(existingErr.message) });
      }
      if (existingRole) {
        return jsonResponse(req, 409, { error: 'That username is already taken.' });
      }

      const internalEmail = `${username}@staff.invalid`;

      // Create auth user already confirmed (keeps owner signed in on client)
      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: internalEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          username,
          account_type: 'staff',
        },
      });

      if (createErr || !created.user) {
        const msg = (createErr?.message || '').toLowerCase();
        if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
          return jsonResponse(req, 409, { error: 'That username is already taken.' });
        }
        return jsonResponse(req, 400, {
          error: sanitizeMessage(createErr?.message || 'Could not create staff account.'),
        });
      }

      const newUserId = created.user.id;

      const { data: insertedRole, error: insertErr } = await adminClient
        .from('user_roles')
        .insert({
          user_id: newUserId,
          email: internalEmail,
          full_name: fullName,
          username,
          role: 'staff',
          is_active: true,
        })
        .select('user_id, full_name, username, role, is_active, created_at')
        .single();

      if (insertErr) {
        // Roll back Auth user so no orphan account remains
        await adminClient.auth.admin.deleteUser(newUserId);
        const msg = (insertErr.message || '').toLowerCase();
        if (msg.includes('duplicate') || msg.includes('unique')) {
          return jsonResponse(req, 409, { error: 'That username is already taken.' });
        }
        return jsonResponse(req, 400, { error: sanitizeMessage(insertErr.message) });
      }

      return jsonResponse(req, 201, { staff: insertedRole });
    }

    // -----------------------------------------------------------------------
    // ACTION: reset_password
    // -----------------------------------------------------------------------
    if (action === 'reset_password') {
      const targetUserId = typeof payload.user_id === 'string' ? payload.user_id.trim() : '';
      const newPassword = typeof payload.new_password === 'string' ? payload.new_password : '';

      if (!UUID_REGEX.test(targetUserId)) {
        return jsonResponse(req, 400, { error: 'Invalid staff account ID.' });
      }
      if (newPassword.length < 8) {
        return jsonResponse(req, 400, { error: 'New password must be at least 8 characters.' });
      }

      const { data: targetRole } = await adminClient
        .from('user_roles')
        .select('user_id, role, full_name')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (!targetRole || targetRole.role !== 'staff') {
        return jsonResponse(req, 404, { error: 'Staff account not found.' });
      }

      const { error: updateErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
        password: newPassword,
      });

      if (updateErr) {
        return jsonResponse(req, 400, { error: sanitizeMessage(updateErr.message) });
      }

      return jsonResponse(req, 200, { ok: true });
    }

    // -----------------------------------------------------------------------
    // ACTION: toggle_active
    // -----------------------------------------------------------------------
    if (action === 'toggle_active') {
      const targetUserId = typeof payload.user_id === 'string' ? payload.user_id.trim() : '';
      const isActive = payload.is_active;

      if (!UUID_REGEX.test(targetUserId)) {
        return jsonResponse(req, 400, { error: 'Invalid staff account ID.' });
      }
      if (typeof isActive !== 'boolean') {
        return jsonResponse(req, 400, { error: 'is_active must be a boolean.' });
      }

      const { data: targetRole } = await adminClient
        .from('user_roles')
        .select('user_id, role')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (!targetRole || targetRole.role !== 'staff') {
        return jsonResponse(req, 404, { error: 'Staff account not found.' });
      }

      const { error: toggleErr } = await adminClient
        .from('user_roles')
        .update({ is_active: isActive })
        .eq('user_id', targetUserId)
        .eq('role', 'staff');

      if (toggleErr) {
        return jsonResponse(req, 400, { error: sanitizeMessage(toggleErr.message) });
      }

      return jsonResponse(req, 200, { ok: true, is_active: isActive });
    }

    // -----------------------------------------------------------------------
    // ACTION: remove
    // -----------------------------------------------------------------------
    if (action === 'remove') {
      const targetUserId = typeof payload.user_id === 'string' ? payload.user_id.trim() : '';

      if (!UUID_REGEX.test(targetUserId)) {
        return jsonResponse(req, 400, { error: 'Invalid staff account ID.' });
      }
      if (targetUserId === callerUser.id) {
        return jsonResponse(req, 400, { error: 'You cannot remove your own owner account.' });
      }

      const { data: targetRole } = await adminClient
        .from('user_roles')
        .select('user_id, role')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (!targetRole || targetRole.role !== 'staff') {
        return jsonResponse(req, 404, { error: 'Staff account not found.' });
      }

      const { error: deleteRoleErr } = await adminClient
        .from('user_roles')
        .delete()
        .eq('user_id', targetUserId)
        .eq('role', 'staff');

      if (deleteRoleErr) {
        return jsonResponse(req, 400, { error: sanitizeMessage(deleteRoleErr.message) });
      }

      const { error: deleteAuthErr } = await adminClient.auth.admin.deleteUser(targetUserId);
      if (deleteAuthErr) {
        // Ignore "not found" if auth user was already removed manually
        const msg = (deleteAuthErr.message || '').toLowerCase();
        if (!msg.includes('not found')) {
          return jsonResponse(req, 400, { error: sanitizeMessage(deleteAuthErr.message) });
        }
      }

      return jsonResponse(req, 200, { ok: true });
    }

    return jsonResponse(req, 400, { error: 'Unsupported action.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return jsonResponse(req, 500, { error: sanitizeMessage(message) });
  }
});
