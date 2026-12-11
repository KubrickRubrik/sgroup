const API = 'https://discord.com/api/v10';
export const PAGE = 10;
const THREAD_INITIAL = 5;
const THREAD_PAGE = 5;
const USER_TYPES = new Set([0, 19, 20, 23]);
const THREAD_CREATED = 18;
const ERROR_TITLE = 'Ошибка в бете';
const IDEA_TITLE = 'Предложение по бете';
const RELEASE_TITLE = 'beta_release_fix';

export interface ReleaseReport {
  reportId: string;
  nickname: string;
}

export interface ReleaseFix {
  n: number;
  ownerName: string;
  categories: Array<'error' | 'idea' | 'talk'>;
  reports: ReleaseReport[];
  /** Discord message was sent by the face webhook and has an author name. */
  webhook: boolean;
  /** Quoted report text stored in the embed field `dialog`. Empty when the fix has no dialog. */
  dialog: string;
  /** Row id from `beta_feedback_fixes`. Zero when the embed has no `fix_id`. */
  fixId: number;
  /** Publication flag from the embed. Null when the field is absent. */
  enabled: boolean | null;
  /** Release flag from the embed field `release`. Null when the field is absent. */
  release: boolean | null;
  /** Thanks flag from the embed field `thanks`. Null when the field is absent. */
  thanks: boolean | null;
  /** 1 Android, 2 iOS, 3 both. Missing embed field reads as 3. */
  platform: 1 | 2 | 3;
}

export interface DiscordEmbed {
  title: string;
  fields: { name: string; value: string }[];
}

export interface ChipMedia {
  url: string;
  kind: 'image' | 'video';
  /** Discord thumbnail for a video square. Empty when the square is an icon. */
  poster: string;
  host: 'discord';
}

/** Fresh bytes of one picture or video from a chip message. */
export interface ChipFile {
  /** `chipMediaKey` of the url the panel already shows. */
  key: string;
  name: string;
  bytes: Uint8Array;
  kind: 'image' | 'video';
}

export interface Chip {
  id: string;
  title: string;
  recordId: string;
  screen: string;
  /** `android` or `ios` from the first line of the embed field `Приложение`. Empty when that line is absent. */
  platform: '' | 'android' | 'ios';
  profileName: string;
  profileId: string;
  profileUrl: string;
  /** Discord `profile_alias`. Empty when the field is absent. */
  profileAlias: string;
  mail: string;
  quote: string;
  tone: 'error' | 'idea' | 'talk';
  threadId: string;
  replyCount: number;
  timestamp: string;
  name: string;
  avatar: string;
  text: string;
  /** Pictures and videos on an error or idea chip. Empty for talk and release chips. */
  media: ChipMedia[];
  /** True when the thread has a `beta_duplicate` note. That note is not shown. */
  duplicate: boolean;
  release?: ReleaseFix;
}

export interface Reply {
  id: string;
  name: string;
  avatar: string;
  text: string;
}

export interface MessagePage {
  chips: Chip[];
  hasMore: boolean;
  oldestId: string;
  newestId: string;
}

export interface ThreadPage {
  replies: Reply[];
  hasMore: boolean;
}

interface TimedReply extends Reply {
  timestamp: string;
}

export async function listMessages(
  token: string,
  channelId: string,
  cursor?: { before?: string; after?: string; limit?: number },
): Promise<{ ok: true; page: MessagePage } | { ok: false; detail: string }> {
  const limit = pageLimit(cursor?.limit);
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (cursor?.before) {
    params.set('before', cursor.before);
  } else if (cursor?.after) {
    params.set('after', cursor.after);
  }
  const listed = await getMessages(token, channelId, params);
  if (!listed.ok) {
    return { ok: false, detail: listed.detail };
  }
  const body = listed.messages;
  const chips = body
    .map(asChip)
    .filter((chip): chip is Chip => chip !== undefined)
    .sort(byTimeThenId);
  const edges = snowflakeEdges(body);
  return {
    ok: true,
    page: {
      chips,
      hasMore: body.length === limit,
      oldestId: edges.oldestId,
      newestId: edges.newestId,
    },
  };
}

export async function listThreadReplies(
  token: string,
  threadId: string,
  before?: string,
): Promise<{ ok: true; page: ThreadPage } | { ok: false; detail: string }> {
  const pageSize = before ? THREAD_PAGE : THREAD_INITIAL;
  const params = new URLSearchParams();
  params.set('limit', String(pageSize + 1));
  if (before) {
    params.set('before', before);
  }
  const listed = await getMessages(token, threadId, params);
  if (!listed.ok) {
    return { ok: false, detail: listed.detail };
  }
  const body = listed.messages;
  const replies = body
    .map(asReply)
    .filter((reply): reply is TimedReply => reply !== undefined)
    .sort(byTimeThenId);
  const hasMore = replies.length > pageSize;
  const page = hasMore ? replies.slice(replies.length - pageSize) : replies;
  const shown = page.filter((reply) => !isBetaDuplicateNote(reply.text));
  return { ok: true, page: { replies: shown.map(stripTime), hasMore } };
}

/** Newest release number already stored in the channel. 0 when the channel has none. */
export async function latestReleaseNumber(
  token: string,
  channelId: string,
): Promise<{ ok: true; n: number } | { ok: false; detail: string }> {
  let before = '';
  for (;;) {
    const page = await listMessages(token, channelId, before ? { before, limit: 100 } : { limit: 100 });
    if (!page.ok) {
      return { ok: false, detail: page.detail };
    }
    const chips = page.page.chips;
    for (let index = chips.length - 1; index >= 0; index -= 1) {
      const n = chips[index].release?.n ?? 0;
      if (n >= 1) {
        return { ok: true, n };
      }
    }
    if (!page.page.hasMore || !page.page.oldestId || page.page.oldestId === before) {
      return { ok: true, n: 0 };
    }
    before = page.page.oldestId;
  }
}

export function releaseEmbed(input: {
  ownerId: number;
  ownerName: string;
  messageIds: string[];
  categories: Array<'error' | 'idea' | 'talk'>;
  reportIds: string[];
  n: number;
  dialog?: string;
  fixId: number;
  enabled: boolean;
  release: boolean;
  thanks: boolean;
  platform: 1 | 2 | 3;
}): DiscordEmbed {
  const fields: DiscordEmbed['fields'] = [
    { name: 'Owner', value: JSON.stringify({ id: input.ownerId, nickname: input.ownerName }) },
    { name: 'MessageID', value: JSON.stringify(input.messageIds) },
    { name: 'category', value: JSON.stringify(input.categories) },
    {
      name: 'Report',
      value: JSON.stringify(
        input.reportIds.map((reportId) => ({
          report_id: reportId,
          user_id: '',
          nickname: '',
          alias: '',
        })),
      ),
    },
    { name: 'n', value: JSON.stringify(input.n) },
    { name: 'fix_id', value: JSON.stringify(input.fixId) },
    { name: 'enabled', value: JSON.stringify(input.enabled) },
    { name: 'release', value: JSON.stringify(input.release) },
    { name: 'thanks', value: JSON.stringify(input.thanks) },
    { name: 'platform', value: JSON.stringify(input.platform) },
  ];
  if (input.dialog) {
    fields.push({ name: 'dialog', value: input.dialog });
  }
  return {
    title: RELEASE_TITLE,
    fields,
  };
}

export interface PostedMessage {
  id: string;
  channelId: string;
  guildId: string;
  chip?: Chip;
}

export interface DiscordFace {
  id: string;
  name: string;
  avatar: string;
}

export interface DiscordHook {
  id: string;
  token: string;
}

const HOOK_NAME = 'BetaFix';

export async function loadDiscordFace(
  token: string,
  userId: string,
): Promise<{ face?: DiscordFace; detail: string }> {
  const id = snowflake(userId);
  if (!id) {
    return { detail: 'Discord id не задан' };
  }
  const called = await discordCall(token, 'GET', `/users/${encodeURIComponent(id)}`);
  if (called.status < 200 || called.status >= 300 || !isRecord(called.body)) {
    return { detail: called.detail || 'профиль не прочитан' };
  }
  const name = hookName(textOf(called.body.global_name) || textOf(called.body.username));
  if (!name) {
    return { detail: 'у профиля Discord нет имени' };
  }
  return { face: { id, name, avatar: profileAvatar(id, called.body.avatar) }, detail: '' };
}

export async function postAsFace(
  token: string,
  channelId: string,
  content: string,
  face: DiscordFace,
  known: DiscordHook | undefined,
  threadId = '',
  embed?: DiscordEmbed,
): Promise<
  | { ok: true; message: PostedMessage; hook: DiscordHook }
  | { ok: false; denied: boolean; detail: string }
> {
  const text = content.replace(/\r\n/g, '\n');
  const channel = snowflake(channelId);
  const thread = snowflake(threadId);
  if (!text.trim() || !channel || !face.name || !/^https:\/\/\S+$/.test(face.avatar)) {
    return { ok: false, denied: false, detail: 'пустой текст, канал или аватар' };
  }
  let resolved = await resolveHook(token, channel, known);
  if (!resolved.hook) {
    return { ok: false, denied: resolved.denied, detail: resolved.detail || 'вебхук не найден' };
  }
  let sent = await executeHook(resolved.hook, text, face, thread, embed);
  if (!sent.body) {
    const failed = sent.detail;
    resolved = await resolveHook(token, channel, undefined);
    if (!resolved.hook) {
      const retry = resolved.detail || 'вебхук не найден';
      return {
        ok: false,
        denied: resolved.denied,
        detail: failed && failed !== retry ? `${failed}; ${retry}` : failed || retry,
      };
    }
    sent = await executeHook(resolved.hook, text, face, thread, embed);
  }
  if (!sent.body) {
    return { ok: false, denied: false, detail: sent.detail || 'Discord не принял сообщение' };
  }
  const message = messageFrom(sent.body, channel, face);
  if (!message) {
    return { ok: false, denied: false, detail: 'Discord не вернул сообщение' };
  }
  return { ok: true, message, hook: resolved.hook };
}

export async function postMessage(
  token: string,
  channelId: string,
  content: string,
  embed?: DiscordEmbed,
): Promise<{ ok: true; message: PostedMessage } | { ok: false; detail: string }> {
  const text = content.replace(/\r\n/g, '\n');
  if (!text.trim() || !snowflake(channelId)) {
    return { ok: false, detail: 'пустой текст или канал' };
  }
  const payload: { content: string; embeds?: { title: string; fields: DiscordEmbed['fields'] }[] } = {
    content: text,
  };
  if (embed) {
    payload.embeds = [{ title: embed.title, fields: embed.fields }];
  }
  const called = await discordCall(
    token,
    'POST',
    `/channels/${encodeURIComponent(channelId)}/messages`,
    payload,
  );
  if (called.status < 200 || called.status >= 300 || !isRecord(called.body)) {
    return { ok: false, detail: called.detail || 'Discord не принял сообщение' };
  }
  const id = snowflake(called.body.id);
  if (!id) {
    return { ok: false, detail: 'Discord не вернул id сообщения' };
  }
  return {
    ok: true,
    message: {
      id,
      channelId: snowflake(called.body.channel_id) || channelId,
      guildId: snowflake(called.body.guild_id),
      chip: asChip(called.body),
    },
  };
}

export async function startThread(
  token: string,
  channelId: string,
  messageId: string,
  name: string,
): Promise<{ ok: true; threadId: string } | { ok: false; detail: string }> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return { ok: false, detail: 'канал или сообщение не заданы' };
  }
  const title = name.replace(/[\r\n]/g, ' ').trim().slice(0, 100) || 'Сообщение';
  const called = await discordCall(
    token,
    'POST',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}/threads`,
    { name: title, auto_archive_duration: 1440 },
  );
  const threadId = isRecord(called.body) ? snowflake(called.body.id) : '';
  if (!threadId) {
    return { ok: false, detail: called.detail || 'ветка не создана' };
  }
  await deleteThreadCreated(token, channelId, threadId);
  return { ok: true, threadId };
}

const RECENT = 10;
const RECENT_MAX = 100;
const FILE_LIMIT = 10;
const FILE_BYTES = 25 * 1024 * 1024;
const CONTENT_LIMIT = 2000;
const RETRY_CAP_MS = 5000;
const THREAD_PAGE_CAP = 100;
const JSON_TIMEOUT_MS = 20_000;
const FILE_TIMEOUT_MS = 60_000;

function clampRecent(limit: number): number {
  if (!Number.isInteger(limit)) {
    return RECENT;
  }
  if (limit < 1) {
    return 1;
  }
  if (limit > RECENT_MAX) {
    return RECENT_MAX;
  }
  return limit;
}

export interface CopyReport {
  readFailed: boolean;
  skipped: number;
  copied: number;
  failed: number;
  threadsSkipped: number;
  repliesCopied: number;
  repliesFailed: number;
}

export interface ClearReport {
  readFailed: boolean;
  found: number;
  deleted: number;
  repliesDeleted: number;
  failed: number;
}

interface MoveFile {
  filename: string;
  url: string;
  size: number;
}

interface MoveEmbed {
  title?: string;
  description?: string;
  url?: string;
  color?: number;
  timestamp?: string;
  footer?: { text: string; icon_url?: string };
  image?: { url: string };
  thumbnail?: { url: string };
  author?: { name: string; url?: string; icon_url?: string };
  fields?: { name: string; value: string; inline?: boolean }[];
}

interface MoveMessage {
  id: string;
  content: string;
  embeds: MoveEmbed[];
  files: MoveFile[];
  filesBroken: boolean;
  authorName: string;
  authorAvatar: string;
  threadId: string;
  threadName: string;
  threadCount: number;
}

interface MoveFace {
  name: string;
  avatar: string;
}

type MoveRoute =
  | { kind: 'hook'; hook: DiscordHook }
  | { kind: 'bot' }
  | { kind: 'none' };

/** Copies the newest channel messages in date order, then every reply in their threads. */
export async function copyRecentMessages(
  token: string,
  fromId: string,
  toId: string,
  limit = RECENT,
): Promise<CopyReport> {
  const report: CopyReport = {
    readFailed: false,
    skipped: 0,
    copied: 0,
    failed: 0,
    threadsSkipped: 0,
    repliesCopied: 0,
    repliesFailed: 0,
  };
  const source = snowflake(fromId);
  const target = snowflake(toId);
  if (!source || !target || source === target || !botToken(token)) {
    return { ...report, readFailed: true };
  }
  const params = new URLSearchParams();
  params.set('limit', String(clampRecent(limit)));
  const body = await readMessages(token, source, params);
  if (!body) {
    return { ...report, readFailed: true };
  }
  const recent = body.slice().sort(byMessageDate);
  const resolved = await resolveHook(token, target, undefined);
  const route: MoveRoute = resolved.denied
    ? { kind: 'bot' }
    : resolved.hook
      ? { kind: 'hook', hook: resolved.hook }
      : { kind: 'none' };
  for (const item of recent) {
    const message = asMoveMessage(item);
    if (!message) {
      report.failed += 1;
      continue;
    }
    if (!hasMoveBody(message)) {
      report.skipped += 1;
      continue;
    }
    const posted = await postMove(token, target, message, route, '');
    if (!posted) {
      report.failed += 1;
      continue;
    }
    report.copied += 1;
    if (!message.threadId) {
      continue;
    }
    const thread = await startThread(token, target, posted, message.threadName);
    if (!thread.ok) {
      report.threadsSkipped += 1;
      continue;
    }
    const listed = await listAllMessages(token, message.threadId);
    if (!listed) {
      report.repliesFailed += 1;
      continue;
    }
    if (listed.capped) {
      report.repliesFailed += 1;
    }
    const ordered = listed.rows.slice().reverse();
    for (const replyItem of ordered) {
      const reply = asMoveMessage(replyItem);
      if (!reply || reply.id === message.id || !hasMoveBody(reply)) {
        continue;
      }
      const sent = await postMove(token, thread.threadId, reply, route, thread.threadId);
      if (sent) {
        report.repliesCopied += 1;
      } else {
        report.repliesFailed += 1;
      }
    }
  }
  return report;
}

/** Deletes the newest channel messages and the replies in their threads. */
export async function clearRecentMessages(
  token: string,
  channelId: string,
  limit = RECENT,
): Promise<ClearReport> {
  const report: ClearReport = {
    readFailed: false,
    found: 0,
    deleted: 0,
    repliesDeleted: 0,
    failed: 0,
  };
  const channel = snowflake(channelId);
  if (!channel || !botToken(token)) {
    return { ...report, readFailed: true };
  }
  const params = new URLSearchParams();
  params.set('limit', String(clampRecent(limit)));
  const body = await readMessages(token, channel, params);
  if (!body) {
    return { ...report, readFailed: true };
  }
  report.found = body.length;
  for (const item of body) {
    const message = asMoveMessage(item);
    if (!message) {
      report.failed += 1;
      continue;
    }
    if (message.threadId) {
      const replies = await deleteThreadTree(token, message.threadId, message.id, message.threadCount);
      report.repliesDeleted += replies.deleted;
      report.failed += replies.failed;
    }
    if (await deleteMessage(token, channel, message.id)) {
      report.deleted += 1;
    } else {
      report.failed += 1;
    }
  }
  return report;
}

async function postMove(
  token: string,
  channelId: string,
  message: MoveMessage,
  route: MoveRoute,
  threadId: string,
): Promise<string> {
  if (route.kind === 'none') {
    return '';
  }
  const content = message.content.replace(/\r\n/g, '\n');
  if (content.length > CONTENT_LIMIT || !hasMoveBody(message)) {
    return '';
  }
  if (message.filesBroken || message.files.length > FILE_LIMIT) {
    return '';
  }
  if (message.files.some((file) => file.size > FILE_BYTES)) {
    return '';
  }
  const files: { filename: string; bytes: Uint8Array }[] = [];
  for (const file of message.files) {
    const bytes = await downloadFile(file.url);
    if (!bytes) {
      return '';
    }
    files.push({ filename: file.filename, bytes });
  }
  const face = moveFace(message);
  const embeds = message.embeds.length > 0 ? message.embeds : undefined;
  if (route.kind === 'hook' && face && !threadId) {
    return postHook(route.hook, content, face, '', embeds, files);
  }
  if (route.kind === 'hook' && face && threadId) {
    return postHook(route.hook, content, face, threadId, embeds, files);
  }
  const destination = threadId || channelId;
  return postBot(token, destination, content, embeds, files);
}

async function postHook(
  hook: DiscordHook,
  content: string,
  face: MoveFace,
  threadId: string,
  embeds: MoveEmbed[] | undefined,
  files: { filename: string; bytes: Uint8Array }[],
): Promise<string> {
  const params = new URLSearchParams();
  params.set('wait', 'true');
  if (threadId) {
    params.set('thread_id', threadId);
  }
  const payload: { content?: string; username: string; avatar_url: string; embeds?: MoveEmbed[] } = {
    username: face.name,
    avatar_url: face.avatar,
  };
  if (content.trim()) {
    payload.content = content;
  }
  if (embeds) {
    payload.embeds = embeds;
  }
  const url = `${API}/webhooks/${encodeURIComponent(hook.id)}/${encodeURIComponent(hook.token)}?${params.toString()}`;
  const sent = await postPayload(url, {}, payload, files);
  return sent ? postedId(sent) : '';
}

async function postBot(
  token: string,
  channelId: string,
  content: string,
  embeds: MoveEmbed[] | undefined,
  files: { filename: string; bytes: Uint8Array }[],
): Promise<string> {
  if (!snowflake(channelId)) {
    return '';
  }
  const payload: { content?: string; embeds?: MoveEmbed[] } = {};
  if (content.trim()) {
    payload.content = content;
  }
  if (embeds) {
    payload.embeds = embeds;
  }
  const url = `${API}/channels/${encodeURIComponent(channelId)}/messages`;
  const sent = await postPayload(url, { Authorization: `Bot ${token}` }, payload, files);
  return sent ? postedId(sent) : '';
}

async function postPayload(
  url: string,
  headers: Record<string, string>,
  payload: unknown,
  files: { filename: string; bytes: Uint8Array }[],
): Promise<unknown> {
  const timeout = files.length > 0 ? FILE_TIMEOUT_MS : JSON_TIMEOUT_MS;
  if (files.length === 0) {
    const result = await exchange(url, 'POST', { ...headers, 'Content-Type': 'application/json' }, JSON.stringify(payload), timeout);
    if (!result || result.status < 200 || result.status >= 300) {
      return undefined;
    }
    return result.body;
  }
  const packed = multipartBody(payload, files);
  const result = await exchange(
    url,
    'POST',
    { ...headers, 'Content-Type': packed.contentType },
    packed.body,
    timeout,
  );
  if (!result || result.status < 200 || result.status >= 300) {
    return undefined;
  }
  return result.body;
}

async function deleteThreadTree(
  token: string,
  threadId: string,
  parentId: string,
  threadCount: number,
): Promise<{ deleted: number; failed: number }> {
  const listed = await listAllMessages(token, threadId);
  const ids = (listed?.rows ?? [])
    .map(messageSnowflake)
    .filter((id) => id !== '' && id !== parentId);
  if (await deleteChannel(token, threadId)) {
    return { deleted: listed ? ids.length : threadCount, failed: 0 };
  }
  if (!listed) {
    return { deleted: 0, failed: 1 };
  }
  let deleted = 0;
  let failed = 0;
  for (const id of ids) {
    if (await deleteMessage(token, threadId, id)) {
      deleted += 1;
    } else {
      failed += 1;
    }
  }
  return { deleted, failed };
}

async function deleteChannel(token: string, channelId: string): Promise<boolean> {
  if (!snowflake(channelId)) {
    return false;
  }
  const result = await exchange(
    `${API}/channels/${encodeURIComponent(channelId)}`,
    'DELETE',
    { Authorization: `Bot ${token}` },
    undefined,
    JSON_TIMEOUT_MS,
  );
  return result !== undefined && (result.status === 200 || result.status === 204 || result.status === 404);
}

async function deleteMessage(token: string, channelId: string, messageId: string): Promise<boolean> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return false;
  }
  const result = await exchange(
    `${API}/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    'DELETE',
    { Authorization: `Bot ${token}` },
    undefined,
    JSON_TIMEOUT_MS,
  );
  return result !== undefined && (result.status === 200 || result.status === 204 || result.status === 404);
}

async function listAllMessages(
  token: string,
  channelId: string,
): Promise<{ rows: unknown[]; capped: boolean } | undefined> {
  const rows: unknown[] = [];
  let before = '';
  for (let page = 0; page < THREAD_PAGE_CAP; page += 1) {
    const params = new URLSearchParams();
    params.set('limit', '100');
    if (before) {
      params.set('before', before);
    }
    const body = await readMessages(token, channelId, params);
    if (!body) {
      return rows.length === 0 ? undefined : { rows, capped: true };
    }
    if (body.length === 0) {
      return { rows, capped: false };
    }
    rows.push(...body);
    if (body.length < 100) {
      return { rows, capped: false };
    }
    const oldest = oldestSnowflake(body);
    if (!oldest || oldest === before) {
      return { rows, capped: false };
    }
    before = oldest;
  }
  return { rows, capped: true };
}

async function readMessages(
  token: string,
  channelId: string,
  params: URLSearchParams,
): Promise<unknown[] | undefined> {
  if (!botToken(token) || !snowflake(channelId)) {
    return undefined;
  }
  const result = await exchange(
    `${API}/channels/${encodeURIComponent(channelId)}/messages?${params.toString()}`,
    'GET',
    { Authorization: `Bot ${token}` },
    undefined,
    JSON_TIMEOUT_MS,
  );
  if (!result || result.status < 200 || result.status >= 300 || !Array.isArray(result.body)) {
    return undefined;
  }
  return result.body;
}

async function downloadFile(url: string): Promise<Uint8Array | undefined> {
  if (!/^https:\/\/\S+$/.test(url)) {
    return undefined;
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FILE_TIMEOUT_MS) });
    if (!response.ok) {
      return undefined;
    }
    const length = Number(response.headers.get('content-length'));
    if (Number.isFinite(length) && length > FILE_BYTES) {
      return undefined;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > FILE_BYTES) {
      return undefined;
    }
    return bytes;
  } catch {
    return undefined;
  }
}

async function exchange(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: string | Uint8Array | undefined,
  timeoutMs: number,
): Promise<{ status: number; body: unknown } | undefined> {
  const first = await exchangeOnce(url, method, headers, body, timeoutMs);
  if (!first || first.status !== 429) {
    return first;
  }
  await delay(Math.min(RETRY_CAP_MS, Math.max(0, first.retryAfterMs)));
  const second = await exchangeOnce(url, method, headers, body, timeoutMs);
  if (!second) {
    return undefined;
  }
  return { status: second.status, body: second.body };
}

async function exchangeOnce(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: string | Uint8Array | undefined,
  timeoutMs: number,
): Promise<{ status: number; body: unknown; retryAfterMs: number } | undefined> {
  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : typeof body === 'string' ? body : Buffer.from(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.status === 204) {
      return { status: 204, body: undefined, retryAfterMs: 0 };
    }
    const text = await response.text();
    let parsed: unknown;
    if (text) {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        parsed = undefined;
      }
    }
    return { status: response.status, body: parsed, retryAfterMs: retryAfterOf(response, parsed) };
  } catch {
    return undefined;
  }
}

function retryAfterOf(response: Response, body: unknown): number {
  const header = Number(response.headers.get('retry-after'));
  if (Number.isFinite(header) && header >= 0) {
    return header * 1000;
  }
  if (typeof body === 'object' && body !== null && !Array.isArray(body)) {
    const value = Number((body as { retry_after?: unknown }).retry_after);
    if (Number.isFinite(value) && value >= 0) {
      return value * 1000;
    }
  }
  return 1000;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function multipartBody(
  payload: unknown,
  files: { filename: string; bytes: Uint8Array }[],
): { body: Uint8Array; contentType: string } {
  const boundary = `BetaFix${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
  const chunks: Uint8Array[] = [];
  const encoder = new TextEncoder();
  const push = (text: string) => {
    chunks.push(encoder.encode(text));
  };
  push(
    `--${boundary}\r\nContent-Disposition: form-data; name="payload_json"\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(payload)}\r\n`,
  );
  files.forEach((file, index) => {
    const name = file.filename.replace(/["\r\n]/g, '');
    push(
      `--${boundary}\r\nContent-Disposition: form-data; name="files[${index}]"; filename="${name}"\r\nContent-Type: application/octet-stream\r\n\r\n`,
    );
    chunks.push(file.bytes);
    push('\r\n');
  });
  push(`--${boundary}--\r\n`);
  const length = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { body, contentType: `multipart/form-data; boundary=${boundary}` };
}

function asMoveMessage(value: unknown): MoveMessage | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const row = value as {
    id?: unknown;
    content?: unknown;
    embeds?: unknown;
    attachments?: unknown;
    author?: unknown;
    thread?: unknown;
  };
  const id = snowflake(row.id);
  if (!id) {
    return undefined;
  }
  const files = filesOf(row.attachments);
  const author = moveAuthor(row.author);
  const thread = moveThread(row.thread);
  return {
    id,
    content: typeof row.content === 'string' ? row.content : '',
    embeds: embedsOf(row.embeds, new Set(files.files.map((file) => file.filename))),
    files: files.files,
    filesBroken: files.broken,
    authorName: author.name,
    authorAvatar: author.avatar,
    threadId: thread.id,
    threadName: thread.name,
    threadCount: thread.count,
  };
}

function filesOf(value: unknown): { files: MoveFile[]; broken: boolean } {
  if (!Array.isArray(value) || value.length === 0) {
    return { files: [], broken: false };
  }
  if (value.length > FILE_LIMIT) {
    return { files: [], broken: true };
  }
  const files: MoveFile[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const item = value[index];
    if (typeof item !== 'object' || item === null) {
      return { files: [], broken: true };
    }
    const row = item as { filename?: unknown; url?: unknown; size?: unknown };
    const url = typeof row.url === 'string' && /^https:\/\/\S+$/.test(row.url) ? row.url : '';
    if (!url) {
      return { files: [], broken: true };
    }
    const size = typeof row.size === 'number' && Number.isFinite(row.size) ? row.size : 0;
    if (size > FILE_BYTES) {
      return { files: [], broken: true };
    }
    files.push({ filename: fileNameOf(row.filename, index), url, size });
  }
  return { files, broken: false };
}

function fileNameOf(value: unknown, index: number): string {
  const raw = typeof value === 'string' ? value : '';
  const base = raw.split(/[/\\]/).pop() ?? '';
  const cleaned = base.replace(/[\r\n"]/g, '').trim().slice(0, 200);
  return cleaned || `file-${index + 1}`;
}

function embedsOf(value: unknown, filenames: Set<string>): MoveEmbed[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const embeds: MoveEmbed[] = [];
  for (const item of value) {
    const embed = embedOf(item, filenames);
    if (!embed) {
      continue;
    }
    embeds.push(embed);
    if (embeds.length === 10) {
      break;
    }
  }
  return embeds;
}

function embedOf(value: unknown, filenames: Set<string>): MoveEmbed | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const row = value as Record<string, unknown>;
  const embed: MoveEmbed = {};
  if (typeof row.title === 'string' && row.title) {
    embed.title = row.title;
  }
  if (typeof row.description === 'string' && row.description) {
    embed.description = row.description;
  }
  const url = httpsOf(row.url);
  if (url) {
    embed.url = url;
  }
  if (typeof row.color === 'number' && Number.isInteger(row.color) && row.color >= 0 && row.color <= 0xffffff) {
    embed.color = row.color;
  }
  if (typeof row.timestamp === 'string' && row.timestamp) {
    embed.timestamp = row.timestamp;
  }
  const footer = footerOf(row.footer);
  if (footer) {
    embed.footer = footer;
  }
  const image = mediaOf(row.image, filenames);
  if (image) {
    embed.image = image;
  }
  const thumbnail = mediaOf(row.thumbnail, filenames);
  if (thumbnail) {
    embed.thumbnail = thumbnail;
  }
  const author = embedAuthorOf(row.author);
  if (author) {
    embed.author = author;
  }
  const fields = fieldsOf(row.fields);
  if (fields.length > 0) {
    embed.fields = fields;
  }
  return Object.keys(embed).length > 0 ? embed : undefined;
}

function footerOf(value: unknown): { text: string; icon_url?: string } | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const row = value as { text?: unknown; icon_url?: unknown };
  if (typeof row.text !== 'string' || !row.text) {
    return undefined;
  }
  const footer: { text: string; icon_url?: string } = { text: row.text };
  const icon = httpsOf(row.icon_url);
  if (icon) {
    footer.icon_url = icon;
  }
  return footer;
}

function mediaOf(value: unknown, filenames: Set<string>): { url: string } | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const url = (value as { url?: unknown }).url;
  if (typeof url !== 'string' || !url) {
    return undefined;
  }
  if (/^https:\/\/\S+$/.test(url)) {
    return { url };
  }
  const match = /^attachment:\/\/(\S+)$/.exec(url);
  if (match && filenames.has(match[1])) {
    return { url };
  }
  return undefined;
}

function embedAuthorOf(value: unknown): { name: string; url?: string; icon_url?: string } | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const row = value as { name?: unknown; url?: unknown; icon_url?: unknown };
  if (typeof row.name !== 'string' || !row.name) {
    return undefined;
  }
  const author: { name: string; url?: string; icon_url?: string } = { name: row.name };
  const url = httpsOf(row.url);
  if (url) {
    author.url = url;
  }
  const icon = httpsOf(row.icon_url);
  if (icon) {
    author.icon_url = icon;
  }
  return author;
}

function fieldsOf(value: unknown): { name: string; value: string; inline?: boolean }[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const fields: { name: string; value: string; inline?: boolean }[] = [];
  for (const item of value) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const row = item as { name?: unknown; value?: unknown; inline?: unknown };
    if (typeof row.name !== 'string' || typeof row.value !== 'string' || !row.name || !row.value) {
      continue;
    }
    const field: { name: string; value: string; inline?: boolean } = { name: row.name, value: row.value };
    if (typeof row.inline === 'boolean') {
      field.inline = row.inline;
    }
    fields.push(field);
    if (fields.length === 25) {
      break;
    }
  }
  return fields;
}

function moveAuthor(value: unknown): { name: string; avatar: string } {
  if (typeof value !== 'object' || value === null) {
    return { name: '', avatar: '' };
  }
  const author = value as { id?: unknown; username?: unknown; global_name?: unknown; avatar?: unknown };
  const id = snowflake(author.id);
  return {
    name: textOf(author.global_name) || textOf(author.username),
    avatar: id ? profileAvatar(id, author.avatar) : '',
  };
}

function hasMoveBody(message: MoveMessage): boolean {
  return (
    message.content.trim().length > 0 ||
    message.embeds.length > 0 ||
    message.files.length > 0 ||
    message.filesBroken
  );
}

function moveFace(message: MoveMessage): MoveFace | undefined {
  const name = hookName(message.authorName);
  if (!name || name === '—') {
    return undefined;
  }
  const avatar = /^https:\/\/\S+$/.test(message.authorAvatar)
    ? message.authorAvatar
    : 'https://cdn.discordapp.com/embed/avatars/0.png';
  return { name, avatar };
}

function moveThread(value: unknown): { id: string; name: string; count: number } {
  if (typeof value !== 'object' || value === null) {
    return { id: '', name: '', count: 0 };
  }
  const thread = value as { id?: unknown; name?: unknown; message_count?: unknown };
  const count = thread.message_count;
  return {
    id: snowflake(thread.id),
    name: typeof thread.name === 'string' ? thread.name : '',
    count: typeof count === 'number' && Number.isFinite(count) && count > 0 ? Math.floor(count) : 0,
  };
}

function httpsOf(value: unknown): string {
  return typeof value === 'string' && /^https:\/\/\S+$/.test(value) ? value : '';
}

function postedId(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return '';
  }
  return snowflake((value as { id?: unknown }).id);
}

function messageSnowflake(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return '';
  }
  return snowflake((value as { id?: unknown }).id);
}

/** Oldest first, so the newest of the batch is posted last and stays the freshest. */
function byMessageDate(left: unknown, right: unknown): number {
  const leftTime = messageStamp(left);
  const rightTime = messageStamp(right);
  if (leftTime && rightTime && leftTime !== rightTime) {
    return leftTime < rightTime ? -1 : 1;
  }
  const leftId = messageSnowflake(left);
  const rightId = messageSnowflake(right);
  if (leftId === rightId) {
    return 0;
  }
  return snowflakeNewer(leftId, rightId) === rightId ? -1 : 1;
}

function messageStamp(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return '';
  }
  const timestamp = (value as { timestamp?: unknown }).timestamp;
  return typeof timestamp === 'string' ? timestamp : '';
}

function oldestSnowflake(rows: unknown[]): string {
  let oldest = '';
  for (const row of rows) {
    const id = messageSnowflake(row);
    if (!id) {
      continue;
    }
    if (!oldest || snowflakeNewer(oldest, id) === oldest) {
      oldest = id;
    }
  }
  return oldest;
}

function botToken(token: string): boolean {
  return token !== '' && !/[\r\n]/.test(token);
}

async function deleteThreadCreated(token: string, channelId: string, threadId: string): Promise<void> {
  const params = new URLSearchParams();
  params.set('limit', '10');
  const listed = await getMessages(token, channelId, params);
  if (!listed.ok) {
    return;
  }
  const body = listed.messages;
  for (const item of body) {
    const messageId = threadCreatedMessageId(item, threadId);
    if (!messageId) {
      continue;
    }
    await discordCall(
      token,
      'DELETE',
      `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    );
    return;
  }
}

function threadCreatedMessageId(value: unknown, threadId: string): string {
  if (typeof value !== 'object' || value === null) {
    return '';
  }
  const row = value as { id?: unknown; type?: unknown; message_reference?: unknown };
  if (row.type !== THREAD_CREATED) {
    return '';
  }
  if (typeof row.message_reference !== 'object' || row.message_reference === null) {
    return '';
  }
  const reference = row.message_reference as { channel_id?: unknown };
  if (snowflake(reference.channel_id) !== threadId) {
    return '';
  }
  return snowflake(row.id);
}

export function isBetaFixNote(text: string): boolean {
  return text.split('\n').some((line) => line.trim() === 'beta_fix');
}

export function isBetaTaskNote(text: string): boolean {
  return text.split('\n').some((line) => line.trim() === 'beta_task');
}

export const DUPLICATE_NOTE = 'beta_duplicate';

export function isBetaDuplicateNote(text: string): boolean {
  return text.split('\n').some((line) => line.trim() === DUPLICATE_NOTE);
}

/** Newest pages of a thread. `hiddenOnly` means the walk reached the end and saw no other message. */
export async function scanThreadDuplicate(
  token: string,
  threadId: string,
): Promise<{ ok: true; ids: string[]; hiddenOnly: boolean } | { ok: false; detail: string }> {
  if (!snowflake(threadId)) {
    return { ok: false, detail: 'ветка не задана' };
  }
  const ids: string[] = [];
  let other = false;
  let before = '';
  for (let page = 0; page < 3; page += 1) {
    const listed = await listMessages(token, threadId, before ? { before, limit: 100 } : { limit: 100 });
    if (!listed.ok) {
      return { ok: false, detail: listed.detail };
    }
    for (const chip of listed.page.chips) {
      if (isBetaDuplicateNote(chip.text)) {
        ids.push(chip.id);
      } else {
        other = true;
      }
    }
    const more = Boolean(listed.page.hasMore && listed.page.oldestId && listed.page.oldestId !== before);
    if (!more) {
      return { ok: true, ids, hiddenOnly: !other };
    }
    if (ids.length > 0 && other) {
      return { ok: true, ids, hiddenOnly: false };
    }
    before = listed.page.oldestId;
  }
  return { ok: true, ids, hiddenOnly: false };
}

export function betaTaskUrl(text: string): string {
  const match = text.match(/\[задачу\]\((https?:\/\/[^)\s]+)\)/i);
  return match?.[1] ?? '';
}

/** http(s) only, no spaces and no ")" so the markdown link stays one token. */
export function isTaskUrl(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(url) && !url.includes(')');
}

export function taskNote(url: string): string {
  return `beta_task\nСсылка на [задачу](${url})`;
}

export async function readThreadText(
  token: string,
  threadId: string,
  messageId: string,
): Promise<{ ok: true; text: string } | { ok: false; missing: boolean; detail: string }> {
  if (!snowflake(threadId) || !snowflake(messageId)) {
    return { ok: false, missing: true, detail: '' };
  }
  const called = await discordCall(
    token,
    'GET',
    `/channels/${encodeURIComponent(threadId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (called.status === 404) {
    return { ok: false, missing: true, detail: called.detail };
  }
  if (called.status < 200 || called.status >= 300) {
    return { ok: false, missing: false, detail: called.detail || 'не удалось прочитать сообщение' };
  }
  const reply = asReply(called.body);
  if (!reply) {
    return { ok: false, missing: true, detail: '' };
  }
  return { ok: true, text: reply.text };
}

export interface BugMessageProbe {
  tone: 'error' | 'idea' | 'talk';
  threadId: string;
}

/** One bugs-channel message. 404 is found: false. Any other failure is an error. */
export async function probeBugMessage(
  token: string,
  channelId: string,
  messageId: string,
): Promise<
  | { ok: true; found: false }
  | { ok: true; found: true; probe: BugMessageProbe }
  | { ok: false; detail: string }
> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return { ok: true, found: false };
  }
  const called = await discordCall(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (called.status === 404) {
    return { ok: true, found: false };
  }
  if (called.status < 200 || called.status >= 300 || !isRecord(called.body)) {
    return { ok: false, detail: called.detail || 'Discord не отдал сообщение' };
  }
  const chip = asChip(called.body);
  if (!chip) {
    return { ok: false, detail: 'сообщение не разобрано' };
  }
  return { ok: true, found: true, probe: { tone: chip.tone, threadId: chip.threadId } };
}

/** Walks a thread until a beta_fix note, the end, or the page cap. */
export async function threadHasBetaFix(
  token: string,
  threadId: string,
): Promise<{ ok: true; state: 'yes' | 'no' | 'unread' } | { ok: false; detail: string }> {
  if (!snowflake(threadId)) {
    return { ok: false, detail: 'ветка не задана' };
  }
  let before = '';
  for (let page = 0; page < THREAD_PAGE_CAP; page += 1) {
    const listed = await listMessages(token, threadId, before ? { before, limit: 100 } : { limit: 100 });
    if (!listed.ok) {
      return { ok: false, detail: listed.detail };
    }
    if (listed.page.chips.some((chip) => isBetaFixNote(chip.text))) {
      return { ok: true, state: 'yes' };
    }
    if (!listed.page.hasMore || !listed.page.oldestId || listed.page.oldestId === before) {
      return { ok: true, state: 'no' };
    }
    before = listed.page.oldestId;
  }
  return { ok: true, state: 'unread' };
}

/**
 * Walks a thread until a sought `beta_task` or `beta_fix` note, the end, or the page cap.
 * The cap and the end mean the same thing: a sought note that was not seen is absent.
 */
export async function threadSoughtNotes(
  token: string,
  threadId: string,
  seek: { task: boolean; fix: boolean },
): Promise<{ ok: true; task: boolean; fix: boolean } | { ok: false; detail: string }> {
  if (!snowflake(threadId)) {
    return { ok: false, detail: 'ветка не задана' };
  }
  if (!seek.task && !seek.fix) {
    return { ok: true, task: false, fix: false };
  }
  let task = false;
  let fix = false;
  let before = '';
  for (let page = 0; page < THREAD_PAGE_CAP; page += 1) {
    const listed = await listMessages(token, threadId, before ? { before, limit: 100 } : { limit: 100 });
    if (!listed.ok) {
      return { ok: false, detail: listed.detail };
    }
    for (const chip of listed.page.chips) {
      if (!task && isBetaTaskNote(chip.text)) {
        task = true;
      }
      if (!fix && isBetaFixNote(chip.text)) {
        fix = true;
      }
      if ((seek.task && task) || (seek.fix && fix)) {
        return { ok: true, task, fix };
      }
    }
    if (!listed.page.hasMore || !listed.page.oldestId || listed.page.oldestId === before) {
      return { ok: true, task, fix };
    }
    before = listed.page.oldestId;
  }
  return { ok: true, task, fix };
}

export interface ReleaseHit {
  messageId: string;
  channelId: string;
  guildId: string;
}

/** Every fix_id embed in the release channel. The newest message wins a repeated id. */
export async function indexReleaseFixes(
  token: string,
  channelId: string,
): Promise<{ ok: true; hits: Map<number, ReleaseHit> } | { ok: false; detail: string }> {
  if (!snowflake(channelId)) {
    return { ok: false, detail: 'канал фикса не задан' };
  }
  const guildId = await channelGuildId(token, channelId);
  if (!guildId) {
    return { ok: false, detail: 'нет guild канала фикса' };
  }
  const hits = new Map<number, ReleaseHit>();
  let before = '';
  for (;;) {
    const page = await listMessages(token, channelId, before ? { before, limit: 100 } : { limit: 100 });
    if (!page.ok) {
      return { ok: false, detail: page.detail };
    }
    const chips = page.page.chips;
    for (let index = chips.length - 1; index >= 0; index -= 1) {
      const fixId = chips[index].release?.fixId ?? 0;
      if (fixId >= 1 && !hits.has(fixId)) {
        hits.set(fixId, { messageId: chips[index].id, channelId, guildId });
      }
    }
    if (!page.page.hasMore || !page.page.oldestId || page.page.oldestId === before) {
      return { ok: true, hits };
    }
    before = page.page.oldestId;
  }
}

export async function messageThreadId(
  token: string,
  channelId: string,
  messageId: string,
): Promise<string> {
  const thread = await messageThread(token, channelId, messageId);
  return thread.id;
}

/** Thread started from a channel message. `replyCount` is 0 when the thread has no replies. */
export async function messageThread(
  token: string,
  channelId: string,
  messageId: string,
): Promise<{ id: string; replyCount: number }> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return { id: '', replyCount: 0 };
  }
  const body = await discordSend(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (!body) {
    return { id: '', replyCount: 0 };
  }
  const thread = threadOf(body.thread);
  return { id: snowflake(thread.id), replyCount: thread.replyCount };
}

export async function channelGuildId(token: string, channelId: string): Promise<string> {
  if (!snowflake(channelId)) {
    return '';
  }
  const body = await discordSend(token, 'GET', `/channels/${encodeURIComponent(channelId)}`);
  return body ? snowflake(body.guild_id) : '';
}

/** One guild search with a user token. `discordCall` always sends a bot token, which Discord refuses here. */
export async function searchChannelMessages(
  userToken: string,
  guildId: string,
  channelId: string,
  query: string,
): Promise<{ ok: true; chips: Chip[] } | { ok: false; detail: string }> {
  const token = userToken.trim();
  const guild = snowflake(guildId);
  const channel = snowflake(channelId);
  const content = query.trim();
  if (!token || /[\r\n]/.test(token)) {
    return { ok: false, detail: 'токен поиска не задан' };
  }
  if (!guild || !channel || !content) {
    return { ok: false, detail: 'Не удалось загрузить сообщения' };
  }
  const params = new URLSearchParams();
  params.set('content', content);
  params.append('channel_id', channel);
  params.set('limit', '25');
  params.set('sort_by', 'timestamp');
  params.set('sort_order', 'desc');
  let response: Response;
  try {
    response = await fetch(`${API}/guilds/${encodeURIComponent(guild)}/messages/search?${params.toString()}`, {
      method: 'GET',
      headers: { Authorization: token },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    return { ok: false, detail: thrownDetail(error) };
  }
  const text = await response.text();
  if (!response.ok) {
    return { ok: false, detail: callDetail(response.status, text) };
  }
  let body: unknown;
  try {
    body = text ? (JSON.parse(text) as unknown) : undefined;
  } catch {
    return { ok: false, detail: 'Discord не принял поиск' };
  }
  const chips: Chip[] = [];
  for (const group of searchGroups(body)) {
    const hit = Array.isArray(group) ? group[0] : undefined;
    const chip = asChip(hit);
    if (chip) {
      chips.push(chip);
    }
  }
  return { ok: true, chips };
}

function searchGroups(body: unknown): unknown[] {
  if (typeof body !== 'object' || body === null) {
    return [];
  }
  const messages = (body as { messages?: unknown }).messages;
  return Array.isArray(messages) ? messages : [];
}

export function messageUrl(guildId: string, channelId: string, messageId: string): string {
  if (!snowflake(guildId) || !snowflake(channelId) || !snowflake(messageId)) {
    return '';
  }
  return `https://discord.com/channels/${guildId}/${channelId}/${messageId}`;
}

export interface FixBody {
  name: string;
  avatar: string;
  text: string;
}

/** Discord message link: https://discord.com/channels/{guild}/{channel}/{message} */
export function discordMessageRef(url: string): { channelId: string; messageId: string } | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'discord.com') {
    return undefined;
  }
  const parts = parsed.pathname.split('/').filter((part) => part.length > 0);
  if (parts.length < 4 || parts[0] !== 'channels') {
    return undefined;
  }
  const channelId = snowflake(parts[2]);
  const messageId = snowflake(parts[3]);
  if (!channelId || !messageId) {
    return undefined;
  }
  return { channelId, messageId };
}

export async function readMessage(
  token: string,
  channelId: string,
  messageId: string,
): Promise<FixBody | undefined> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return undefined;
  }
  const body = await discordSend(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (!body) {
    return undefined;
  }
  const reply = asReply(body);
  if (!reply) {
    return undefined;
  }
  return { name: reply.name, avatar: reply.avatar, text: reply.text };
}

export async function patchReleaseEnabled(
  token: string,
  channelId: string,
  messageId: string,
  enabled: boolean,
  known: DiscordHook | undefined,
  webhook: boolean,
): Promise<DiscordWrite> {
  return patchReleaseBool(token, channelId, messageId, 'enabled', enabled, known, webhook, true);
}

/**
 * Appends a message id and report_id to the release embed.
 * Leaves category and existing report nicknames alone.
 * Webhook is taken from the stored message when present.
 */
export async function patchReleaseAttach(
  token: string,
  channelId: string,
  messageId: string,
  replyMessageId: string,
  reportId: string,
  known: DiscordHook | undefined,
): Promise<DiscordWrite> {
  return patchReleaseMembers(token, channelId, messageId, replyMessageId, reportId, known, false);
}

/** Drops a message id and report_id from the release embed. Other fields stay. */
export async function patchReleaseDetach(
  token: string,
  channelId: string,
  messageId: string,
  replyMessageId: string,
  reportId: string,
  known: DiscordHook | undefined,
): Promise<DiscordWrite> {
  return patchReleaseMembers(token, channelId, messageId, replyMessageId, reportId, known, true);
}

async function patchReleaseMembers(
  token: string,
  channelId: string,
  messageId: string,
  replyMessageId: string,
  reportId: string,
  known: DiscordHook | undefined,
  drop: boolean,
): Promise<DiscordWrite> {
  if (
    !snowflake(channelId) ||
    !snowflake(messageId) ||
    !snowflake(replyMessageId) ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportId.trim())
  ) {
    return writeFail('канал, сообщение или report_id не заданы');
  }
  const called = await discordCall(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (!isRecord(called.body)) {
    return writeFail(called.detail || 'в сообщении нет карточки релиза');
  }
  const embeds = embedsWithAttach(called.body.embeds, replyMessageId, reportId.trim(), drop);
  if (!embeds) {
    return writeFail(called.detail || 'в сообщении нет карточки релиза');
  }
  const webhook = Boolean(snowflake(called.body.webhook_id));
  if (webhook) {
    const resolved = await resolveHook(token, channelId, known);
    if (!resolved.hook) {
      return writeFail(hookMiss(resolved));
    }
    return patchWebhookMessage(resolved.hook, messageId, { embeds });
  }
  const patched = await discordCall(
    token,
    'PATCH',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    { embeds },
  );
  if (patched.status < 200 || patched.status >= 300) {
    return writeFail(patched.detail);
  }
  return { ok: true };
}

/**
 * Newest beta_fix note in a thread. Page errors and an empty walk both mean no note.
 */
export async function newestBetaFixNote(
  token: string,
  threadId: string,
): Promise<{ ok: true; text: string; timestamp: string } | { ok: true; text: ''; timestamp: '' } | { ok: false; detail: string }> {
  if (!snowflake(threadId)) {
    return { ok: true, text: '', timestamp: '' };
  }
  let best: { text: string; timestamp: string; id: string } | undefined;
  let before = '';
  for (let page = 0; page < THREAD_PAGE_CAP; page += 1) {
    const listed = await listMessages(token, threadId, before ? { before, limit: 100 } : { limit: 100 });
    if (!listed.ok) {
      return { ok: false, detail: listed.detail };
    }
    for (const chip of listed.page.chips) {
      if (!isBetaFixNote(chip.text)) {
        continue;
      }
      const stamp = chip.timestamp || '';
      if (
        !best ||
        (stamp && best.timestamp && stamp > best.timestamp) ||
        (stamp === best.timestamp && chip.id > best.id) ||
        (!best.timestamp && stamp)
      ) {
        best = { text: chip.text, timestamp: stamp, id: chip.id };
      }
    }
    if (!listed.page.hasMore || !listed.page.oldestId || listed.page.oldestId === before) {
      break;
    }
    before = listed.page.oldestId;
  }
  if (!best) {
    return { ok: true, text: '', timestamp: '' };
  }
  return { ok: true, text: best.text, timestamp: best.timestamp };
}

export async function patchReleaseFlag(
  token: string,
  channelId: string,
  messageId: string,
  field: 'release' | 'thanks',
  value: boolean,
  known: DiscordHook | undefined,
  webhook: boolean,
): Promise<DiscordWrite> {
  if (field !== 'release' && field !== 'thanks') {
    return writeFail('неизвестное поле');
  }
  return patchReleaseBool(token, channelId, messageId, field, value, known, webhook, false);
}

export async function patchReleaseText(
  token: string,
  channelId: string,
  messageId: string,
  content: string,
  dialog: string | null,
  platform: 1 | 2 | 3,
  known: DiscordHook | undefined,
  webhook: boolean,
): Promise<DiscordWrite> {
  const text = content.replace(/\r\n/g, '\n').trim();
  if (!snowflake(channelId) || !snowflake(messageId) || !text) {
    return writeFail('пустой текст или сообщение');
  }
  const called = await discordCall(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  const embeds = isRecord(called.body) ? embedsWithDialog(called.body.embeds, dialog, platform) : undefined;
  if (!embeds) {
    return writeFail(called.detail || 'в сообщении нет карточки релиза');
  }
  const payload = { content: text, embeds };
  if (webhook) {
    const resolved = await resolveHook(token, channelId, known);
    if (!resolved.hook) {
      return writeFail(hookMiss(resolved));
    }
    return patchWebhookMessage(resolved.hook, messageId, payload);
  }
  const patched = await discordCall(
    token,
    'PATCH',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    payload,
  );
  if (patched.status < 200 || patched.status >= 300) {
    return writeFail(patched.detail);
  }
  return { ok: true };
}

export async function patchThreadNote(
  token: string,
  parentChannelId: string,
  threadId: string,
  messageId: string,
  content: string,
  known: DiscordHook | undefined,
  webhook: boolean,
): Promise<{ ok: true; hook?: DiscordHook } | { ok: false; detail: string }> {
  const text = content.replace(/\r\n/g, '\n').trim();
  if (!snowflake(threadId) || !snowflake(messageId) || !text) {
    return writeFail('пустой текст или сообщение');
  }
  if (!webhook) {
    const patched = await discordCall(
      token,
      'PATCH',
      `/channels/${encodeURIComponent(threadId)}/messages/${encodeURIComponent(messageId)}`,
      { content: text },
    );
    if (patched.status < 200 || patched.status >= 300) {
      return writeFail(patched.detail || 'Discord не принял изменение');
    }
    return { ok: true };
  }
  if (!snowflake(parentChannelId)) {
    return writeFail('канал не задан');
  }
  const resolved = await resolveHook(token, parentChannelId, known);
  if (!resolved.hook) {
    return writeFail(hookMiss(resolved));
  }
  const patched = await patchWebhookContent(resolved.hook, messageId, threadId, text);
  if (!patched.ok) {
    return patched;
  }
  return { ok: true, hook: resolved.hook };
}

export async function deleteThreadNote(
  token: string,
  parentChannelId: string,
  threadId: string,
  messageId: string,
  known: DiscordHook | undefined,
): Promise<{ ok: true; hook?: DiscordHook } | { ok: false; detail: string }> {
  if (!snowflake(threadId) || !snowflake(messageId)) {
    return writeFail('канал или сообщение не заданы');
  }
  const hook = await findStoredHook(token, parentChannelId, known);
  if (hook) {
    const dropped = await deleteWebhookMessage(hook, messageId, threadId);
    if (dropped.ok) {
      return { ok: true, hook };
    }
    const called = await botDeleteMessage(token, threadId, messageId);
    if (called.ok) {
      return { ok: true, hook };
    }
    return writeFail(dropped.detail || called.detail);
  }
  return botDeleteMessage(token, threadId, messageId);
}

async function patchReleaseBool(
  token: string,
  channelId: string,
  messageId: string,
  field: string,
  value: boolean,
  known: DiscordHook | undefined,
  webhook: boolean,
  createIfMissing: boolean,
): Promise<DiscordWrite> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return writeFail('канал или сообщение не заданы');
  }
  const called = await discordCall(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  const embeds = isRecord(called.body)
    ? embedsWithBool(called.body.embeds, field, value, createIfMissing)
    : undefined;
  if (!embeds) {
    return writeFail(called.detail || 'в сообщении нет карточки релиза');
  }
  if (webhook) {
    const resolved = await resolveHook(token, channelId, known);
    if (!resolved.hook) {
      return writeFail(hookMiss(resolved));
    }
    return patchWebhookEmbeds(resolved.hook, messageId, embeds);
  }
  const patched = await discordCall(
    token,
    'PATCH',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    { embeds },
  );
  if (patched.status < 200 || patched.status >= 300) {
    return writeFail(patched.detail);
  }
  return { ok: true };
}

async function patchWebhookEmbeds(
  hook: DiscordHook,
  messageId: string,
  embeds: { title?: string; fields: { name: string; value: string }[] }[],
): Promise<DiscordWrite> {
  return patchWebhookMessage(hook, messageId, { embeds });
}

async function patchWebhookMessage(
  hook: DiscordHook,
  messageId: string,
  payload: { content?: string; embeds: { title?: string; fields: { name: string; value: string }[] }[] },
): Promise<DiscordWrite> {
  if (!snowflake(messageId) || !snowflake(hook.id) || !hook.token || /[\r\n\s]/.test(hook.token)) {
    return writeFail('вебхук не задан');
  }
  try {
    const response = await fetch(
      `${API}/webhooks/${encodeURIComponent(hook.id)}/${encodeURIComponent(hook.token)}/messages/${encodeURIComponent(messageId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20_000),
      },
    );
    const text = await response.text();
    if (response.status < 200 || response.status >= 300) {
      return writeFail(callDetail(response.status, text));
    }
    return { ok: true };
  } catch (error) {
    return writeFail(thrownDetail(error));
  }
}

async function patchWebhookContent(
  hook: DiscordHook,
  messageId: string,
  threadId: string,
  content: string,
): Promise<DiscordWrite> {
  return webhookThreadMessage(hook, messageId, threadId, 'PATCH', { content });
}

async function deleteWebhookMessage(
  hook: DiscordHook,
  messageId: string,
  threadId: string,
): Promise<DiscordWrite> {
  return webhookThreadMessage(hook, messageId, threadId, 'DELETE');
}

async function webhookThreadMessage(
  hook: DiscordHook,
  messageId: string,
  threadId: string,
  method: 'PATCH' | 'DELETE',
  payload?: { content: string },
): Promise<DiscordWrite> {
  if (!snowflake(messageId) || !snowflake(threadId) || !snowflake(hook.id) || !hook.token || /[\r\n\s]/.test(hook.token)) {
    return writeFail('вебхук не задан');
  }
  const params = new URLSearchParams();
  params.set('thread_id', threadId);
  try {
    const response = await fetch(
      `${API}/webhooks/${encodeURIComponent(hook.id)}/${encodeURIComponent(hook.token)}/messages/${encodeURIComponent(messageId)}?${params.toString()}`,
      {
        method,
        headers: payload ? { 'Content-Type': 'application/json' } : undefined,
        body: payload ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(20_000),
      },
    );
    if (response.status === 204 || (response.status >= 200 && response.status < 300)) {
      return { ok: true };
    }
    if (method === 'DELETE' && response.status === 404) {
      return { ok: true };
    }
    const text = await response.text();
    return writeFail(callDetail(response.status, text));
  } catch (error) {
    return writeFail(thrownDetail(error));
  }
}

async function findStoredHook(
  token: string,
  channelId: string,
  known: DiscordHook | undefined,
): Promise<DiscordHook | undefined> {
  if (known && snowflake(known.id) && known.token && !/[\r\n\s]/.test(known.token)) {
    return { id: known.id, token: known.token };
  }
  if (!token || !snowflake(channelId)) {
    return undefined;
  }
  const listed = await discordCall(token, 'GET', `/channels/${encodeURIComponent(channelId)}/webhooks`);
  if (!Array.isArray(listed.body)) {
    return undefined;
  }
  for (const item of listed.body) {
    const hook = asHook(item);
    if (hook?.name === HOOK_NAME) {
      return { id: hook.id, token: hook.token };
    }
  }
  return undefined;
}

async function botDeleteMessage(token: string, threadId: string, messageId: string): Promise<DiscordWrite> {
  const called = await discordCall(
    token,
    'DELETE',
    `/channels/${encodeURIComponent(threadId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (called.status === 200 || called.status === 204 || called.status === 404) {
    return { ok: true };
  }
  return writeFail(called.detail || 'не удалось удалить сообщение');
}

function embedsWithDialog(
  value: unknown,
  dialog: string | null,
  platform: 1 | 2 | 3,
): { title?: string; fields: { name: string; value: string }[] }[] | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  const embeds: { title?: string; fields: { name: string; value: string }[] }[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const item = value[index];
    if (typeof item !== 'object' || item === null) {
      return undefined;
    }
    const row = item as { title?: unknown; fields?: unknown };
    const fields = index === 0 ? fieldsWithPlatform(fieldsWithDialog(row.fields, dialog), platform) : plainFields(row.fields);
    if (!fields) {
      return undefined;
    }
    const embed: { title?: string; fields: { name: string; value: string }[] } = { fields };
    if (typeof row.title === 'string') {
      embed.title = row.title;
    }
    embeds.push(embed);
  }
  return embeds;
}

function fieldsWithDialog(
  value: unknown,
  dialog: string | null,
): { name: string; value: string }[] | undefined {
  const parsed = plainFields(value);
  if (!parsed) {
    return undefined;
  }
  const want = normFieldName('dialog');
  const next = parsed.filter((field) => normFieldName(field.name) !== want);
  const text = dialog?.trim() ?? '';
  if (text) {
    next.push({ name: 'dialog', value: text });
  }
  return next;
}

function fieldsWithPlatform(
  parsed: { name: string; value: string }[] | undefined,
  platform: 1 | 2 | 3,
): { name: string; value: string }[] | undefined {
  if (!parsed) {
    return undefined;
  }
  const want = normFieldName('platform');
  const next = parsed.filter((field) => normFieldName(field.name) !== want);
  next.push({ name: 'platform', value: JSON.stringify(platform) });
  return next;
}

function embedsWithBool(
  value: unknown,
  name: string,
  boolValue: boolean,
  createIfMissing: boolean,
): { title?: string; fields: { name: string; value: string }[] }[] | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  const embeds: { title?: string; fields: { name: string; value: string }[] }[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const item = value[index];
    if (typeof item !== 'object' || item === null) {
      return undefined;
    }
    const row = item as { title?: unknown; fields?: unknown };
    const fields = index === 0 ? fieldsWithBool(row.fields, name, boolValue, createIfMissing) : plainFields(row.fields);
    if (!fields) {
      return undefined;
    }
    const embed: { title?: string; fields: { name: string; value: string }[] } = { fields };
    if (typeof row.title === 'string') {
      embed.title = row.title;
    }
    embeds.push(embed);
  }
  return embeds;
}

function embedsWithAttach(
  value: unknown,
  replyMessageId: string,
  reportId: string,
  drop = false,
): { title?: string; fields: { name: string; value: string }[] }[] | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  const embeds: { title?: string; fields: { name: string; value: string }[] }[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const item = value[index];
    if (typeof item !== 'object' || item === null) {
      return undefined;
    }
    const row = item as { title?: unknown; fields?: unknown };
    const fields = index === 0 ? fieldsWithAttach(row.fields, replyMessageId, reportId, drop) : plainFields(row.fields);
    if (!fields) {
      return undefined;
    }
    const embed: { title?: string; fields: { name: string; value: string }[] } = { fields };
    if (typeof row.title === 'string') {
      embed.title = row.title;
    }
    embeds.push(embed);
  }
  return embeds;
}

function fieldsWithAttach(
  value: unknown,
  replyMessageId: string,
  reportId: string,
  drop = false,
): { name: string; value: string }[] | undefined {
  const fields = plainFields(value);
  if (!fields) {
    return undefined;
  }
  let sawMessage = false;
  let sawReport = false;
  const next = fields.map((field) => {
    const name = normFieldName(field.name);
    if (name === 'messageid') {
      sawMessage = true;
      return {
        name: field.name,
        value: JSON.stringify(editMessageIds(field.value, replyMessageId, drop)),
      };
    }
    if (name === 'report') {
      sawReport = true;
      return {
        name: field.name,
        value: JSON.stringify(editReportIds(field.value, reportId, drop)),
      };
    }
    return field;
  });
  if (!sawMessage || !sawReport) {
    return undefined;
  }
  return next;
}

function editMessageIds(raw: string, messageId: string, drop: boolean): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    parsed = [];
  }
  const ids = Array.isArray(parsed)
    ? parsed.map((item) => textOf(item)).filter((id) => /^\d{5,}$/.test(id))
    : [];
  if (drop) {
    return ids.filter((id) => id !== messageId);
  }
  if (!ids.includes(messageId)) {
    ids.push(messageId);
  }
  return ids;
}

function editReportIds(
  raw: string,
  reportId: string,
  drop: boolean,
): Array<{ report_id: string; user_id: string; nickname: string; alias: string }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    parsed = [];
  }
  const reports: Array<{ report_id: string; user_id: string; nickname: string; alias: string }> = [];
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) {
        continue;
      }
      const row = item as {
        report_id?: unknown;
        user_id?: unknown;
        nickname?: unknown;
        alias?: unknown;
      };
      const id = textOf(row.report_id);
      if (!id) {
        continue;
      }
      reports.push({
        report_id: id,
        user_id: textOf(row.user_id),
        nickname: textOf(row.nickname),
        alias: textOf(row.alias),
      });
    }
  }
  const want = reportId.toLowerCase();
  if (drop) {
    return reports.filter((row) => row.report_id.toLowerCase() !== want);
  }
  if (!reports.some((row) => row.report_id.toLowerCase() === want)) {
    reports.push({ report_id: reportId, user_id: '', nickname: '', alias: '' });
  }
  return reports;
}

function fieldsWithBool(
  value: unknown,
  name: string,
  boolValue: boolean,
  createIfMissing: boolean,
): { name: string; value: string }[] | undefined {
  const parsed = plainFields(value);
  if (!parsed && !createIfMissing) {
    return undefined;
  }
  const fields = parsed ?? [];
  const want = normFieldName(name);
  let seen = false;
  const next = fields.map((field) => {
    if (normFieldName(field.name) !== want) {
      return field;
    }
    seen = true;
    return { name, value: JSON.stringify(boolValue) };
  });
  if (!seen) {
    if (!createIfMissing) {
      return undefined;
    }
    next.push({ name, value: JSON.stringify(boolValue) });
  }
  return next;
}

function plainFields(value: unknown): { name: string; value: string }[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const fields: { name: string; value: string }[] = [];
  for (const item of value) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const field = item as { name?: unknown; value?: unknown };
    if (typeof field.name !== 'string' || typeof field.value !== 'string') {
      continue;
    }
    fields.push({ name: field.name, value: field.value });
  }
  return fields;
}

async function discordSend(
  token: string,
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  payload?: unknown,
): Promise<Record<string, unknown> | undefined> {
  const called = await discordCall(token, method, path, payload);
  if (called.status === 204) {
    return {};
  }
  if (called.status < 200 || called.status >= 300 || !isRecord(called.body)) {
    return undefined;
  }
  return called.body;
}

interface DiscordCall {
  status: number;
  body: unknown;
  detail: string;
}

async function discordCall(
  token: string,
  method: 'GET' | 'POST' | 'DELETE' | 'PATCH',
  path: string,
  payload?: unknown,
): Promise<DiscordCall> {
  if (!token || /[\r\n]/.test(token)) {
    return { status: 0, body: undefined, detail: 'токен бота не задан' };
  }
  try {
    const response = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bot ${token}`,
        ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    if (response.status === 204) {
      return { status: 204, body: {}, detail: '' };
    }
    const text = await response.text();
    let body: unknown;
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = undefined;
      }
    }
    const detail = response.ok ? '' : callDetail(response.status, text);
    return { status: response.status, body, detail };
  } catch (error) {
    return { status: 0, body: undefined, detail: thrownDetail(error) };
  }
}

async function resolveHook(
  token: string,
  channelId: string,
  known: DiscordHook | undefined,
): Promise<{ hook?: DiscordHook; denied: boolean; detail: string }> {
  if (known && snowflake(known.id) && known.token && !/[\r\n\s]/.test(known.token)) {
    return { hook: { id: known.id, token: known.token }, denied: false, detail: '' };
  }
  const listed = await discordCall(token, 'GET', `/channels/${encodeURIComponent(channelId)}/webhooks`);
  if (listed.status === 0) {
    return { denied: false, detail: listed.detail || 'нет ответа' };
  }
  if (listed.status === 401 || listed.status === 403) {
    return { denied: true, detail: listed.detail || `HTTP ${listed.status}` };
  }
  if (Array.isArray(listed.body)) {
    for (const item of listed.body) {
      const hook = asHook(item);
      if (hook?.name === HOOK_NAME) {
        return { hook, denied: false, detail: '' };
      }
    }
  }
  const created = await discordCall(token, 'POST', `/channels/${encodeURIComponent(channelId)}/webhooks`, {
    name: HOOK_NAME,
  });
  if (created.status === 0) {
    return { denied: false, detail: created.detail || 'нет ответа' };
  }
  if (created.status === 401 || created.status === 403) {
    return { denied: true, detail: created.detail || `HTTP ${created.status}` };
  }
  const hook = asHook(created.body);
  if (!hook) {
    return { denied: false, detail: created.detail || 'вебхук не создан' };
  }
  return { hook, denied: false, detail: '' };
}

function asHook(value: unknown): (DiscordHook & { name: string }) | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const row = value as { id?: unknown; token?: unknown; name?: unknown };
  const id = snowflake(row.id);
  const token = typeof row.token === 'string' ? row.token.trim() : '';
  if (!id || !token || /[\r\n\s]/.test(token)) {
    return undefined;
  }
  return { id, token, name: typeof row.name === 'string' ? row.name : '' };
}

async function executeHook(
  hook: DiscordHook,
  content: string,
  face: DiscordFace,
  threadId: string,
  embed?: DiscordEmbed,
): Promise<{ body?: Record<string, unknown>; detail: string }> {
  const params = new URLSearchParams();
  params.set('wait', 'true');
  if (threadId) {
    params.set('thread_id', threadId);
  }
  const payload: {
    content: string;
    username: string;
    avatar_url: string;
    embeds?: { title: string; fields: DiscordEmbed['fields'] }[];
  } = {
    content,
    username: face.name,
    avatar_url: face.avatar,
  };
  if (embed) {
    payload.embeds = [{ title: embed.title, fields: embed.fields }];
  }
  try {
    const response = await fetch(
      `${API}/webhooks/${encodeURIComponent(hook.id)}/${encodeURIComponent(hook.token)}?${params.toString()}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20_000),
      },
    );
    const text = await response.text();
    if (!response.ok) {
      return { detail: callDetail(response.status, text) };
    }
    if (!text.trim()) {
      return { detail: 'пустой ответ Discord' };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      return { detail: 'ответ не JSON' };
    }
    if (!isRecord(parsed)) {
      return { detail: 'ответ не сообщение' };
    }
    return { body: parsed, detail: '' };
  } catch (error) {
    return { detail: thrownDetail(error) };
  }
}

function messageFrom(
  body: Record<string, unknown>,
  channelId: string,
  face: DiscordFace,
): PostedMessage | undefined {
  const id = snowflake(body.id);
  if (!id) {
    return undefined;
  }
  const parsed = asChip(body);
  const chip = parsed ?? talkChip(id, face, textOf(body.content), textOf(body.timestamp));
  if (chip.tone === 'talk' && !chip.release) {
    chip.name = face.name;
    chip.avatar = face.avatar;
  }
  return {
    id,
    channelId: snowflake(body.channel_id) || channelId,
    guildId: snowflake(body.guild_id),
    chip,
  };
}

function talkChip(id: string, face: DiscordFace, text: string, timestamp: string): Chip {
  return {
    id,
    title: '',
    recordId: '',
    screen: '',
    platform: '',
    profileName: '',
    profileId: '',
    profileUrl: '',
    profileAlias: '',
    mail: '',
    quote: '',
    tone: 'talk',
    threadId: '',
    replyCount: 0,
    timestamp,
    name: face.name,
    avatar: face.avatar,
    text,
    media: [],
    duplicate: false,
  };
}

function hookName(value: string): string {
  return value.replace(/[\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

function profileAvatar(id: string, hash: unknown): string {
  if (typeof hash === 'string' && /^[A-Za-z0-9_]+$/.test(hash)) {
    const ext = hash.startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${id}/${hash}.${ext}`;
  }
  let index = 0;
  try {
    index = Number((BigInt(id) >> 22n) % 6n);
  } catch {
    index = 0;
  }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

function snowflake(value: unknown): string {
  if (typeof value === 'string' && /^\d{5,}$/.test(value.trim())) {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  return '';
}

async function getMessages(
  token: string,
  channelId: string,
  params: URLSearchParams,
): Promise<{ ok: true; messages: unknown[] } | { ok: false; detail: string }> {
  if (!token || !channelId || /[\r\n]/.test(token) || /[\r\n]/.test(channelId)) {
    return { ok: false, detail: 'канал не задан' };
  }
  try {
    const response = await fetch(
      `${API}/channels/${encodeURIComponent(channelId)}/messages?${params.toString()}`,
      {
        headers: { Authorization: `Bot ${token}` },
        signal: AbortSignal.timeout(20_000),
      },
    );
    const text = await response.text();
    if (!response.ok) {
      return { ok: false, detail: httpErrorDetail(response.status, text) };
    }
    if (!text.trim()) {
      return { ok: true, messages: [] };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      return { ok: false, detail: 'ответ не JSON' };
    }
    if (!Array.isArray(parsed)) {
      return { ok: false, detail: 'ответ не список сообщений' };
    }
    return { ok: true, messages: parsed };
  } catch (error) {
    return { ok: false, detail: thrownDetail(error) };
  }
}

function httpErrorDetail(status: number, text: string): string {
  const trimmed = text.trim();
  if (trimmed) {
    try {
      const parsed = JSON.parse(trimmed) as { message?: unknown; code?: unknown };
      if (typeof parsed.message === 'string' && parsed.message.trim()) {
        const code = typeof parsed.code === 'number' && parsed.code > 0 ? ` (${parsed.code})` : '';
        return clipDetail(`${parsed.message.trim()}${code}`);
      }
    } catch {
      return clipDetail(trimmed);
    }
  }
  return status ? `HTTP ${status}` : 'нет ответа';
}

function callDetail(status: number, text: string): string {
  const message = httpErrorDetail(status, text);
  if (!status || message === `HTTP ${status}` || message.startsWith(`${status} `) || message.startsWith(`${status}:`)) {
    return message;
  }
  return clipDetail(`${status} ${message}`);
}

function thrownDetail(error: unknown): string {
  if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
    return 'время ожидания истекло';
  }
  if (error instanceof Error && error.message.trim()) {
    return clipDetail(error.message);
  }
  return 'нет ответа';
}

function clipDetail(value: string): string {
  const text = value.replace(/\s+/g, ' ').trim();
  if (text.length <= 240) {
    return text;
  }
  return `${text.slice(0, 239)}…`;
}

type DiscordWrite = { ok: true } | { ok: false; detail: string };

function writeFail(detail: string): { ok: false; detail: string } {
  const text = detail.replace(/\s+/g, ' ').trim();
  return { ok: false, detail: text || 'Discord не принял изменение' };
}

function hookMiss(resolved: { denied: boolean; detail: string }): string {
  const reason = resolved.detail.trim() || 'вебхук не найден';
  if (!resolved.denied) {
    return reason;
  }
  return `нет права управлять вебхуками — ${reason}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif']);
const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogg', 'ogv']);

interface MediaFile {
  filename: string;
  url: string;
  kind: 'image' | 'video';
  host: 'discord';
}

/** Path of a Discord media url, without the host and the expiring query. */
export function chipMediaKey(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') {
      return '';
    }
    const host = parsed.hostname.toLowerCase();
    const discord =
      host === 'discordapp.com' ||
      host.endsWith('.discordapp.com') ||
      host === 'discordapp.net' ||
      host.endsWith('.discordapp.net');
    return discord ? parsed.pathname : '';
  } catch {
    return '';
  }
}

/** File name Discord stored in the url path. */
export function chipFileName(url: string, kind: 'image' | 'video'): string {
  let base = '';
  try {
    base = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '');
  } catch {
    base = '';
  }
  base = base.replace(/[\r\n\\/]/g, '').replace(/"/g, '').trim();
  if (!base || base === '.' || base === '..') {
    return kind === 'video' ? 'video.mp4' : 'image.png';
  }
  return base.length > 120 ? base.slice(-120) : base;
}

/**
 * Re-reads the chip message and downloads the pictures and videos whose keys are requested.
 * Stored panel urls expire, so only the fresh message urls are fetched.
 */
export async function readChipFiles(
  token: string,
  channelId: string,
  messageId: string,
  urls: string[],
): Promise<ChipFile[]> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return [];
  }
  const wanted = new Set<string>();
  for (const url of urls) {
    const key = chipMediaKey(url);
    if (key) {
      wanted.add(key);
    }
  }
  if (wanted.size === 0) {
    return [];
  }
  const body = await discordSend(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (!body) {
    return [];
  }
  const files: ChipFile[] = [];
  const names = new Set<string>();
  for (const item of chipMedia(body.embeds, body.attachments)) {
    const key = chipMediaKey(item.url);
    if (!key || !wanted.has(key)) {
      continue;
    }
    wanted.delete(key);
    const bytes = await downloadFile(item.url);
    if (!bytes) {
      continue;
    }
    files.push({
      key,
      name: uniqueChipFileName(chipFileName(item.url, item.kind), names),
      bytes,
      kind: item.kind,
    });
  }
  return files;
}

function uniqueChipFileName(name: string, used: Set<string>): string {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let index = 2;
  let next = `${stem}-${index}${ext}`;
  while (used.has(next)) {
    index += 1;
    next = `${stem}-${index}${ext}`;
  }
  used.add(next);
  return next;
}

function chipMedia(embeds: unknown, attachments: unknown): ChipMedia[] {
  const files = mediaFiles(attachments);
  const byName = new Map<string, MediaFile>();
  for (const file of files) {
    const name = file.filename.trim();
    if (name && !byName.has(name)) {
      byName.set(name, file);
    }
  }
  const seen = new Set<string>();
  const media: ChipMedia[] = [];
  const push = (item: ChipMedia): void => {
    if (seen.has(item.url)) {
      return;
    }
    seen.add(item.url);
    media.push(item);
  };
  if (Array.isArray(embeds)) {
    for (const embed of embeds) {
      if (!isRecord(embed)) {
        continue;
      }
      const poster = discordPoster(embed.thumbnail, byName);
      const image = resolveMediaRef(mediaUrlOf(embed.image), byName);
      if (image) {
        push({ url: image.url, kind: 'image', poster: '', host: image.host });
      }
      const video = resolveMediaRef(mediaUrlOf(embed.video), byName);
      if (video) {
        push({
          url: video.url,
          kind: 'video',
          poster: video.host === 'discord' ? poster : '',
          host: video.host,
        });
      }
    }
  }
  for (const file of files) {
    push({ url: file.url, kind: file.kind, poster: '', host: file.host });
  }
  return media;
}

function mediaFiles(value: unknown): MediaFile[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const files: MediaFile[] = [];
  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }
    const url = httpsMediaUrl(item.url);
    if (!url) {
      continue;
    }
    const host = mediaHost(url);
    if (!host) {
      continue;
    }
    const filename = typeof item.filename === 'string' ? item.filename : '';
    const contentType = typeof item.content_type === 'string' ? item.content_type : '';
    const kind = mediaKind(contentType, filename || url);
    if (!kind) {
      continue;
    }
    files.push({ filename, url, kind, host });
  }
  return files;
}

function mediaUrlOf(value: unknown): string {
  if (!isRecord(value)) {
    return '';
  }
  return typeof value.url === 'string' ? value.url.trim() : '';
}

function resolveMediaRef(
  raw: string,
  files: Map<string, MediaFile>,
): { url: string; host: 'discord' } | undefined {
  const direct = httpsMediaUrl(raw);
  if (direct) {
    const host = mediaHost(direct);
    return host ? { url: direct, host } : undefined;
  }
  const name = attachmentName(raw);
  if (!name) {
    return undefined;
  }
  const file = files.get(name);
  return file ? { url: file.url, host: file.host } : undefined;
}

function discordPoster(value: unknown, files: Map<string, MediaFile>): string {
  const resolved = resolveMediaRef(mediaUrlOf(value), files);
  return resolved && resolved.host === 'discord' ? resolved.url : '';
}

function attachmentName(url: string): string {
  const match = /^attachment:\/\/(\S+)$/.exec(url.trim());
  if (!match) {
    return '';
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function httpsMediaUrl(value: unknown): string {
  return typeof value === 'string' && /^https:\/\/\S+$/.test(value.trim()) ? value.trim() : '';
}

function mediaHost(url: string): 'discord' | '' {
  let hostname = '';
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
  if (hostname === 'discordapp.com' || hostname.endsWith('.discordapp.com')) {
    return 'discord';
  }
  if (hostname === 'discordapp.net' || hostname.endsWith('.discordapp.net')) {
    return 'discord';
  }
  return '';
}

function mediaKind(contentType: string, name: string): 'image' | 'video' | '' {
  const type = contentType.toLowerCase().split(';')[0].trim();
  if (type.startsWith('image/')) {
    return 'image';
  }
  if (type.startsWith('video/')) {
    return 'video';
  }
  const ext = mediaExtension(name);
  if (IMAGE_EXT.has(ext)) {
    return 'image';
  }
  if (VIDEO_EXT.has(ext)) {
    return 'video';
  }
  return '';
}

function mediaExtension(name: string): string {
  const path = name.split(/[?#]/)[0] ?? '';
  const base = path.split(/[/\\]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot < 0 || dot === base.length - 1) {
    return '';
  }
  return base.slice(dot + 1).toLowerCase();
}

function asChip(value: unknown): Chip | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const row = value as {
    id?: unknown;
    timestamp?: unknown;
    content?: unknown;
    embeds?: unknown;
    attachments?: unknown;
    thread?: unknown;
    webhook_id?: unknown;
    author?: unknown;
  };
  if (typeof row.id !== 'string' || row.id.length === 0) {
    return undefined;
  }
  const id = row.id;
  const embed = firstEmbed(row.embeds);
  const title = textOf(embed?.title);
  const thread = threadOf(row.thread);
  const timestamp = typeof row.timestamp === 'string' ? row.timestamp : '';
  if (title === RELEASE_TITLE) {
    return releaseChip({ ...row, id });
  }
  if (title === ERROR_TITLE || title === IDEA_TITLE) {
    const profile = profileFrom(row.embeds, textOf(row.content));
    return {
      id: row.id,
      title,
      recordId: recordIdOf(embed?.fields),
      screen: fieldValue(embed?.fields, 'Экран'),
      platform: platformOf(embed),
      profileName: profile.name,
      profileId: profile.id,
      profileUrl: profile.url,
      profileAlias: profile.alias,
      mail: fieldValue(embed?.fields, 'Почта для ответа'),
      quote: quoteAfter(textOf(embed?.description)),
      tone: title === IDEA_TITLE ? 'idea' : 'error',
      threadId: thread.id,
      replyCount: thread.replyCount,
      timestamp,
      name: '',
      avatar: '',
      text: '',
      media: chipMedia(row.embeds, row.attachments),
      duplicate: false,
    };
  }
  const reply = asReply(value);
  if (!reply) {
    return undefined;
  }
  const profile = profileFrom(row.embeds, textOf(row.content));
  return {
    id: reply.id,
    title: '',
    recordId: '',
    screen: '',
    platform: '',
    profileName: profile.name,
    profileId: profile.id,
    profileUrl: profile.url,
    profileAlias: profile.alias,
    mail: '',
    quote: '',
    tone: 'talk',
    threadId: thread.id,
    replyCount: thread.replyCount,
    timestamp: reply.timestamp,
    name: reply.name,
    avatar: reply.avatar,
    text: reply.text,
    media: [],
    duplicate: false,
  };
}

function releaseChip(row: {
  id: string;
  timestamp?: unknown;
  content?: unknown;
  embeds?: unknown;
  thread?: unknown;
  webhook_id?: unknown;
  author?: unknown;
}): Chip {
  const fields = firstEmbed(row.embeds)?.fields;
  const ownerName = ownerNameOf(parsedField(fields, 'Owner'));
  const author = authorOf(row.author);
  const faceName = author.name !== '—' ? author.name : '';
  const webhook = Boolean(snowflake(row.webhook_id)) && faceName.length > 0;
  const thread = threadOf(row.thread);
  return {
    id: row.id,
    title: RELEASE_TITLE,
    recordId: '',
    screen: '',
    platform: '',
    profileName: '',
    profileId: '',
    profileUrl: '',
    profileAlias: '',
    mail: '',
    quote: '',
    tone: 'talk',
    threadId: thread.id,
    replyCount: thread.replyCount,
    timestamp: typeof row.timestamp === 'string' ? row.timestamp : '',
    name: webhook ? faceName : ownerName,
    avatar: webhook ? author.avatar : '',
    text: typeof row.content === 'string' ? row.content : '',
    media: [],
    duplicate: false,
    release: {
      n: releaseNumberOf(parsedField(fields, 'n')),
      ownerName,
      categories: categoriesOf(parsedField(fields, 'category')),
      reports: releaseReportsOf(parsedField(fields, 'Report')),
      webhook,
      dialog: fieldValue(fields, 'dialog'),
      fixId: releaseNumberOf(parsedField(fields, 'fix_id')),
      enabled: enabledOf(parsedField(fields, 'enabled')),
      release: enabledOf(parsedField(fields, 'release')),
      thanks: enabledOf(parsedField(fields, 'thanks')),
      platform: fixPlatformOf(parsedField(fields, 'platform')),
    },
  };
}

function parsedField(fields: unknown, name: string): unknown {
  const raw = fieldByNames(fields, [name]);
  if (!raw) {
    return undefined;
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function ownerNameOf(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return '';
  }
  return textOf((value as { nickname?: unknown }).nickname);
}

function categoriesOf(value: unknown): Array<'error' | 'idea' | 'talk'> {
  if (!Array.isArray(value)) {
    return [];
  }
  const categories: Array<'error' | 'idea' | 'talk'> = [];
  const seen = new Set<string>();
  for (const item of value) {
    if ((item !== 'error' && item !== 'idea' && item !== 'talk') || seen.has(item)) {
      continue;
    }
    seen.add(item);
    categories.push(item);
  }
  return categories;
}

function releaseReportsOf(value: unknown): ReleaseReport[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const reports: ReleaseReport[] = [];
  for (const item of value) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const row = item as { report_id?: unknown; nickname?: unknown };
    const reportId = textOf(row.report_id);
    if (!reportId) {
      continue;
    }
    reports.push({ reportId, nickname: textOf(row.nickname) });
  }
  return reports;
}

function releaseNumberOf(value: unknown): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 0;
  if (!Number.isInteger(parsed) || parsed < 1) {
    return 0;
  }
  return parsed;
}

function enabledOf(value: unknown): boolean | null {
  return value === true || value === false ? value : null;
}

function fixPlatformOf(value: unknown): 1 | 2 | 3 {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && /^[123]$/.test(value) ? Number(value) : 0;
  if (parsed === 1 || parsed === 2 || parsed === 3) {
    return parsed;
  }
  return 3;
}

function messageId(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return '';
  }
  const id = (value as { id?: unknown }).id;
  return typeof id === 'string' ? id : '';
}

function pageLimit(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return PAGE;
  }
  return Math.min(100, Math.max(1, Math.floor(value)));
}

function snowflakeEdges(body: unknown[]): { oldestId: string; newestId: string } {
  let oldestId = '';
  let newestId = '';
  for (const row of body) {
    const id = messageId(row);
    if (!id) {
      continue;
    }
    if (!oldestId || snowflakeNewer(oldestId, id) === oldestId) {
      oldestId = id;
    }
    newestId = snowflakeNewer(newestId, id);
  }
  return { oldestId, newestId };
}

function snowflakeNewer(left: string, right: string): string {
  if (!left) {
    return right;
  }
  if (!right) {
    return left;
  }
  try {
    return BigInt(left) > BigInt(right) ? left : right;
  } catch {
    return left > right ? left : right;
  }
}

function asReply(value: unknown): TimedReply | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const row = value as {
    id?: unknown;
    type?: unknown;
    content?: unknown;
    timestamp?: unknown;
    author?: unknown;
  };
  if (typeof row.id !== 'string' || row.id.length === 0) {
    return undefined;
  }
  if (typeof row.type === 'number' && !USER_TYPES.has(row.type)) {
    return undefined;
  }
  if (typeof row.type !== 'number') {
    return undefined;
  }
  const author = authorOf(row.author);
  return {
    id: row.id,
    name: author.name,
    avatar: author.avatar,
    text: typeof row.content === 'string' ? row.content : '',
    timestamp: typeof row.timestamp === 'string' ? row.timestamp : '',
  };
}

function firstEmbed(
  value: unknown,
): { title?: unknown; description?: unknown; fields?: unknown } | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  const embed = value[0];
  if (typeof embed !== 'object' || embed === null) {
    return undefined;
  }
  return embed as { title?: unknown; description?: unknown; fields?: unknown };
}

function textOf(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function fieldValue(fields: unknown, name: string): string {
  return fieldByNames(fields, [name]);
}

function platformOf(
  embed: { description?: unknown; fields?: unknown } | undefined,
): '' | 'android' | 'ios' {
  const app = filledField(embed?.fields, ['Приложение']);
  const fromApp = platformKind((app.split('\n')[0] ?? '').trim());
  if (fromApp) {
    return fromApp;
  }
  const head = textOf(embed?.description).split('>>>')[0] ?? '';
  const raw =
    filledField(embed?.fields, ['Платформа', 'Platform', 'OS']) ||
    labeledValue(head, 'платформа') ||
    labeledValue(head, 'platform');
  return platformKind(raw);
}

function platformKind(value: string): '' | 'android' | 'ios' {
  const text = value.trim().replace(/[*_`]/g, '').trim().toLowerCase();
  if (text === 'android') {
    return 'android';
  }
  if (text === 'ios') {
    return 'ios';
  }
  return '';
}

function recordIdOf(fields: unknown): string {
  const direct = fieldByNames(fields, ['ID']).trim();
  if (direct && direct !== '—') {
    const fromDirect = uuidIn(direct) || direct;
    if (fromDirect) {
      return fromDirect;
    }
  }
  return uuidIn(fieldByNames(fields, ['Отчёт', 'Отчет', 'Report']));
}

function uuidIn(value: string): string {
  if (!value.trim()) {
    return '';
  }
  const text = decodeUriBits(value);
  const fromFilter = /report_id\s*:\s*eq\.?\s*:?\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(
    text,
  );
  if (fromFilter?.[1]) {
    return fromFilter[1].toLowerCase();
  }
  const any = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(text);
  return any?.[1] ? any[1].toLowerCase() : '';
}

function decodeUriBits(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

function fieldByNames(fields: unknown, names: string[]): string {
  if (!Array.isArray(fields)) {
    return '';
  }
  const want = new Set(names.map(normFieldName));
  for (const field of fields) {
    const row = fieldRow(field);
    if (!row || !want.has(row.name)) {
      continue;
    }
    return row.value;
  }
  return '';
}

function fieldRow(field: unknown): { name: string; value: string } | undefined {
  if (typeof field !== 'object' || field === null) {
    return undefined;
  }
  const row = field as { name?: unknown; value?: unknown };
  if (typeof row.name !== 'string') {
    return undefined;
  }
  const value = scalar(row.value);
  if (!value) {
    return undefined;
  }
  return { name: normFieldName(row.name), value };
}

function scalar(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '';
}

function normFieldName(value: string): string {
  return value.trim().toLowerCase().replace(/_/g, ' ').replace(/\s+/g, ' ');
}

function profileFrom(embeds: unknown, content: string): {
  name: string;
  id: string;
  url: string;
  alias: string;
} {
  const parts: { description?: unknown; fields?: unknown }[] = [];
  if (Array.isArray(embeds)) {
    for (const item of embeds) {
      if (typeof item === 'object' && item !== null) {
        parts.push(item as { description?: unknown; fields?: unknown });
      }
    }
  }
  if (content.trim()) {
    parts.push({ description: content });
  }
  let url = '';
  let alias = '';
  for (const part of parts) {
    const profile = profileOf(part);
    if (!url && profile.url) {
      url = profile.url;
    }
    if (!alias && profile.alias) {
      alias = profile.alias;
    }
    if (profile.id && profile.name) {
      return {
        name: profile.name,
        id: profile.id,
        url: profile.url || url,
        alias: profile.alias || alias,
      };
    }
  }
  return { name: '', id: '', url: '', alias: '' };
}

function profileOf(embed: { description?: unknown; fields?: unknown } | undefined): {
  name: string;
  id: string;
  url: string;
  alias: string;
} {
  const fields = embed?.fields;
  const lines = [textOf(embed?.description), ...fieldTexts(fields)].join('\n');
  const packed = profilePacked(lines);
  const name =
    filledField(fields, ['profile_name', 'Имя профиля', 'Профиль']) ||
    labeledValue(lines, 'profile_name') ||
    labeledValue(lines, 'имя профиля') ||
    packed.name;
  const id =
    filledField(fields, ['id_profile', 'id profile', 'ID профиля', 'ID пользователя']) ||
    labeledValue(lines, 'id_profile') ||
    labeledValue(lines, 'id профиля') ||
    labeledValue(lines, 'id пользователя') ||
    packed.id;
  const url =
    httpUrl(filledField(fields, ['profile_url', 'Ссылка на профиль', 'profile link'])) ||
    httpUrl(labeledValue(lines, 'profile_url')) ||
    httpUrl(labeledValue(lines, 'ссылка на профиль')) ||
    httpUrl(packed.url);
  const alias =
    filledField(fields, ['profile_alias', 'alias']) ||
    labeledValue(lines, 'profile_alias') ||
    packed.alias;
  if (!name || !id) {
    return { name: '', id: '', url: '', alias: '' };
  }
  return { name, id, url, alias };
}

function profilePacked(text: string): { name: string; id: string; url: string; alias: string } {
  const empty = { name: '', id: '', url: '', alias: '' };
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) {
    return empty;
  }
  try {
    const parsed = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
    const id = present(scalar(parsed.id_profile));
    const name = present(scalar(parsed.profile_name));
    if (!id || !name) {
      return empty;
    }
    return {
      id,
      name,
      url: present(scalar(parsed.profile_url)),
      alias: present(scalar(parsed.profile_alias)),
    };
  } catch {
    return empty;
  }
}

function labeledValue(text: string, key: string): string {
  const name = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp('(?:^|[\\s,{])' + name + '\\s*[:=]\\s*["\']?([^\\n,"\'{}]+)', 'i').exec(text);
  return present(match?.[1] || '');
}

function present(value: string): string {
  const text = value.trim().replace(/[,\s]+$/, '');
  return !text || text === '—' ? '' : text;
}

function filledField(fields: unknown, names: string[]): string {
  for (const name of names) {
    const value = fieldByNames(fields, [name]);
    if (value && value !== '—') {
      return value;
    }
  }
  return '';
}

function httpUrl(value: string): string {
  const match = value.trim().match(/https?:\/\/[^\s<>)"']+/i);
  if (!match) {
    return '';
  }
  return match[0].replace(/[.,;]+$/, '');
}

function fieldTexts(fields: unknown): string[] {
  if (!Array.isArray(fields)) {
    return [];
  }
  const out: string[] = [];
  for (const field of fields) {
    if (typeof field !== 'object' || field === null) {
      continue;
    }
    const row = field as { value?: unknown };
    if (typeof row.value === 'string' && row.value.trim()) {
      out.push(row.value);
    }
  }
  return out;
}

function metaLine(text: string, re: RegExp): string {
  const match = re.exec(text);
  return match ? (match[1] || '').trim() : '';
}

function quoteAfter(description: string): string {
  const at = description.indexOf('>>>');
  if (at < 0) {
    return '';
  }
  return description.slice(at + 3).trim();
}

function threadOf(value: unknown): { id: string; replyCount: number } {
  if (typeof value !== 'object' || value === null) {
    return { id: '', replyCount: 0 };
  }
  const thread = value as { id?: unknown; message_count?: unknown };
  const id = typeof thread.id === 'string' ? thread.id : '';
  const count = thread.message_count;
  if (!id || typeof count !== 'number' || !Number.isFinite(count) || count <= 0) {
    return { id, replyCount: 0 };
  }
  return { id, replyCount: Math.floor(count) };
}

function authorOf(value: unknown): { name: string; avatar: string } {
  if (typeof value !== 'object' || value === null) {
    return { name: '—', avatar: '' };
  }
  const author = value as {
    id?: unknown;
    username?: unknown;
    global_name?: unknown;
    avatar?: unknown;
  };
  const globalName = textOf(author.global_name);
  const username = textOf(author.username);
  return {
    name: globalName || username || '—',
    avatar: avatarUrl(author.id, author.avatar),
  };
}

function avatarUrl(id: unknown, hash: unknown): string {
  if (typeof id !== 'string' || typeof hash !== 'string') {
    return '';
  }
  if (!/^\d{5,}$/.test(id) || !/^[A-Za-z0-9_]+$/.test(hash)) {
    return '';
  }
  return `https://cdn.discordapp.com/avatars/${id}/${hash}.png`;
}

function byTimeThenId(left: { timestamp: string; id: string }, right: { timestamp: string; id: string }): number {
  if (left.timestamp && right.timestamp && left.timestamp !== right.timestamp) {
    return left.timestamp < right.timestamp ? -1 : 1;
  }
  if (left.id === right.id) {
    return 0;
  }
  return left.id < right.id ? -1 : 1;
}

function stripTime<T extends { timestamp: string }>(row: T): Omit<T, 'timestamp'> {
  const { timestamp: _timestamp, ...rest } = row;
  return rest;
}
