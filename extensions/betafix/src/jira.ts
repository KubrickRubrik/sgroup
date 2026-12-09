/** Atlassian account mail. Anyone who can read SecretStorage on this machine can create issues as this user. */
export const JIRA_EMAIL = 'betafix.jiraEmail';
/** Atlassian API token. Same exposure as the mail: SecretStorage on this machine, not the workspace file. */
export const JIRA_TOKEN = 'betafix.jiraToken';
/** Jira site origin, for example https://example.atlassian.net. Stored next to the token. */
export const JIRA_SITE = 'betafix.jiraSite';

const SEARCH_LIMIT = 20;
const NAME_MAX = 200;
const SUMMARY_MAX = 255;
const BODY_MAX = 20000;
/** Scoped API tokens are accepted only on this gateway, not on the site host. */
const GATEWAY = 'https://api.atlassian.com/ex/jira';
const cloudIds = new Map<string, string>();

export interface JiraAuth {
  email: string;
  token: string;
  site: string;
}

export interface JiraEpicRef {
  name: string;
  url: string;
}

export interface JiraEpicHit extends JiraEpicRef {
  key: string;
}

export function jiraEmail(value: string): string {
  const email = value.trim();
  if (!email || email.length > 254 || /[\r\n\s]/.test(email) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return '';
  }
  return email;
}

export function jiraToken(value: string): string {
  const token = value.trim();
  if (!token || token.length > 512 || /[\r\n\s]/.test(token)) {
    return '';
  }
  return token;
}

/** https origin, no path. */
export function jiraSite(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || /[\r\n\s]/.test(trimmed)) {
    return '';
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') {
      return '';
    }
    return url.origin;
  } catch {
    return '';
  }
}

export function epicKeyFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') {
      return '';
    }
    const selected = parsed.searchParams.get('selectedIssue');
    if (selected && isIssueKey(selected)) {
      return selected.toUpperCase();
    }
    const match = parsed.pathname.match(/\/(?:jira\/)?browse\/([A-Z][A-Z0-9]+-\d+)\/?$/i);
    return match ? match[1].toUpperCase() : '';
  } catch {
    return '';
  }
}

export function epicUrl(site: string, key: string): string {
  return `${site}/browse/${key}`;
}

export function storedEpic(name: string, url: string): JiraEpicRef | undefined {
  const title = name.trim();
  const link = url.trim();
  const key = epicKeyFromUrl(link);
  if (!title || title.length > NAME_MAX || !key) {
    return undefined;
  }
  try {
    return { name: title, url: epicUrl(new URL(link).origin, key) };
  } catch {
    return undefined;
  }
}

export function epicOnSite(site: string, name: string, url: string): JiraEpicRef | undefined {
  const epic = storedEpic(name, url);
  if (!epic) {
    return undefined;
  }
  try {
    if (new URL(epic.url).origin !== site) {
      return undefined;
    }
  } catch {
    return undefined;
  }
  return epic;
}

export function issueTypeForTone(tone: 'error' | 'idea'): string {
  return tone === 'idea' ? 'DevTaskFrontend' : 'Bug';
}

export async function searchEpics(
  auth: JiraAuth,
  query: string,
): Promise<{ ok: true; epics: JiraEpicHit[] } | { ok: false; detail: string }> {
  const text = query.trim().replace(/[\r\n]/g, ' ');
  if (!text) {
    return { ok: true, epics: [] };
  }
  if (/^https?:\/\//i.test(text)) {
    const key = epicKeyFromUrl(text);
    if (!key) {
      return { ok: false, detail: 'В ссылке нет ключа задачи' };
    }
    return readEpic(auth, key);
  }
  if (isIssueKey(text)) {
    return readEpic(auth, text.toUpperCase());
  }
  if (text.length > 80) {
    return { ok: false, detail: 'Запрос длиннее 80 символов' };
  }
  const jql = `issuetype = Epic AND summary ~ ${jqlQuote(text)} ORDER BY updated DESC`;
  const payload = { jql, maxResults: SEARCH_LIMIT, fields: ['summary'] };
  let called = await jiraCall(auth, 'POST', '/rest/api/3/search/jql', payload);
  if (called.status === 404) {
    const params = new URLSearchParams({
      jql,
      maxResults: String(SEARCH_LIMIT),
      fields: 'summary',
    });
    called = await jiraCall(auth, 'GET', `/rest/api/3/search?${params.toString()}`);
  }
  if (!called.ok) {
    return { ok: false, detail: called.detail || 'Не удалось найти эпики' };
  }
  return { ok: true, epics: readEpics(auth.site, called.body) };
}

export async function createIssue(
  auth: JiraAuth,
  epic: JiraEpicRef,
  summary: string,
  description: string,
  issueType: string,
): Promise<{ ok: true; url: string } | { ok: false; detail: string }> {
  const title = summary.trim();
  const body = description.trim();
  const key = epicKeyFromUrl(epic.url);
  const project = projectKey(key);
  if (!title || !body || !key || !project) {
    return { ok: false, detail: 'Не хватает эпика, названия или текста' };
  }
  if (title.length > SUMMARY_MAX) {
    return { ok: false, detail: 'Название длиннее 255 символов' };
  }
  if (body.length > BODY_MAX) {
    return { ok: false, detail: 'Текст длиннее 20000 символов' };
  }
  const called = await jiraCall(auth, 'POST', '/rest/api/3/issue', {
    fields: {
      project: { key: project },
      summary: title,
      description: adf(body),
      issuetype: { name: issueType },
      parent: { key },
    },
  });
  if (!called.ok) {
    return { ok: false, detail: called.detail || 'Jira не создала задачу' };
  }
  const row = asRecord(called.body);
  const created = row && typeof row.key === 'string' ? row.key.trim().toUpperCase() : '';
  if (!projectKey(created)) {
    return { ok: false, detail: 'Jira не вернула ключ задачи' };
  }
  return { ok: true, url: epicUrl(auth.site, created) };
}

export interface JiraUpload {
  name: string;
  bytes: Uint8Array;
  kind: 'image' | 'video';
}

export interface JiraDescriptionBlock {
  kind: 'text';
  text: string;
}

export interface JiraDescriptionMedia {
  kind: 'media';
  id: string;
  name: string;
  video: boolean;
  width: number;
  height: number;
}

export interface JiraIssueFile {
  attachmentId: string;
  name: string;
  video: boolean;
  mediaId: string;
  preview: string;
}

export interface JiraIssueText {
  kind: 'text';
  text: string;
}

export interface JiraIssueMedia {
  kind: 'media';
  attachmentId: string;
  mediaId: string;
  name: string;
  video: boolean;
  width: number;
  height: number;
}

export interface JiraIssueDraft {
  key: string;
  url: string;
  summary: string;
  issueType: string;
  epic: JiraEpicHit | null;
  files: JiraIssueFile[];
  parts: Array<JiraIssueText | JiraIssueMedia>;
}

/** One file on the new issue. Scoped tokens only accept the gateway, same as JSON calls. */
export async function uploadIssueFile(
  auth: JiraAuth,
  issueKey: string,
  file: JiraUpload,
): Promise<{ ok: true; id: string } | { ok: false; detail: string }> {
  const key = issueKey.trim().toUpperCase();
  if (!projectKey(key) || !file.name || file.bytes.byteLength === 0) {
    return { ok: false, detail: 'Нечего прикреплять' };
  }
  const gate = await jiraGate(auth);
  if (!gate.ok) {
    return { ok: false, detail: gate.detail };
  }
  const packed = jiraMultipart(file.name, fileMime(file.name, file.kind), file.bytes);
  try {
    const response = await fetch(`${GATEWAY}/${gate.cloudId}/rest/api/3/issue/${encodeURIComponent(key)}/attachments`, {
      method: 'POST',
      headers: {
        Authorization: gate.authorization,
        Accept: 'application/json',
        'X-Atlassian-Token': 'no-check',
        'Content-Type': packed.contentType,
      },
      body: packed.body,
      signal: AbortSignal.timeout(60_000),
    });
    const text = await response.text();
    let body: unknown;
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = undefined;
      }
    }
    if (!response.ok) {
      return { ok: false, detail: jiraDetail(response.status, body) };
    }
    const id = attachmentId(body);
    if (!id) {
      return { ok: false, detail: 'Jira не вернула вложение' };
    }
    return { ok: true, id };
  } catch {
    return { ok: false, detail: 'Нет ответа от Jira' };
  }
}

/** Media Services id hidden in the attachment redirect. Empty when Jira does not send it. */
export async function issueMediaId(auth: JiraAuth, attachmentId: string): Promise<string> {
  const id = attachmentId.trim();
  if (!/^\d+$/.test(id)) {
    return '';
  }
  const gate = await jiraGate(auth);
  if (!gate.ok) {
    return '';
  }
  try {
    const response = await fetch(`${GATEWAY}/${gate.cloudId}/rest/api/3/attachment/content/${id}`, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        Authorization: gate.authorization,
        // JSON is refused with 406 on this binary redirect, and then Location is absent.
        Accept: '*/*',
      },
      signal: AbortSignal.timeout(20_000),
    });
    const location = response.headers.get('location') ?? '';
    if (response.body) {
      await response.body.cancel().then(() => undefined, () => undefined);
    }
    const match = location.match(/\/file\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    return match ? match[1] : '';
  } catch {
    return '';
  }
}

/** Replaces the issue description with text paragraphs and file media in the given order. */
export async function writeIssueDescription(
  auth: JiraAuth,
  issueKey: string,
  blocks: Array<JiraDescriptionBlock | JiraDescriptionMedia>,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const key = issueKey.trim().toUpperCase();
  if (!projectKey(key)) {
    return { ok: false, detail: 'Нет ключа задачи' };
  }
  const content = descriptionContent(blocks);
  if (content.length === 0) {
    return { ok: false, detail: 'Пустое описание' };
  }
  const called = await jiraCall(auth, 'PUT', `/rest/api/3/issue/${encodeURIComponent(key)}`, {
    fields: { description: { type: 'doc', version: 1, content } },
  });
  if (!called.ok) {
    return { ok: false, detail: called.detail || 'Jira не записала описание' };
  }
  return { ok: true };
}

/** Issue fields for the edit panel. `detail` is empty when the url is not an issue on `auth.site`. */
export async function readIssue(
  auth: JiraAuth,
  issueUrl: string,
): Promise<{ ok: true; issue: JiraIssueDraft } | { ok: false; detail: string; foreign: boolean }> {
  const key = epicKeyFromUrl(issueUrl);
  let origin = '';
  try {
    origin = new URL(issueUrl).origin;
  } catch {
    origin = '';
  }
  if (!projectKey(key) || origin !== jiraSite(auth.site)) {
    return { ok: false, detail: '', foreign: true };
  }
  const called = await jiraCall(
    auth,
    'GET',
    `/rest/api/3/issue/${encodeURIComponent(key)}?fields=summary,description,issuetype,parent,attachment`,
  );
  if (!called.ok) {
    return { ok: false, detail: called.detail || 'Не удалось прочитать задачу', foreign: false };
  }
  const issue = asRecord(called.body);
  const fields = issue ? asRecord(issue.fields) : undefined;
  if (!fields) {
    return { ok: false, detail: 'Не удалось прочитать задачу', foreign: false };
  }
  const summary = typeof fields.summary === 'string' ? fields.summary.replace(/[\r\n]/g, ' ').trim() : '';
  const typeRow = asRecord(fields.issuetype);
  const issueType = typeRow && typeof typeRow.name === 'string' ? typeRow.name.trim() : '';
  const epic = await parentEpic(auth, fields);
  const rawFiles = rawAttachments(fields);
  const files = await Promise.all(
    rawFiles.map(async (file) => {
      const [mediaId, preview] = await Promise.all([
        issueMediaId(auth, file.id),
        attachmentPreview(auth, file),
      ]);
      return {
        attachmentId: file.id,
        name: file.name,
        video: file.video,
        mediaId,
        preview,
      };
    }),
  );
  const byMedia = new Map<string, JiraIssueFile>();
  for (const file of files) {
    if (file.mediaId) {
      byMedia.set(file.mediaId.toLowerCase(), file);
    }
  }
  return {
    ok: true,
    issue: {
      key,
      url: epicUrl(auth.site, key),
      summary,
      issueType,
      epic,
      files,
      parts: readAdfParts(fields.description, byMedia),
    },
  };
}

/** Writes summary, type, epic and description together. Jira rejects the whole update when one field is wrong. */
export async function updateIssue(
  auth: JiraAuth,
  issueKey: string,
  epic: JiraEpicRef,
  summary: string,
  blocks: Array<JiraDescriptionBlock | JiraDescriptionMedia>,
  issueType: string,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const title = summary.trim();
  const key = issueKey.trim().toUpperCase();
  const parent = epicKeyFromUrl(epic.url);
  const type = issueTypeName(issueType);
  if (!projectKey(key) || !projectKey(parent) || !title || !type) {
    return { ok: false, detail: 'Не хватает эпика, названия или типа' };
  }
  if (title.length > SUMMARY_MAX) {
    return { ok: false, detail: 'Название длиннее 255 символов' };
  }
  const bodyLength = blocks.reduce((sum, block) => sum + (block.kind === 'text' ? block.text.length : 0), 0);
  if (bodyLength > BODY_MAX) {
    return { ok: false, detail: 'Текст длиннее 20000 символов' };
  }
  const content = descriptionContent(blocks);
  if (content.length === 0) {
    return { ok: false, detail: 'Пустое описание' };
  }
  const called = await jiraCall(auth, 'PUT', `/rest/api/3/issue/${encodeURIComponent(key)}`, {
    fields: {
      summary: title,
      description: { type: 'doc', version: 1, content },
      issuetype: { name: type },
      parent: { key: parent },
    },
  });
  if (!called.ok) {
    return { ok: false, detail: called.detail || 'Jira не записала задачу' };
  }
  return { ok: true };
}

/** Deletes attachments that still belong to the issue. Ids that are not on it are skipped. Returns ids Jira refused. */
export async function deleteIssueFiles(auth: JiraAuth, issueKey: string, ids: string[]): Promise<string[]> {
  const unique = [...new Set(ids.map((id) => id.trim()).filter((id) => /^\d+$/.test(id)))].slice(0, 40);
  if (unique.length === 0) {
    return [];
  }
  const key = issueKey.trim().toUpperCase();
  if (!projectKey(key)) {
    return unique;
  }
  const called = await jiraCall(auth, 'GET', `/rest/api/3/issue/${encodeURIComponent(key)}?fields=attachment`);
  if (!called.ok) {
    return unique;
  }
  const fields = asRecord(asRecord(called.body)?.fields);
  const present = new Set(rawAttachments(fields).map((file) => file.id));
  const failed: string[] = [];
  for (const id of unique) {
    if (!present.has(id)) {
      continue;
    }
    const removed = await jiraCall(auth, 'DELETE', `/rest/api/3/attachment/${encodeURIComponent(id)}`);
    if (!removed.ok) {
      failed.push(id);
    }
  }
  return failed;
}

function isIssueKey(value: string): boolean {
  return /^[A-Z][A-Z0-9]+-\d+$/i.test(value.trim());
}

async function readEpic(
  auth: JiraAuth,
  key: string,
): Promise<{ ok: true; epics: JiraEpicHit[] } | { ok: false; detail: string }> {
  const called = await jiraCall(
    auth,
    'GET',
    `/rest/api/3/issue/${encodeURIComponent(key)}?fields=summary,issuetype`,
  );
  if (!called.ok) {
    return { ok: false, detail: called.detail || `Эпик ${key} не найден` };
  }
  const issue = asRecord(called.body);
  const fields = issue ? asRecord(issue.fields) : undefined;
  if (!fields || !isEpicType(fields)) {
    return { ok: false, detail: `${key} не эпик` };
  }
  const found = readEpics(auth.site, { issues: [called.body] });
  if (found.length === 0) {
    return { ok: false, detail: `Эпик ${key} не найден` };
  }
  return { ok: true, epics: found };
}

function isEpicType(fields: Record<string, unknown>): boolean {
  const type = asRecord(fields.issuetype);
  if (!type) {
    return false;
  }
  if (type.hierarchyLevel === 1) {
    return true;
  }
  const name = typeof type.name === 'string' ? type.name.trim().toLowerCase() : '';
  return name === 'epic' || name === 'эпик';
}

function projectKey(issueKey: string): string {
  const match = issueKey.match(/^([A-Z][A-Z0-9]+)-\d+$/);
  return match ? match[1] : '';
}

function jqlQuote(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function adf(text: string): unknown {
  const paragraph = adfParagraph(text);
  return {
    type: 'doc',
    version: 1,
    content: paragraph ? [paragraph] : [{ type: 'paragraph', content: [] }],
  };
}

function adfParagraph(text: string): unknown | undefined {
  if (!text) {
    return undefined;
  }
  const content: unknown[] = [];
  const lines = text.split('\n');
  lines.forEach((line, index) => {
    if (index > 0) {
      content.push({ type: 'hardBreak' });
    }
    if (line) {
      content.push({ type: 'text', text: line });
    }
  });
  if (content.length === 0) {
    return undefined;
  }
  return { type: 'paragraph', content };
}

const PREVIEW_LIMIT = 400_000;
const PREVIEW_MIME = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/avif']);

function descriptionContent(blocks: Array<JiraDescriptionBlock | JiraDescriptionMedia>): unknown[] {
  const content: unknown[] = [];
  for (const block of blocks) {
    if (block.kind === 'text') {
      const paragraph = adfParagraph(block.text);
      if (paragraph) {
        content.push(paragraph);
      }
      continue;
    }
    if (!block.id) {
      continue;
    }
    content.push(mediaBlock(block));
  }
  return content;
}

function issueTypeName(value: string): string {
  const name = value.trim();
  if (!name || name.length > 80 || /[\u0000-\u001f]/.test(name)) {
    return '';
  }
  return name;
}

async function parentEpic(auth: JiraAuth, fields: Record<string, unknown>): Promise<JiraEpicHit | null> {
  const parent = asRecord(fields.parent);
  const key = parent && typeof parent.key === 'string' ? parent.key.trim().toUpperCase() : '';
  if (!parent || !projectKey(key)) {
    return null;
  }
  const parentFields = asRecord(parent.fields);
  const type = parentFields ? asRecord(parentFields.issuetype) : undefined;
  if (parentFields && type) {
    if (!isEpicType(parentFields)) {
      return null;
    }
    return readEpics(auth.site, { issues: [{ key, fields: parentFields }] })[0] ?? null;
  }
  const found = await readEpic(auth, key);
  return found.ok ? (found.epics[0] ?? null) : null;
}

interface RawAttachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  video: boolean;
}

function rawAttachments(fields: Record<string, unknown> | undefined): RawAttachment[] {
  const list = fields && Array.isArray(fields.attachment) ? fields.attachment : [];
  const files: RawAttachment[] = [];
  for (const item of list) {
    const row = asRecord(item);
    if (!row) {
      continue;
    }
    const id = typeof row.id === 'string' || typeof row.id === 'number' ? String(row.id).trim() : '';
    if (!/^\d+$/.test(id)) {
      continue;
    }
    const filename = typeof row.filename === 'string' ? row.filename.replace(/[\r\n]/g, ' ').trim() : '';
    const mime = typeof row.mimeType === 'string' ? row.mimeType.split(';')[0].trim().toLowerCase() : '';
    const size = typeof row.size === 'number' && row.size > 0 ? row.size : 0;
    files.push({
      id,
      name: filename.slice(0, 200) || id,
      mime,
      size,
      video: mime.startsWith('video/'),
    });
    if (files.length >= 40) {
      break;
    }
  }
  return files;
}

function readAdfParts(doc: unknown, byMedia: Map<string, JiraIssueFile>): Array<JiraIssueText | JiraIssueMedia> {
  const parts: Array<JiraIssueText | JiraIssueMedia> = [];
  let text = '';
  const flush = (): void => {
    if (!text.trim()) {
      text = '';
      return;
    }
    parts.push({ kind: 'text', text: text.length > BODY_MAX ? text.slice(0, BODY_MAX) : text });
    text = '';
  };
  const gap = (): void => {
    if (text && !text.endsWith('\n')) {
      text += '\n';
    }
  };
  const takeMedia = (row: Record<string, unknown>): void => {
    if (row.type !== 'media') {
      if (Array.isArray(row.content)) {
        for (const child of row.content) {
          const nested = asRecord(child);
          if (nested) {
            takeMedia(nested);
          }
        }
      }
      return;
    }
    if (parts.length >= 80) {
      return;
    }
    const attrs = asRecord(row.attrs) ?? {};
    const id = typeof attrs.id === 'string' ? attrs.id.trim() : '';
    if (!id) {
      return;
    }
    flush();
    const alt = typeof attrs.alt === 'string' ? attrs.alt.replace(/[\r\n]/g, ' ').trim() : '';
    const file = id ? byMedia.get(id.toLowerCase()) : undefined;
    const width = mediaAxis(attrs.width);
    const height = mediaAxis(attrs.height);
    parts.push({
      kind: 'media',
      attachmentId: file?.attachmentId ?? '',
      mediaId: id,
      name: (file?.name || alt || 'file').slice(0, 200),
      video: file?.video === true,
      width,
      height,
    });
  };
  const walkInline = (nodes: unknown[]): void => {
    for (const node of nodes) {
      const row = asRecord(node);
      if (!row) {
        continue;
      }
      if (row.type === 'media' || row.type === 'mediaSingle' || row.type === 'mediaGroup') {
        takeMedia(row);
        continue;
      }
      if (row.type === 'text' && typeof row.text === 'string') {
        text += row.text;
        continue;
      }
      if (row.type === 'hardBreak') {
        text += '\n';
        continue;
      }
      if (row.type === 'mention') {
        const attrs = asRecord(row.attrs);
        if (attrs && typeof attrs.text === 'string') {
          text += attrs.text;
        }
        continue;
      }
      if (Array.isArray(row.content)) {
        walkInline(row.content);
      }
    }
  };
  const walkBlock = (nodes: unknown[]): void => {
    nodes.forEach((node, index) => {
      const row = asRecord(node);
      if (!row || typeof row.type !== 'string') {
        return;
      }
      if (row.type === 'media' || row.type === 'mediaSingle' || row.type === 'mediaGroup') {
        takeMedia(row);
        return;
      }
      if (row.type === 'bulletList' || row.type === 'orderedList') {
        const items = Array.isArray(row.content) ? row.content : [];
        items.forEach((item, itemIndex) => {
          const li = asRecord(item);
          if (!li || !Array.isArray(li.content)) {
            return;
          }
          if (itemIndex > 0 || index > 0) {
            gap();
          }
          text += row.type === 'orderedList' ? `${itemIndex + 1}. ` : '- ';
          walkBlock(li.content);
        });
        return;
      }
      if (index > 0) {
        gap();
      }
      if (row.type === 'paragraph' || row.type === 'heading' || row.type === 'codeBlock') {
        if (Array.isArray(row.content)) {
          walkInline(row.content);
        }
        return;
      }
      if (Array.isArray(row.content)) {
        walkBlock(row.content);
      }
    });
  };
  const root = asRecord(doc);
  if (root && Array.isArray(root.content)) {
    walkBlock(root.content);
  }
  flush();
  return parts.slice(0, 80);
}

function mediaAxis(value: unknown): number {
  return typeof value === 'number' && value > 0 && value <= 4000 ? Math.round(value) : 150;
}

async function attachmentPreview(auth: JiraAuth, file: RawAttachment): Promise<string> {
  const thumb = await jiraImage(auth, `/rest/api/3/attachment/thumbnail/${file.id}`);
  if (thumb) {
    return thumb;
  }
  if (!PREVIEW_MIME.has(file.mime) || file.size > PREVIEW_LIMIT) {
    return '';
  }
  return jiraImage(auth, `/rest/api/3/attachment/content/${file.id}`);
}

async function jiraImage(auth: JiraAuth, path: string): Promise<string> {
  const gate = await jiraGate(auth);
  if (!gate.ok) {
    return '';
  }
  try {
    // Thumbnail and content redirect to Media Services. The Location query carries the token,
    // and fetch drops Authorization on that cross-origin hop.
    const response = await fetch(`${GATEWAY}/${gate.cloudId}${path}`, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        Authorization: gate.authorization,
        Accept: 'image/*,*/*',
      },
      signal: AbortSignal.timeout(20_000),
    });
    const mime = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    const length = Number(response.headers.get('content-length') ?? '');
    if (!response.ok || !PREVIEW_MIME.has(mime) || (Number.isFinite(length) && length > PREVIEW_LIMIT)) {
      if (response.body) {
        await response.body.cancel().then(() => undefined, () => undefined);
      }
      return '';
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    return dataImage(bytes, mime);
  } catch {
    return '';
  }
}

function dataImage(bytes: Uint8Array, mime: string): string {
  if (!PREVIEW_MIME.has(mime) || bytes.byteLength === 0 || bytes.byteLength > PREVIEW_LIMIT) {
    return '';
  }
  return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;
}

function mediaBlock(block: JiraDescriptionMedia): unknown {
  const width = block.width > 0 ? block.width : 150;
  const height = block.height > 0 ? block.height : 150;
  // A bare width is a percentage capped at 100, and height is not an attribute.
  // Either one makes Jira reject the description while the file stays in attachments.
  return {
    type: 'mediaSingle',
    attrs: { layout: 'align-start', width, widthType: 'pixel' },
    content: [
      {
        type: 'media',
        attrs: {
          id: block.id,
          type: 'file',
          collection: '',
          alt: block.name,
          width,
          height,
        },
      },
    ],
  };
}

function fileMime(name: string, kind: 'image' | 'video'): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (kind === 'video') {
    if (ext === 'webm') {
      return 'video/webm';
    }
    if (ext === 'mov') {
      return 'video/quicktime';
    }
    if (ext === 'ogg' || ext === 'ogv') {
      return 'video/ogg';
    }
    return 'video/mp4';
  }
  if (ext === 'jpg' || ext === 'jpeg') {
    return 'image/jpeg';
  }
  if (ext === 'gif') {
    return 'image/gif';
  }
  if (ext === 'webp') {
    return 'image/webp';
  }
  if (ext === 'bmp') {
    return 'image/bmp';
  }
  if (ext === 'avif') {
    return 'image/avif';
  }
  return 'image/png';
}

function jiraMultipart(
  name: string,
  mime: string,
  bytes: Uint8Array,
): { body: Uint8Array; contentType: string } {
  const boundary = `BetaFix${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
  const fileName = name.replace(/[\r\n"]/g, '');
  const encoder = new TextEncoder();
  const head = encoder.encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\nContent-Type: ${mime}\r\n\r\n`,
  );
  const tail = encoder.encode(`\r\n--${boundary}--\r\n`);
  const body = new Uint8Array(head.byteLength + bytes.byteLength + tail.byteLength);
  body.set(head, 0);
  body.set(bytes, head.byteLength);
  body.set(tail, head.byteLength + bytes.byteLength);
  return { body, contentType: `multipart/form-data; boundary=${boundary}` };
}

function attachmentId(body: unknown): string {
  const list = Array.isArray(body) ? body : [body];
  const row = asRecord(list[0]);
  const id = row && (typeof row.id === 'string' || typeof row.id === 'number') ? String(row.id).trim() : '';
  return /^\d+$/.test(id) ? id : '';
}

async function jiraGate(auth: JiraAuth): Promise<{ ok: true; cloudId: string; authorization: string } | { ok: false; detail: string }> {
  const email = jiraEmail(auth.email);
  const token = jiraToken(auth.token);
  const site = jiraSite(auth.site);
  if (!email || !token || !site) {
    return { ok: false, detail: 'Нет почты, токена или сайта Jira' };
  }
  const cloudId = await resolveCloudId(site);
  if (!cloudId) {
    return { ok: false, detail: 'Не удалось прочитать сайт Jira' };
  }
  return {
    ok: true,
    cloudId,
    authorization: `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`,
  };
}

function readEpics(site: string, body: unknown): JiraEpicHit[] {
  const row = asRecord(body);
  const issues = row && Array.isArray(row.issues) ? row.issues : [];
  const epics: JiraEpicHit[] = [];
  const seen = new Set<string>();
  for (const item of issues) {
    const issue = asRecord(item);
    const key = issue && typeof issue.key === 'string' ? issue.key.trim().toUpperCase() : '';
    if (!projectKey(key) || seen.has(key)) {
      continue;
    }
    const fields = issue ? asRecord(issue.fields) : undefined;
    const summary = fields && typeof fields.summary === 'string' ? fields.summary.trim() : '';
    const name = summary && summary.length <= NAME_MAX ? summary : key;
    const url = epicUrl(site, key);
    const stored = storedEpic(name, url);
    if (!stored) {
      continue;
    }
    seen.add(key);
    epics.push({ name: stored.name, url: stored.url, key });
  }
  return epics;
}

interface JiraCall {
  ok: boolean;
  status: number;
  body: unknown;
  detail: string;
}

async function jiraCall(
  auth: JiraAuth,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  payload?: unknown,
): Promise<JiraCall> {
  const gate = await jiraGate(auth);
  if (!gate.ok) {
    return { ok: false, status: 0, body: undefined, detail: gate.detail };
  }
  try {
    const response = await fetch(`${GATEWAY}/${gate.cloudId}${path}`, {
      method,
      headers: {
        Authorization: gate.authorization,
        Accept: 'application/json',
        ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const text = await response.text();
    let body: unknown;
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = undefined;
      }
    }
    if (response.ok) {
      return { ok: true, status: response.status, body, detail: '' };
    }
    return { ok: false, status: response.status, body, detail: jiraDetail(response.status, body) };
  } catch {
    return { ok: false, status: 0, body: undefined, detail: 'Нет ответа от Jira' };
  }
}

async function resolveCloudId(site: string): Promise<string> {
  const cached = cloudIds.get(site);
  if (cached) {
    return cached;
  }
  try {
    const response = await fetch(`${site}/_edge/tenant_info`, {
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      return '';
    }
    const body: unknown = await response.json();
    const row = asRecord(body);
    const id = row && typeof row.cloudId === 'string' ? row.cloudId.trim() : '';
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return '';
    }
    cloudIds.set(site, id);
    return id;
  } catch {
    return '';
  }
}

function jiraDetail(status: number, body: unknown): string {
  const row = asRecord(body);
  const messages: string[] = [];
  if (row && Array.isArray(row.errorMessages)) {
    for (const item of row.errorMessages) {
      if (typeof item === 'string' && item.trim()) {
        messages.push(item.trim());
      }
    }
  }
  const errors = row ? asRecord(row.errors) : undefined;
  if (errors) {
    for (const value of Object.values(errors)) {
      if (typeof value === 'string' && value.trim()) {
        messages.push(value.trim());
      }
    }
  }
  const joined = messages.join(' ').replace(/\s+/g, ' ').trim();
  if (joined) {
    return joined.length > 400 ? `${joined.slice(0, 399)}…` : joined;
  }
  return `HTTP ${status}`;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}
