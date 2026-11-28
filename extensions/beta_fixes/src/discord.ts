const API = 'https://discord.com/api/v10';
const PAGE = 10;
const THREAD_INITIAL = 3;
const THREAD_PAGE = 5;
const USER_TYPES = new Set([0, 19, 20, 23]);

export interface Chip {
  id: string;
  title: string;
  screen: string;
  mail: string;
  quote: string;
  tone: 'error' | 'idea';
  threadId: string;
  replyCount: number;
  timestamp: string;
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
  before?: string,
): Promise<{ ok: true; page: MessagePage } | { ok: false }> {
  const params = new URLSearchParams();
  params.set('limit', String(PAGE));
  if (before) {
    params.set('before', before);
  }
  const body = await getMessages(token, channelId, params);
  if (!body) {
    return { ok: false };
  }
  const chips = body
    .map(asChip)
    .filter((chip): chip is Chip => chip !== undefined)
    .sort(byTimeThenId);
  return { ok: true, page: { chips, hasMore: body.length === PAGE } };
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
    embeds?: unknown;
    thread?: unknown;
  };
  if (typeof row.id !== 'string' || row.id.length === 0) {
    return undefined;
  }
  const embed = firstEmbed(row.embeds);
  const title = textOf(embed?.title);
  const thread = threadOf(row.thread);
  return {
    id: row.id,
    title: title || 'пусто',
    screen: fieldValue(embed?.fields, 'Экран'),
    mail: fieldValue(embed?.fields, 'Почта для ответа'),
    quote: quoteAfter(textOf(embed?.description)),
    tone: title === 'Предложение по бете' ? 'idea' : 'error',
    threadId: thread.id,
    replyCount: thread.replyCount,
    timestamp: typeof row.timestamp === 'string' ? row.timestamp : '',
  };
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
  if (!Array.isArray(fields)) {
    return '';
  }
  for (const field of fields) {
    if (typeof field !== 'object' || field === null) {
      continue;
    }
    const row = field as { name?: unknown; value?: unknown };
    if (row.name === name && typeof row.value === 'string') {
      return row.value.trim();
    }
  }
  return '';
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
