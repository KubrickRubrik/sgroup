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
  return {
    type: 'doc',
    version: 1,
    content: [{ type: 'paragraph', content }],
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
  method: 'GET' | 'POST',
  path: string,
  payload?: unknown,
): Promise<JiraCall> {
  const email = jiraEmail(auth.email);
  const token = jiraToken(auth.token);
  const site = jiraSite(auth.site);
  if (!email || !token || !site) {
    return { ok: false, status: 0, body: undefined, detail: 'Нет почты, токена или сайта Jira' };
  }
  const cloudId = await resolveCloudId(site);
  if (!cloudId) {
    return { ok: false, status: 0, body: undefined, detail: 'Не удалось прочитать сайт Jira' };
  }
  try {
    const response = await fetch(`${GATEWAY}/${cloudId}${path}`, {
      method,
      headers: {
        Authorization: `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`,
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
