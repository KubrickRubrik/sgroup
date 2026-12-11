const BASE = 'https://nezbfbnhiyeqoprzhxcz.supabase.co/rest/v1';

export interface AdminProfile {
  id: number;
  id_profile: number;
  nickname: string;
  active: boolean;
  /** Discord user id. Empty when the profile has no linked account. */
  id_discord_profile: string;
}

/** One family of a profile on one project. Several rows are several roles. */
export interface RuleRow {
  id: number;
  id_project: number;
  id_profile: number;
  family: string;
  /** 0 means the right is off. 1, 2 or 3 are granted levels. Null until the payload includes level. */
  level: number | null;
}

const RIGHT_FAMILIES = ['manage_project', 'read_project', 'write_message', 'write_fix'] as const;

export function hasFamily(rules: RuleRow[], idProject: number, family: string): boolean {
  const name = family.trim().toLowerCase();
  return rules.some(
    (rule) =>
      rule.id_project === idProject &&
      rule.family.trim().toLowerCase() === name &&
      rule.level !== 0,
  );
}

/** Level of manage_project on this project. Null when the family or the level is absent. */
export function manageLevel(rules: RuleRow[], idProject: number): number | null {
  const rule = rules.find(
    (item) => item.id_project === idProject && item.family.trim().toLowerCase() === 'manage_project',
  );
  if (!rule || rule.level === null || rule.level === 0) {
    return null;
  }
  return rule.level;
}

/** Rights screen and its save. Level 3 keeps the project pencil and does not pass. */
export function canEditProjectRights(rules: RuleRow[], idProject: number): boolean {
  const level = manageLevel(rules, idProject);
  return level === 1 || level === 2;
}

/** New project from the menu. Level 3 on every project does not pass. */
export function canCreateProject(rules: RuleRow[]): boolean {
  return rules.some((rule) => {
    if (rule.family.trim().toLowerCase() !== 'manage_project') {
      return false;
    }
    return rule.level === 1 || rule.level === 2;
  });
}

export interface ProjectRow {
  id: number;
  id_project: number;
  title: string;
  id_channel: string;
  id_channel_fix: string;
  token: string;
  /** True writes fixes into the prod tables. False is TestEnv. */
  isProd: boolean;
}

/** Whether a prod row and a test row already exist in the whole project table. */
export interface ProjectSlots {
  prod: boolean;
  test: boolean;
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
  /** 1 Android, 2 iOS, 3 both. */
  platform: 1 | 2 | 3;
}

export interface AdminListItem {
  id: number;
  id_profile: number;
  nickname: string;
}

export type SessionResult =
  | { ok: true; admin: AdminProfile; rules: RuleRow[]; projects: ProjectRow[]; slots: ProjectSlots }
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
  const rules = asArray(body.rules)
    .map(asRule)
    .filter((row): row is RuleRow => row !== undefined);
  const projects = asArray(body.projects)
    .map(asProject)
    .filter((row): row is ProjectRow => row !== undefined);
  return { ok: true, admin, rules, projects, slots: asSlots(body.slots) };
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
  | { ok: false; reason: 'exists' | 'orphan' }
  | { ok: false; reason: 'failed'; code: string };

export async function createAdminProfile(
  apiKey: string,
  profile: { nickname: string; adminHash: string; discordId: string; code: string },
): Promise<CreateProfileResult> {
  const nickname = profile.nickname.trim();
  const discordId = profile.discordId.trim();
  const code = profile.code.trim();
  if (
    !apiKey ||
    /[\r\n]/.test(apiKey) ||
    !nickname ||
    !/^[a-f0-9]{64}$/.test(profile.adminHash) ||
    !/^\d{5,}$/.test(discordId)
  ) {
    return { ok: false, reason: 'failed', code: '1' };
  }

  const created = await write(apiKey, '/rpc/create_beta_profile', {
    p_nickname: nickname,
    p_key: profile.adminHash,
    p_discord: discordId,
    p_code: code,
  });
  if (created.ok) {
    return { ok: true };
  }
  if (created.status === 409 || /\b23505\b/.test(created.detail)) {
    return { ok: false, reason: 'exists' };
  }
  return { ok: false, reason: 'failed', code: profileFailCode(created.status, created.detail) };
}

/** Номер в «Не удалось создать профиль. Code N». 11–19 ставит create_beta_profile. */
function profileFailCode(status: number, detail: string): string {
  const marked = detail.match(/\bcode (\d+)\b/i);
  if (marked) {
    return marked[1];
  }
  const state = detail.match(/\b([0-9A-Z]{5})\b/);
  if (state) {
    return state[1];
  }
  return String(status);
}

export async function insertBetaFix(
  key: string,
  adminHash: string,
  row: BetaFixInsert,
): Promise<{ ok: true; fixId: number } | { ok: false; detail: string }> {
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !row.text.trim() ||
    !isFixPlatform(row.platform)
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, текст или платформа' };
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
    p_platform: row.platform,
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

export interface BetaFixSyncRow {
  fixId: number;
  text: string;
  dialog: string | null;
  enabled: boolean;
  release: boolean;
  thanks: boolean;
  platform: 1 | 2 | 3;
  replyTo: string[];
  reportIds: string[];
}

const SYNC_CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Read fix rows for the Discord gap scan. The code is checked inside the function. */
export async function listBetaFixesForSync(
  key: string,
  adminHash: string,
  code: string,
  idProject: number,
  fixIds: number[],
): Promise<{ ok: true; rows: BetaFixSyncRow[] } | { ok: false; detail: string }> {
  const proof = code.trim();
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !SYNC_CODE.test(proof) ||
    !Number.isSafeInteger(idProject) ||
    idProject < 1 ||
    fixIds.length > 200 ||
    fixIds.some((id) => !Number.isSafeInteger(id) || id < 1)
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, код или проект' };
  }
  const result = await write(key, '/rpc/list_beta_fixes_for_sync', {
    p_key: adminHash,
    p_code: proof,
    p_id_project: idProject,
    p_fix_ids: fixIds.length > 0 ? fixIds : null,
  });
  if (!result.ok) {
    return { ok: false, detail: result.detail };
  }
  const rows = asArray(result.body)
    .map(asSyncRow)
    .filter((row): row is BetaFixSyncRow => row !== undefined);
  return { ok: true, rows };
}

export interface BetaFixAttachPreview {
  found: boolean;
  otherFix: boolean;
  hasLink: boolean;
  hasMessage: boolean;
  atCap: boolean;
  replyTo: string[];
  oldFixIds: number[];
}

/** Read attach state for one report and message. Needs write_fix. Does not write. */
export async function previewBetaFixAttach(
  key: string,
  adminHash: string,
  idProject: number,
  fixId: number,
  reportId: string,
  messageId: string,
): Promise<{ ok: true; preview: BetaFixAttachPreview } | { ok: false; detail: string }> {
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !Number.isSafeInteger(idProject) ||
    idProject < 1 ||
    !Number.isSafeInteger(fixId) ||
    fixId < 1 ||
    !SYNC_CODE.test(reportId.trim()) ||
    !/^\d{5,}$/.test(messageId)
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, проект, fix_id, report_id или сообщение' };
  }
  const result = await write(key, '/rpc/preview_beta_fix_attach', {
    p_key: adminHash,
    p_id_project: idProject,
    p_fix_id: fixId,
    p_report_id: reportId.trim(),
    p_message_id: messageId,
  });
  if (!result.ok) {
    return { ok: false, detail: `HTTP ${result.status}: ${result.detail}` };
  }
  const row = asRecord(result.body);
  if (!row) {
    return { ok: false, detail: 'пустой ответ preview' };
  }
  return {
    ok: true,
    preview: {
      found: row.found === true,
      otherFix: row.other_fix === true,
      hasLink: row.has_link === true,
      hasMessage: row.has_message === true,
      atCap: row.at_cap === true,
      replyTo: asArray(row.reply_to_id_message)
        .map(asSnowflake)
        .filter((id) => id.length > 0),
      oldFixIds: asFixIds(row.old_fix_ids),
    },
  };
}

/** Link a report to an existing fix and append the message id. Needs write_fix. */
export async function attachBetaFix(
  key: string,
  adminHash: string,
  idProject: number,
  fixId: number,
  reportId: string,
  messageId: string,
): Promise<
  | { ok: true; linkAdded: boolean; messageAdded: boolean; movedFrom: number[]; replyTo: string[] }
  | { ok: false; detail: string }
> {
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !Number.isSafeInteger(idProject) ||
    idProject < 1 ||
    !Number.isSafeInteger(fixId) ||
    fixId < 1 ||
    !SYNC_CODE.test(reportId.trim()) ||
    !/^\d{5,}$/.test(messageId)
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, проект, fix_id, report_id или сообщение' };
  }
  const result = await write(key, '/rpc/attach_beta_fix', {
    p_key: adminHash,
    p_id_project: idProject,
    p_fix_id: fixId,
    p_report_id: reportId.trim(),
    p_message_id: messageId,
  });
  if (!result.ok) {
    return { ok: false, detail: `HTTP ${result.status}: ${result.detail}` };
  }
  const row = asRecord(result.body);
  if (!row) {
    return { ok: false, detail: 'пустой ответ attach' };
  }
  return {
    ok: true,
    linkAdded: row.link_added === true,
    messageAdded: row.message_added === true,
    movedFrom: asFixIds(row.moved_from),
    replyTo: asArray(row.reply_to_id_message)
      .map(asSnowflake)
      .filter((id) => id.length > 0),
  };
}

function asFixIds(value: unknown): number[] {
  const ids: number[] = [];
  for (const item of asArray(value)) {
    const id = asInt(item);
    if (id !== undefined && id >= 1 && !ids.includes(id)) {
      ids.push(id);
    }
  }
  return ids;
}

export async function setBetaFixEnabled(
  key: string,
  adminHash: string,
  idProject: number,
  fixId: number,
  enabled: boolean,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !Number.isSafeInteger(idProject) ||
    idProject < 1 ||
    !Number.isSafeInteger(fixId) ||
    fixId < 1
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, проект или fix_id' };
  }
  const result = await write(key, '/rpc/set_beta_fix_enabled', {
    p_key: adminHash,
    p_id_project: idProject,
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
  idProject: number,
  fixId: number,
  text: string,
  dialog: string | null,
  platform: 1 | 2 | 3,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const body = text.trim();
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !Number.isSafeInteger(idProject) ||
    idProject < 1 ||
    !Number.isSafeInteger(fixId) ||
    fixId < 1 ||
    !body ||
    body.length > 8000 ||
    !isFixPlatform(platform)
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, проект, fix_id, текст или платформа' };
  }
  const quote = dialog === null ? null : dialog.trim();
  if (quote !== null && (quote.length === 0 || quote.length > 1024)) {
    return { ok: false, detail: 'пустой или длинный диалог' };
  }
  const result = await write(key, '/rpc/set_beta_fix_text', {
    p_key: adminHash,
    p_id_project: idProject,
    p_fix_id: fixId,
    p_text: body,
    p_dialog: quote,
    p_platform: platform,
  });
  if (result.ok) {
    return { ok: true };
  }
  return { ok: false, detail: `HTTP ${result.status}: ${result.detail}` };
}

export async function setBetaFixFlag(
  key: string,
  adminHash: string,
  idProject: number,
  fixId: number,
  field: 'release' | 'thanks',
  value: boolean,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  if (
    !key ||
    /[\r\n]/.test(key) ||
    !/^[a-f0-9]{64}$/.test(adminHash) ||
    !Number.isSafeInteger(idProject) ||
    idProject < 1 ||
    !Number.isSafeInteger(fixId) ||
    fixId < 1 ||
    (field !== 'release' && field !== 'thanks')
  ) {
    return { ok: false, detail: 'пустой ключ, хеш, проект, fix_id или поле' };
  }
  const result = await write(key, '/rpc/set_beta_fix_flag', {
    p_key: adminHash,
    p_id_project: idProject,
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

export type CreateProjectResult =
  | { ok: true; id: number }
  | { ok: false; reason: 'rejected' | 'title' | 'channel' | 'slot' | 'unavailable' };

export type UpdateProfileResult =
  | { ok: true }
  | { ok: false; reason: 'rejected' | 'duplicate' | 'unavailable' };

export async function updateBetaProfile(
  key: string,
  adminHash: string,
  nickname: string,
  discordId: string,
): Promise<UpdateProfileResult> {
  const name = nickname.trim();
  const discord = discordId.trim();
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash) || !name || !/^\d{5,}$/.test(discord)) {
    return { ok: false, reason: 'rejected' };
  }
  const result = await write(key, '/rpc/update_beta_profile', {
    p_key: adminHash,
    p_nickname: name,
    p_discord: discord,
  });
  if (!result.ok) {
    if (result.status === 409 || /23505|duplicate/i.test(result.detail)) {
      return { ok: false, reason: 'duplicate' };
    }
    return { ok: false, reason: failureReason(result.status) };
  }
  return { ok: true };
}

export interface ProjectRightGrant {
  family: string;
  level: number;
}

export interface ProjectRightsProfile {
  id_profile: number;
  nickname: string;
  rights: ProjectRightGrant[];
}

export type ProjectRightsResult =
  | { ok: true; profiles: ProjectRightsProfile[] }
  | { ok: false; reason: 'rejected' | 'unavailable' };

export async function listBetaProjectRights(
  key: string,
  adminHash: string,
  id: number,
): Promise<ProjectRightsResult> {
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash) || !Number.isSafeInteger(id) || id < 1) {
    return { ok: false, reason: 'rejected' };
  }
  const result = await write(key, '/rpc/list_beta_project_rights', { p_key: adminHash, p_id: id });
  if (!result.ok || result.body === null) {
    return { ok: false, reason: result.ok ? 'rejected' : failureReason(result.status) };
  }
  return { ok: true, profiles: asArray(result.body).flatMap(asRightsProfile) };
}

export async function saveBetaProjectRights(
  key: string,
  adminHash: string,
  id: number,
  profiles: unknown,
): Promise<UpdateProjectResult> {
  const snapshot = rightsSnapshot(profiles);
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash) || !Number.isSafeInteger(id) || id < 1 || !snapshot) {
    return { ok: false, reason: 'rejected' };
  }
  const result = await write(key, '/rpc/save_beta_project_rights', {
    p_key: adminHash,
    p_id: id,
    p_profiles: snapshot,
  });
  if (!result.ok) {
    return { ok: false, reason: failureReason(result.status) };
  }
  return { ok: true };
}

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

export async function insertBetaProject(
  key: string,
  adminHash: string,
  row: Omit<BetaProjectUpdate, 'id'> & { is_prod: boolean },
): Promise<CreateProjectResult> {
  const title = row.title.trim();
  const channel = row.id_channel.trim();
  const fix = row.id_channel_fix.trim();
  const token = row.token.trim();
  if (!key || /[\r\n]/.test(key) || !/^[a-f0-9]{64}$/.test(adminHash)) {
    return { ok: false, reason: 'rejected' };
  }
  if (
    !title ||
    !token ||
    /[\r\n]/.test(token) ||
    !/^\d{5,}$/.test(channel) ||
    !/^\d{5,}$/.test(fix) ||
    channel === fix ||
    typeof row.is_prod !== 'boolean'
  ) {
    return { ok: false, reason: 'unavailable' };
  }
  const result = await write(key, '/rpc/create_beta_project', {
    p_key: adminHash,
    p_title: title,
    p_id_channel: channel,
    p_id_channel_fix: fix,
    p_token: token,
    p_is_prod: row.is_prod,
  });
  if (!result.ok) {
    return { ok: false, reason: createProjectReason(result.status, result.detail) };
  }
  const id = asInt(result.body);
  if (id === undefined || id < 1) {
    return { ok: false, reason: 'unavailable' };
  }
  return { ok: true, id };
}

export type ClearBetaResult =
  | { ok: true }
  | { ok: false; reason: 'rejected' | 'unavailable' };

export async function clearBetaFeedback(
  apiKey: string,
  code: string,
  scope: 'users' | 'fixes' | 'projects',
): Promise<ClearBetaResult> {
  const proof = code.trim();
  if (
    !apiKey ||
    /[\r\n]/.test(apiKey) ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(proof)
  ) {
    return { ok: false, reason: 'rejected' };
  }
  const result = await write(apiKey, '/rpc/clear_beta_feedback', { p_code: proof, p_scope: scope });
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

function isFixPlatform(value: unknown): value is 1 | 2 | 3 {
  return value === 1 || value === 2 || value === 3;
}

function failureReason(status: number): 'rejected' | 'unavailable' {
  return status === 401 || status === 403 ? 'rejected' : 'unavailable';
}

function createProjectReason(
  status: number,
  detail: string,
): 'rejected' | 'title' | 'channel' | 'slot' | 'unavailable' {
  if (/title taken/i.test(detail)) {
    return 'title';
  }
  if (/channel taken/i.test(detail)) {
    return 'channel';
  }
  if (/slot taken/i.test(detail)) {
    return 'slot';
  }
  if (status === 401 || status === 403 || /admin key rejected/i.test(detail)) {
    return 'rejected';
  }
  return 'unavailable';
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

function asRightLevel(value: unknown): number | null {
  const level = asInt(value);
  if (level === 0 || level === 1 || level === 2 || level === 3) {
    return level;
  }
  return null;
}

function asRightsProfile(value: unknown): ProjectRightsProfile[] {
  const row = asRecord(value);
  if (!row) {
    return [];
  }
  const idProfile = asInt(row.id_profile);
  if (idProfile === undefined || idProfile < 1) {
    return [];
  }
  const rights: ProjectRightGrant[] = [];
  const seen = new Set<string>();
  for (const item of asArray(row.rights)) {
    const right = asRecord(item);
    if (!right || typeof right.family !== 'string') {
      continue;
    }
    const family = right.family.trim().toLowerCase();
    const level = asRightLevel(right.level);
    if (!RIGHT_FAMILIES.includes(family as (typeof RIGHT_FAMILIES)[number]) || level === null || seen.has(family)) {
      continue;
    }
    seen.add(family);
    rights.push({ family, level });
  }
  return [
    {
      id_profile: idProfile,
      nickname: typeof row.nickname === 'string' ? row.nickname : '',
      rights,
    },
  ];
}

function rightsSnapshot(value: unknown): { id_profile: number; rights: ProjectRightGrant[] }[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const seen = new Set<number>();
  const snapshot: { id_profile: number; rights: ProjectRightGrant[] }[] = [];
  for (const item of value) {
    const row = asRecord(item);
    if (!row) {
      return undefined;
    }
    const idProfile = asInt(row.id_profile);
    if (idProfile === undefined || idProfile < 1 || seen.has(idProfile) || !Array.isArray(row.rights)) {
      return undefined;
    }
    seen.add(idProfile);
    const families = new Set<string>();
    const rights: ProjectRightGrant[] = [];
    for (const grant of row.rights) {
      const right = asRecord(grant);
      if (!right || typeof right.family !== 'string') {
        return undefined;
      }
      const family = right.family.trim().toLowerCase();
      const level = asRightLevel(right.level);
      if (!RIGHT_FAMILIES.includes(family as (typeof RIGHT_FAMILIES)[number]) || level === null || families.has(family)) {
        return undefined;
      }
      families.add(family);
      rights.push({ family, level });
    }
    snapshot.push({ id_profile: idProfile, rights });
  }
  return snapshot;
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

function asSyncRow(value: unknown): BetaFixSyncRow | undefined {
  const row = asRecord(value);
  if (!row) {
    return undefined;
  }
  const fixId = asInt(row.fix_id);
  const text = typeof row.text === 'string' ? row.text.trim() : '';
  if (
    fixId === undefined ||
    fixId < 1 ||
    !text ||
    !isFixPlatform(row.platform) ||
    typeof row.enabled !== 'boolean' ||
    typeof row.release !== 'boolean' ||
    typeof row.thanks !== 'boolean'
  ) {
    return undefined;
  }
  const replyTo = asArray(row.reply_to_id_message)
    .map(asSnowflake)
    .filter((id) => id.length > 0);
  if (replyTo.length === 0) {
    return undefined;
  }
  const reportIds = asArray(row.report_ids).filter(
    (id): id is string => typeof id === 'string' && SYNC_CODE.test(id.trim()),
  );
  const dialog = typeof row.dialog === 'string' && row.dialog.trim() ? row.dialog.trim() : null;
  return {
    fixId,
    text,
    dialog,
    enabled: row.enabled,
    release: row.release,
    thanks: row.thanks,
    platform: row.platform,
    replyTo,
    reportIds: reportIds.map((id) => id.trim()),
  };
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

function asRule(value: unknown): RuleRow | undefined {
  const row = asRecord(value);
  if (!row) {
    return undefined;
  }
  const id = asInt(row.id);
  const idProject = asInt(row.id_project);
  const idProfile = asInt(row.id_profile);
  const family = typeof row.family === 'string' ? row.family.trim() : '';
  if (id === undefined || idProject === undefined || idProfile === undefined || !family) {
    return undefined;
  }
  return { id, id_project: idProject, id_profile: idProfile, family, level: asRightLevel(row.level) };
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
    isProd: row.is_prod === true,
  };
}

function asSlots(value: unknown): ProjectSlots {
  const row = asRecord(value);
  return {
    prod: row?.prod === true,
    test: row?.test === true,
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
