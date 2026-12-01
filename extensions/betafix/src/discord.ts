const API = 'https://discord.com/api/v10';
export const PAGE = 10;
const THREAD_INITIAL = 3;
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
}

export interface DiscordEmbed {
  title: string;
  fields: { name: string; value: string }[];
}

export interface Chip {
  id: string;
  title: string;
  recordId: string;
  screen: string;
  profileName: string;
  profileId: string;
  profileUrl: string;
  mail: string;
  quote: string;
  tone: 'error' | 'idea' | 'talk';
  threadId: string;
  replyCount: number;
  timestamp: string;
  name: string;
  avatar: string;
  text: string;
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
): Promise<{ ok: true; page: MessagePage } | { ok: false }> {
  const limit = pageLimit(cursor?.limit);
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (cursor?.before) {
    params.set('before', cursor.before);
  } else if (cursor?.after) {
    params.set('after', cursor.after);
  }
  const body = await getMessages(token, channelId, params);
  if (!body) {
    return { ok: false };
  }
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
): Promise<{ ok: true; page: ThreadPage } | { ok: false }> {
  const pageSize = before ? THREAD_PAGE : THREAD_INITIAL;
  const params = new URLSearchParams();
  params.set('limit', String(pageSize + 1));
  if (before) {
    params.set('before', before);
  }
  const body = await getMessages(token, threadId, params);
  if (!body) {
    return { ok: false };
  }
  const replies = body
    .map(asReply)
    .filter((reply): reply is TimedReply => reply !== undefined)
    .sort(byTimeThenId);
  const hasMore = replies.length > pageSize;
  const shown = hasMore ? replies.slice(replies.length - pageSize) : replies;
  return { ok: true, page: { replies: shown.map(stripTime), hasMore } };
}

/** Newest release number already stored in the channel. 0 when the channel has none. */
export async function latestReleaseNumber(token: string, channelId: string): Promise<number | undefined> {
  let before = '';
  for (;;) {
    const page = await listMessages(token, channelId, before ? { before, limit: 100 } : { limit: 100 });
    if (!page.ok) {
      return undefined;
    }
    const chips = page.page.chips;
    for (let index = chips.length - 1; index >= 0; index -= 1) {
      const n = chips[index].release?.n ?? 0;
      if (n >= 1) {
        return n;
      }
    }
    if (!page.page.hasMore || !page.page.oldestId || page.page.oldestId === before) {
      return 0;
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
}): DiscordEmbed {
  return {
    title: RELEASE_TITLE,
    fields: [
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
    ],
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

export async function loadDiscordFace(token: string, userId: string): Promise<DiscordFace | undefined> {
  const id = snowflake(userId);
  if (!id) {
    return undefined;
  }
  const body = await discordSend(token, 'GET', `/users/${encodeURIComponent(id)}`);
  if (!body) {
    return undefined;
  }
  const name = hookName(textOf(body.global_name) || textOf(body.username));
  if (!name) {
    return undefined;
  }
  return { id, name, avatar: profileAvatar(id, body.avatar) };
}

export async function postAsFace(
  token: string,
  channelId: string,
  content: string,
  face: DiscordFace,
  known: DiscordHook | undefined,
  threadId = '',
  embed?: DiscordEmbed,
): Promise<{ ok: true; message: PostedMessage; hook: DiscordHook } | { ok: false; denied: boolean }> {
  const text = content.replace(/\r\n/g, '\n');
  const channel = snowflake(channelId);
  const thread = snowflake(threadId);
  if (!text.trim() || !channel || !face.name || !/^https:\/\/\S+$/.test(face.avatar)) {
    return { ok: false, denied: false };
  }
  let resolved = await resolveHook(token, channel, known);
  if (!resolved.hook) {
    return { ok: false, denied: resolved.denied };
  }
  let body = await executeHook(resolved.hook, text, face, thread, embed);
  if (!body) {
    resolved = await resolveHook(token, channel, undefined);
    if (!resolved.hook) {
      return { ok: false, denied: resolved.denied };
    }
    body = await executeHook(resolved.hook, text, face, thread, embed);
  }
  if (!body) {
    return { ok: false, denied: false };
  }
  const message = messageFrom(body, channel, face);
  if (!message) {
    return { ok: false, denied: false };
  }
  return { ok: true, message, hook: resolved.hook };
}

export async function postMessage(
  token: string,
  channelId: string,
  content: string,
  embed?: DiscordEmbed,
): Promise<{ ok: true; message: PostedMessage } | { ok: false }> {
  const text = content.replace(/\r\n/g, '\n');
  if (!text.trim() || !snowflake(channelId)) {
    return { ok: false };
  }
  const payload: { content: string; embeds?: { title: string; fields: DiscordEmbed['fields'] }[] } = {
    content: text,
  };
  if (embed) {
    payload.embeds = [{ title: embed.title, fields: embed.fields }];
  }
  const body = await discordSend(
    token,
    'POST',
    `/channels/${encodeURIComponent(channelId)}/messages`,
    payload,
  );
  if (!body) {
    return { ok: false };
  }
  const id = snowflake(body.id);
  if (!id) {
    return { ok: false };
  }
  return {
    ok: true,
    message: {
      id,
      channelId: snowflake(body.channel_id) || channelId,
      guildId: snowflake(body.guild_id),
      chip: asChip(body),
    },
  };
}

export async function startThread(
  token: string,
  channelId: string,
  messageId: string,
  name: string,
): Promise<{ ok: true; threadId: string } | { ok: false }> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return { ok: false };
  }
  const title = name.replace(/[\r\n]/g, ' ').trim().slice(0, 100) || 'Сообщение';
  const body = await discordSend(
    token,
    'POST',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}/threads`,
    { name: title, auto_archive_duration: 1440 },
  );
  const threadId = body ? snowflake(body.id) : '';
  if (!threadId) {
    return { ok: false };
  }
  await deleteThreadCreated(token, channelId, threadId);
  return { ok: true, threadId };
}

async function deleteThreadCreated(token: string, channelId: string, threadId: string): Promise<void> {
  const params = new URLSearchParams();
  params.set('limit', '10');
  const body = await getMessages(token, channelId, params);
  if (!body) {
    return;
  }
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

export async function messageThreadId(
  token: string,
  channelId: string,
  messageId: string,
): Promise<string> {
  if (!snowflake(channelId) || !snowflake(messageId)) {
    return '';
  }
  const body = await discordSend(
    token,
    'GET',
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
  );
  if (!body || typeof body.thread !== 'object' || body.thread === null) {
    return '';
  }
  return snowflake((body.thread as { id?: unknown }).id);
}

export async function channelGuildId(token: string, channelId: string): Promise<string> {
  if (!snowflake(channelId)) {
    return '';
  }
  const body = await discordSend(token, 'GET', `/channels/${encodeURIComponent(channelId)}`);
  return body ? snowflake(body.guild_id) : '';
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

async function discordSend(
  token: string,
  method: 'GET' | 'POST',
  path: string,
  payload?: unknown,
): Promise<Record<string, unknown> | undefined> {
  const called = await discordCall(token, method, path, payload);
  if (!called || called.status === 204) {
    return called ? {} : undefined;
  }
  if (called.status < 200 || called.status >= 300) {
    return undefined;
  }
  if (typeof called.body !== 'object' || called.body === null || Array.isArray(called.body)) {
    return undefined;
  }
  return called.body as Record<string, unknown>;
}

async function discordCall(
  token: string,
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  payload?: unknown,
): Promise<{ status: number; body: unknown } | undefined> {
  if (!token || /[\r\n]/.test(token)) {
    return undefined;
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
      return { status: 204, body: {} };
    }
    const text = await response.text();
    if (!text) {
      return { status: response.status, body: undefined };
    }
    try {
      return { status: response.status, body: JSON.parse(text) as unknown };
    } catch {
      return { status: response.status, body: undefined };
    }
  } catch {
    return undefined;
  }
}

async function resolveHook(
  token: string,
  channelId: string,
  known: DiscordHook | undefined,
): Promise<{ hook?: DiscordHook; denied: boolean }> {
  if (known && snowflake(known.id) && known.token && !/[\r\n\s]/.test(known.token)) {
    return { hook: { id: known.id, token: known.token }, denied: false };
  }
  const listed = await discordCall(token, 'GET', `/channels/${encodeURIComponent(channelId)}/webhooks`);
  if (!listed) {
    return { denied: false };
  }
  if (listed.status === 401 || listed.status === 403) {
    return { denied: true };
  }
  if (Array.isArray(listed.body)) {
    for (const item of listed.body) {
      const hook = asHook(item);
      if (hook?.name === HOOK_NAME) {
        return { hook, denied: false };
      }
    }
  }
  const created = await discordCall(token, 'POST', `/channels/${encodeURIComponent(channelId)}/webhooks`, {
    name: HOOK_NAME,
  });
  if (!created) {
    return { denied: false };
  }
  if (created.status === 401 || created.status === 403) {
    return { denied: true };
  }
  const hook = asHook(created.body);
  return hook ? { hook, denied: false } : { denied: false };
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
): Promise<Record<string, unknown> | undefined> {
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
    if (!response.ok) {
      return undefined;
    }
    const body: unknown = await response.json();
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return undefined;
    }
    return body as Record<string, unknown>;
  } catch {
    return undefined;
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
    profileName: '',
    profileId: '',
    profileUrl: '',
    mail: '',
    quote: '',
    tone: 'talk',
    threadId: '',
    replyCount: 0,
    timestamp,
    name: face.name,
    avatar: face.avatar,
    text,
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
): Promise<unknown[] | undefined> {
  if (!token || !channelId || /[\r\n]/.test(token) || /[\r\n]/.test(channelId)) {
    return undefined;
  }
  try {
    const response = await fetch(
      `${API}/channels/${encodeURIComponent(channelId)}/messages?${params.toString()}`,
      {
        headers: { Authorization: `Bot ${token}` },
        signal: AbortSignal.timeout(20_000),
      },
    );
    if (!response.ok) {
      return undefined;
    }
    const body: unknown = await response.json();
    return Array.isArray(body) ? body : undefined;
  } catch {
    return undefined;
  }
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
    const profile = profileOf(embed);
    return {
      id: row.id,
      title,
      recordId: recordIdOf(embed?.fields),
      screen: fieldValue(embed?.fields, 'Экран'),
      profileName: profile.name,
      profileId: profile.id,
      profileUrl: profile.url,
      mail: fieldValue(embed?.fields, 'Почта для ответа'),
      quote: quoteAfter(textOf(embed?.description)),
      tone: title === IDEA_TITLE ? 'idea' : 'error',
      threadId: thread.id,
      replyCount: thread.replyCount,
      timestamp,
      name: '',
      avatar: '',
      text: '',
    };
  }
  const reply = asReply(value);
  if (!reply) {
    return undefined;
  }
  return {
    id: reply.id,
    title: '',
    recordId: '',
    screen: '',
    profileName: '',
    profileId: '',
    profileUrl: '',
    mail: '',
    quote: '',
    tone: 'talk',
    threadId: thread.id,
    replyCount: thread.replyCount,
    timestamp: reply.timestamp,
    name: reply.name,
    avatar: reply.avatar,
    text: reply.text,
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
    profileName: '',
    profileId: '',
    profileUrl: '',
    mail: '',
    quote: '',
    tone: 'talk',
    threadId: thread.id,
    replyCount: thread.replyCount,
    timestamp: typeof row.timestamp === 'string' ? row.timestamp : '',
    name: webhook ? faceName : ownerName,
    avatar: webhook ? author.avatar : '',
    text: typeof row.content === 'string' ? row.content : '',
    release: {
      n: releaseNumberOf(parsedField(fields, 'n')),
      ownerName,
      categories: categoriesOf(parsedField(fields, 'category')),
      reports: releaseReportsOf(parsedField(fields, 'Report')),
      webhook,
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
    if (typeof field !== 'object' || field === null) {
      continue;
    }
    const row = field as { name?: unknown; value?: unknown };
    if (typeof row.name !== 'string' || typeof row.value !== 'string') {
      continue;
    }
    if (want.has(normFieldName(row.name))) {
      return row.value.trim();
    }
  }
  return '';
}

function normFieldName(value: string): string {
  return value.trim().toLowerCase().replace(/_/g, ' ').replace(/\s+/g, ' ');
}

function profileOf(embed: { description?: unknown; fields?: unknown } | undefined): {
  name: string;
  id: string;
  url: string;
} {
  const fields = embed?.fields;
  let name = fieldByNames(fields, ['Имя профиля', 'profile_name', 'Профиль']);
  let id = fieldByNames(fields, ['id_profile', 'id profile', 'ID профиля']);
  const lines = [textOf(embed?.description), ...fieldTexts(fields)].join('\n');
  if (!name || !id) {
    name = name || metaLine(lines, /^profile_name:\s*(.*)$/im) || metaLine(lines, /^имя профиля:\s*(.*)$/im);
    id = id || metaLine(lines, /^id_profile:\s*(.*)$/im);
  }
  const url =
    httpUrl(fieldByNames(fields, ['Ссылка на профиль', 'profile_url', 'profile link'])) ||
    httpUrl(metaLine(lines, /^profile_url:\s*(.*)$/im)) ||
    httpUrl(metaLine(lines, /^ссылка на профиль:\s*(.*)$/im));
  if (!name || name === '—' || !id || id === '—') {
    return { name: '', id: '', url: '' };
  }
  return { name, id, url };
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
