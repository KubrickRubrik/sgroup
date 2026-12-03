const BASE = 'https://nezbfbnhiyeqoprzhxcz.supabase.co/rest/v1';

export interface AdminProfile {
  id: number;
  id_profile: number;
  nickname: string;
  /** beta_feedback_admin.family. Project edit needs owner. */
  family: string;
  /** beta_feedback_admin.level. Project edit needs 1. */
  level: number;
  active: boolean;
  /** Discord user id. Empty when the profile has no linked account. */
  id_discord_profile: string;
}

/** Pencil and update_beta_project: owner with level 1, linked to the project on the server. */
export function isProjectOwner(admin: Pick<AdminProfile, 'family' | 'level'>): boolean {
  return admin.family.trim().toLowerCase() === 'owner' && admin.level === 1;
}

/** Composer switches and insert_beta_fix: owner-1 or admin-1. */
export function isReleaseWriter(admin: Pick<AdminProfile, 'family' | 'level'>): boolean {
  const family = admin.family.trim().toLowerCase();
  return admin.level === 1 && (family === 'owner' || family === 'admin');
}

export interface LinkRow {
  id: number;
  id_project: number;
  id_profile: number;
}

export interface ProjectRow {
  id: number;
  id_project: number;
  title: string;
  id_channel: string;
  id_channel_fix: string;
  token: string;
}

export interface BetaFixInsert {
  text: string;
  id_profile: number;
  id_project: number;
  reply_to_id_message: string[];
  reportIds: string[];
  dialog: string | null;
  enabled: boolean;
  release: boolean;
  thanks: boolean;
}

export interface AdminListItem {
  id: number;
  id_profile: number;
  nickname: string;
}

export type SessionResult =
  | { ok: true; admin: AdminProfile; links: LinkRow[]; projects: ProjectRow[] }
  | { ok: false; reason: 'rejected' | 'unavailable' };

export type AdminListResult =
  | { ok: true; admins: AdminListItem[] }
  | { ok: false; reason: 'rejected' | 'unavailable' };

type RequestResult =
  | { ok: true; body: unknown }
  | { ok: false; status: number; detail: string };

export async function loadSession(apiKey: string, adminHash: string): Promise<SessionResult> {
  if (!apiKey || /[\r\n]/.test(apiKey) || !/^[a-f0-9]{64}$/.test(adminHash)) {
    return { ok: false, reason: 'rejected' };
  }
  const adminResult = await write(apiKey, '/rpc/load_beta_session', { p_key: adminHash });
  if (!adminResult.ok) {
    return { ok: false, reason: failureReason(adminResult.status) };
  }
  const body = asRecord(adminResult.body);
  const admin = body ? asAdmin(body.admin) : undefined;
  if (!body || !admin) {
    return { ok: false, reason: 'rejected' };
  }
  const links = asArray(body.links)
    .map(asLink)
    .filter((row): row is LinkRow => row !== undefined);
  const projects = asArray(body.projects)
    .map(asProject)
    .filter((row): row is ProjectRow => row !== undefined);
  return { ok: true, admin, links, projects };
}

export async function listActiveAdmins(key: string, adminHash: string): Promise<AdminListResult> {
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash)) {
    return { ok: false, reason: 'rejected' };
  }
  const result = await write(key, '/rpc/list_beta_admins', { p_key: adminHash });
  if (!result.ok || result.body === null) {
    return { ok: false, reason: result.ok ? 'rejected' : failureReason(result.status) };
  }
  const admins = asArray(result.body)
    .map(asAdminListItem)
    .filter((row): row is AdminListItem => row !== undefined)
    .sort((a, b) => a.nickname.localeCompare(b.nickname, 'ru') || a.id - b.id);
  return { ok: true, admins };
}

export type CreateProfileResult =
  | { ok: true }
  | { ok: false; reason: 'exists' | 'failed' | 'orphan' };

export async function createAdminProfile(
  apiKey: string,
  profile: { nickname: string; adminHash: string; discordId: string },
): Promise<CreateProfileResult> {
  const nickname = profile.nickname.trim();
  const discordId = profile.discordId.trim();
  if (
    !apiKey ||
    /[\r\n]/.test(apiKey) ||
    !nickname ||
    !/^[a-f0-9]{64}$/.test(profile.adminHash) ||
    (discordId !== '' && !/^\d{5,}$/.test(discordId))
  ) {
    return { ok: false, reason: 'failed' };
  }

  const existing = await request(
    apiKey,
    `/beta_feedback_admin?select=id,id_profile&key=eq.${encodeURIComponent(profile.adminHash)}`,
  );
  if (!existing.ok) {
    return { ok: false, reason: 'failed' };
  }
  const taken = asArray(existing.body).some((row) => {
    const record = asRecord(row);
    return record !== undefined && asInt(record.id) !== undefined;
  });
  if (taken) {
    return { ok: false, reason: 'exists' };
  }

  const payload: { nickname: string; key: string; id_discord_profile?: string } = {
    nickname,
    key: profile.adminHash,
  };
  if (discordId) {
    payload.id_discord_profile = discordId;
  }
  const inserted = await write(apiKey, '/beta_feedback_admin', payload);
  if (!inserted.ok) {
    return { ok: false, reason: inserted.status === 409 ? 'exists' : 'failed' };
  }
  const created = asArray(inserted.body)
    .map(asRecord)
    .find((row): row is Record<string, unknown> => row !== undefined);
  const id = created ? asInt(created.id) : undefined;
  const idProfile = created ? asInt(created.id_profile) : undefined;
  if (idProfile === undefined) {
    if (id === undefined) {
      return { ok: false, reason: 'failed' };
    }
    const removed = await removeAdmin(apiKey, id);
    return { ok: false, reason: removed ? 'failed' : 'orphan' };
  }

  const link = await write(apiKey, '/beta_feedback_links', {
    id_profile: idProfile,
    id_project: 1,
  });
  if (link.ok) {
    return { ok: true };
  }
  if (id === undefined) {
    return { ok: false, reason: 'orphan' };
  }
  const removed = await removeAdmin(apiKey, id);
  return { ok: false, reason: removed ? 'failed' : 'orphan' };
}

export async function insertBetaFix(
  key: string,
  adminHash: string,
  row: BetaFixInsert,
): Promise<{ ok: true; fixId: number } | { ok: false; detail: string }> {
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash) || !row.text.trim()) {
    return { ok: false, detail: 'пустой ключ, хеш или текст' };
  }
  const ids = row.reply_to_id_message.filter((id) => /^\d{5,}$/.test(id));
  const result = await write(key, '/rpc/insert_beta_fix', {
    p_key: adminHash,
    p_text: row.text,
    p_id_project: row.id_project,
    p_reply_to_id_message: ids,
    p_report_ids: row.reportIds,
    p_dialog: row.dialog,
    p_enabled: row.enabled,
    p_release: row.release,
    p_thanks: row.thanks,
  });
  const fixId = result.ok ? asInt(result.body) : undefined;
  if (result.ok && fixId !== undefined && fixId >= 1) {
    return { ok: true, fixId };
  }
  if (!result.ok) {
    return {
      ok: false,
      detail: `HTTP ${result.status}, связей ${row.reportIds.length}: ${result.detail}`,
    };
  }
  return { ok: false, detail: 'нет fix_id' };
}

export async function setBetaFixEnabled(
  key: string,
  adminHash: string,
  fixId: number,
  enabled: boolean,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash) || !Number.isSafeInteger(fixId) || fixId < 1) {
    return { ok: false, detail: 'пустой ключ, хеш или fix_id' };
  }
  const result = await write(key, '/rpc/set_beta_fix_enabled', {
    p_key: adminHash,
    p_fix_id: fixId,
    p_enabled: enabled,
  });
  if (result.ok) {
    return { ok: true };
  }
  return { ok: false, detail: `HTTP ${result.status}: ${result.detail}` };
}

export async function setBetaFixText(
  key: string,
  adminHash: string,
  fixId: number,
  text: string,
  dialog: string | null,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const body = text.trim();
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !Number.isSafeInteger(fixId) ||
    fixId < 1 ||
    !body ||
    body.length > 8000
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, fix_id или текст' };
  }
  const quote = dialog === null ? null : dialog.trim();
  if (quote !== null && (quote.length === 0 || quote.length > 1024)) {
    return { ok: false, detail: 'пустой или длинный диалог' };
  }
  const result = await write(key, '/rpc/set_beta_fix_text', {
    p_key: adminHash,
    p_fix_id: fixId,
    p_text: body,
    p_dialog: quote,
  });
  if (result.ok) {
    return { ok: true };
  }
  return { ok: false, detail: `HTTP ${result.status}: ${result.detail}` };
}

export async function setBetaFixFlag(
  key: string,
  adminHash: string,
  fixId: number,
  field: 'release' | 'thanks',
  value: boolean,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !Number.isSafeInteger(fixId) ||
    fixId < 1 ||
    (field !== 'release' && field !== 'thanks')
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, fix_id или поле' };
  }
  const result = await write(key, '/rpc/set_beta_fix_flag', {
    p_key: adminHash,
    p_fix_id: fixId,
    p_field: field,
    p_value: value,
  });
  if (result.ok) {
    return { ok: true };
  }
  return { ok: false, detail: `HTTP ${result.status}: ${result.detail}` };
}

export interface BetaProjectUpdate {
  id: number;
  title: string;
  id_channel: string;
  id_channel_fix: string;
  token: string;
}

export type UpdateProjectResult =
  | { ok: true }
  | { ok: false; reason: 'rejected' | 'unavailable' };

export async function updateBetaProject(
  key: string,
  adminHash: string,
  row: BetaProjectUpdate,
): Promise<UpdateProjectResult> {
  const title = row.title.trim();
  const channel = row.id_channel.trim();
  const fix = row.id_channel_fix.trim();
  const token = row.token.trim();
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash)) {
    return { ok: false, reason: 'rejected' };
  }
  if (
    !Number.isSafeInteger(row.id) ||
    row.id < 1 ||
    !title ||
    !token ||
    /[\r\n]/.test(token) ||
    !/^\d{5,}$/.test(channel) ||
    !/^\d{5,}$/.test(fix) ||
    channel === fix
  ) {
    return { ok: false, reason: 'unavailable' };
  }
  const result = await write(key, '/rpc/update_beta_project', {
    p_key: adminHash,
    p_id: row.id,
    p_title: title,
    p_id_channel: channel,
    p_id_channel_fix: fix,
    p_token: token,
  });
  if (!result.ok) {
    return { ok: false, reason: failureReason(result.status) };
  }
  return { ok: true };
}

export type ClearBetaResult =
  | { ok: true }
  | { ok: false; reason: 'rejected' | 'unavailable' };

export async function clearBetaFeedback(apiKey: string, adminHash: string): Promise<ClearBetaResult> {
  if (!apiKey || /[\r\n]/.test(apiKey) || !/^[a-f0-9]{64}$/.test(adminHash)) {
    return { ok: false, reason: 'rejected' };
  }
  const result = await write(apiKey, '/rpc/clear_beta_feedback', { p_key: adminHash });
  if (!result.ok) {
    return { ok: false, reason: failureReason(result.status) };
  }
  if (result.body === true) {
    return { ok: true };
  }
  if (result.body === false) {
    return { ok: false, reason: 'rejected' };
  }
  return { ok: false, reason: 'unavailable' };
}

function failureReason(status: number): 'rejected' | 'unavailable' {
  return status === 401 || status === 403 ? 'rejected' : 'unavailable';
}

async function request(key: string, pathAndQuery: string): Promise<RequestResult> {
  try {
    const response = await fetch(`${BASE}${pathAndQuery}`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(20_000),
    });
    return await readBody(response);
  } catch (error) {
    return { ok: false, status: 0, detail: errorText(error) };
  }
}

async function write(key: string, path: string, payload: unknown): Promise<RequestResult> {
  try {
    const response = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    });
    return await readBody(response);
  } catch (error) {
    return { ok: false, status: 0, detail: errorText(error) };
  }
}

async function removeAdmin(key: string, id: number): Promise<boolean> {
  try {
    const response = await fetch(`${BASE}/beta_feedback_admin?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        Prefer: 'return=representation',
      },
      signal: AbortSignal.timeout(20_000),
    });
    const result = await readBody(response);
    return result.ok && asArray(result.body).length > 0;
  } catch {
    return false;
  }
}

async function readBody(response: Response): Promise<RequestResult> {
  const text = await response.text();
  if (!response.ok) {
    return { ok: false, status: response.status, detail: errorDetail(text) };
  }
  if (!text) {
    return { ok: true, body: [] };
  }
  try {
    return { ok: true, body: JSON.parse(preserveBigInts(text)) as unknown };
  } catch {
    return { ok: false, status: response.status, detail: 'ответ не JSON' };
  }
}

function errorDetail(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return 'пустой ответ';
  }
  try {
    const row = asRecord(JSON.parse(trimmed) as unknown);
    if (!row) {
      return clip(trimmed);
    }
    const parts = [row.code, row.message, row.details, row.hint]
      .filter((part): part is string => typeof part === 'string' && part.trim() !== '')
      .map((part) => part.trim());
    return parts.length > 0 ? clip(parts.join(' — ')) : clip(trimmed);
  } catch {
    return clip(trimmed);
  }
}

function errorText(error: unknown): string {
  return clip(error instanceof Error ? error.message : 'сеть');
}

function clip(text: string): string {
  return text.length > 500 ? `${text.slice(0, 500)}…` : text;
}

/** Snowflakes wider than 15 digits stay strings so JSON.parse does not round them. */
function preserveBigInts(text: string): string {
  return text.replace(/([:\[,]\s*)(-?\d{15,})(?=\s*[,}\]])/g, '$1"$2"');
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

function asInt(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value)) {
    return value;
  }
  if (typeof value === 'string' && /^-?\d+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isSafeInteger(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

function asAdminListItem(value: unknown): AdminListItem | undefined {
  const row = asRecord(value);
  if (!row) {
    return undefined;
  }
  const id = asInt(row.id);
  const idProfile = asInt(row.id_profile);
  if (id === undefined || idProfile === undefined) {
    return undefined;
  }
  return {
    id,
    id_profile: idProfile,
    nickname: typeof row.nickname === 'string' ? row.nickname : '',
  };
}

function asAdmin(value: unknown): AdminProfile | undefined {
  const row = asRecord(value);
  if (!row) {
    return undefined;
  }
  const id = asInt(row.id);
  const idProfile = asInt(row.id_profile);
  if (id === undefined || idProfile === undefined) {
    return undefined;
  }
  return {
    id,
    id_profile: idProfile,
    nickname: typeof row.nickname === 'string' ? row.nickname : '',
    family: typeof row.family === 'string' ? row.family : '',
    level: asInt(row.level) ?? 0,
    active: row.active === true,
    id_discord_profile: asSnowflake(row.id_discord_profile),
  };
}

function asSnowflake(value: unknown): string {
  if (typeof value === 'string' && /^\d{5,}$/.test(value.trim())) {
    return value.trim();
  }
  return '';
}

function asLink(value: unknown): LinkRow | undefined {
  const row = asRecord(value);
  if (!row) {
    return undefined;
  }
  const id = asInt(row.id);
  const idProject = asInt(row.id_project);
  const idProfile = asInt(row.id_profile);
  if (id === undefined || idProject === undefined || idProfile === undefined) {
    return undefined;
  }
  return { id, id_project: idProject, id_profile: idProfile };
}

function asProject(value: unknown): ProjectRow | undefined {
  const row = asRecord(value);
  if (!row) {
    return undefined;
  }
  const id = asInt(row.id);
  const idProject = asInt(row.id_project);
  const idChannel = asChannel(row.id_channel);
  const token = typeof row.token === 'string' ? row.token : '';
  if (id === undefined || idProject === undefined || !idChannel || !token) {
    return undefined;
  }
  return {
    id,
    id_project: idProject,
    title: typeof row.title === 'string' ? row.title : '',
    id_channel: idChannel,
    id_channel_fix: asChannel(row.id_channel_fix),
    token,
  };
}

function asChannel(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  return '';
}
