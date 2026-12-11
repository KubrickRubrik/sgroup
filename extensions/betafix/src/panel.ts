import * as path from 'path';
import * as vscode from 'vscode';
import {
  applyFont,
  clonePrefs,
  defaultPrefs,
  isFontField,
  isPageSizeField,
  isPollField,
  pickProject,
  prefsFor,
  deleteConfig,
  dropStoredKey,
  readConfig,
  snapPageSize,
  snapPollSec,
  writeConfig,
  type BetaConfig,
  type FontField,
  type PageSizeField,
  type PollField,
  type ProfilePrefs,
} from './config';
import {
  channelGuildId,
  clearRecentMessages,
  copyRecentMessages,
  discordMessageRef,
  indexReleaseFixes,
  isBetaFixNote,
  isBetaTaskNote,
  isTaskUrl,
  latestReleaseNumber,
  listMessages,
  listThreadReplies,
  loadDiscordFace,
  messageThread,
  messageThreadId,
  messageUrl,
  newestBetaFixNote,
  probeBugMessage,
  readMessage,
  threadHasBetaFix,
  threadSoughtNotes,
  type ReleaseHit,
  postAsFace,
  postMessage,
  releaseEmbed,
  patchReleaseAttach,
  patchReleaseDetach,
  patchReleaseEnabled,
  patchReleaseFlag,
  patchReleaseText,
  DUPLICATE_NOTE,
  scanThreadDuplicate,
  patchThreadNote,
  deleteThreadNote,
  readThreadText,
  searchChannelMessages,
  startThread,
  taskNote,
  chipFileName,
  chipMediaKey,
  readChipFiles,
  type Chip,
  type ChipFile,
  type ClearReport,
  type CopyReport,
  type DiscordEmbed,
  type DiscordFace,
  type DiscordHook,
  type PostedMessage,
  type Reply,
} from './discord';
import {
  createIssue,
  deleteIssueFiles,
  epicKeyFromUrl,
  epicOnSite,
  issueMediaId,
  issueTypeForTone,
  JIRA_EMAIL,
  JIRA_SITE,
  JIRA_TOKEN,
  jiraEmail,
  jiraSite,
  jiraToken,
  readIssue,
  searchEpics,
  updateIssue,
  uploadIssueFile,
  writeIssueDescription,
  type JiraAuth,
  type JiraDescriptionBlock,
  type JiraDescriptionMedia,
  type JiraEpicHit,
  type JiraEpicRef,
  type JiraIssueDraft,
} from './jira';
import { adminSeal } from './seal';
import { BetaSeal } from './sealPanel';
import { listWorkspaceDirectory } from './projectNav';
import { BetaSettings } from './settingsPanel';
import { buildTextPrompt, cleanFieldAnswer, isTextAction, isTextTone, runTextAsk } from './textAgent';
import {
  canCreateProject as mayCreateProject,
  canEditProjectRights as mayEditProjectRights,
  clearBetaFeedback,
  createAdminProfile,
  attachBetaFix,
  insertBetaFix,
  insertBetaProject,
  hasFamily,
  listActiveAdmins,
  listBetaFixesForSync,
  listBetaProjectRights,
  loadSession,
  previewBetaFixAttach,
  type BetaFixSyncRow,
  saveBetaProjectRights,
  setBetaFixEnabled,
  setBetaFixFlag,
  setBetaFixText,
  updateBetaProfile,
  updateBetaProject,
  type AdminListItem,
  type SessionResult,
} from './supabase';

const PUBLISHABLE_KEY = 'betafix.supabaseKey';
/** Hex sha256 of the publishable key and password. Reopens the session on the next launch. */
const ADMIN_SEAL = 'betafix.adminSeal';
/** Discord user token for guild search. Anyone who opens settings on this machine can read it and search as that user. */
const SEARCH_TOKEN = 'betafix.discordSearchToken';
const SEARCH_TOKEN_MISSING = 'Нет токена поиска Discord';
const SEARCH_SECRET = 'Не удалось сохранить токен поиска';
const JIRA_FIELDS = 'Нужны почта, API-токен и сайт https://…';
const JIRA_SECRET = 'Не удалось сохранить доступ Jira';
const JIRA_SITE_EPIC = 'Эпик не с этого сайта Jira';
const JIRA_SITE_ISSUE = 'Задача не с этого сайта Jira';
const JIRA_ISSUE_KEY = 'В ссылке нет ключа задачи';
const JIRA_LEFT = 'Задача в Jira уже создана';
const WRONG_CREDENTIALS = 'Неверный ключ или пароль';
const WRONG_PASSWORD = 'Неверный пароль';
const SHORT_PASSWORD = 'Пароль не короче 3 символов';
const ENTER_CREDENTIALS = 'Введите ключ и пароль';
const ENTER_NAME = 'Введите имя профиля';
const DISCORD_ID = 'Discord id — не короче 5 цифр';
const DATA_EXISTS = 'Пользователь уже был создан ранее';
const CREATE_FAILED = 'Не удалось создать профиль';
const CREATE_ORPHAN = 'Профиль остался в таблице без связи с проектом 1';
const PROFILE_ERROR = 'Не удалось обновить профиль';
const NO_PROJECTS = 'Нет доступных проектов';
const PROJECT_NAME_EMPTY = 'Введите название';
const PROJECT_TOKEN_EMPTY = 'Введите токен бота';
const PROJECT_CHANNEL = 'Нужен id канала Discord.';
const PROJECT_CHANNELS = 'Нужны два разных канала.';
const PROJECT_TITLE_TAKEN = 'Такое название уже есть';
const PROJECT_CHANNEL_TAKEN = 'Канал уже занят';
const PROJECT_SLOT_TAKEN = 'Эта сторона уже занята';
const PROJECT_DISCORD = 'Discord не принял токен или канал.';
const PROJECT_SAVE_FAILED = 'Не удалось сохранить.';
const RIGHTS_LOAD_FAILED = 'Не удалось загрузить права.';
const DISCORD_TAKEN = 'Этот Discord id уже занят';
const HASH_REJECTED = 'хеш не подошёл';
const NO_DATA = 'Нет данных для загрузки';
const DISCORD_ERROR = 'Не удалось загрузить сообщения';
const SEND_ERROR = 'Не всё записалось';
const SEND_REFUSED = 'Не удалось отправить';
const TASK_DENIED = 'Ссылка задачи недоступна.';
const TASK_URL = 'Нужна ссылка http или https';
const TASK_GONE = 'Ссылка задачи уже не в треде';
const DIALOG_EMPTY = 'Для диалога требуется исходный текст';
const DIALOG_LONG = 'Текст диалога длиннее 1024 символов';
const TEXT_LONG = 'Текст длиннее 8000 символов';
const EDIT_FAILED = 'Не удалось изменить текст';
const NO_REPORT_ID = 'Нет ID отчёта';
const PLAIN_MESSAGE = 'Релизный фикс нельзя включить, пока в ответах есть обычное сообщение';
const RELEASE_DENIED = 'Релизный фикс недоступен.';
const MESSAGE_DENIED = 'Обычное сообщение недоступно.';
const ALREADY_FIX = 'Одному из сообщений в ответах уже сообщен релизный фикс';
const ATTACH_MISSING = 'Релизный фикс не найден';
const ATTACH_CAP = 'У релизного фикса уже 40 связей';
const ATTACH_NO_NOTE = 'Нет заметки релизного фикса у других задач';
const ATTACH_CARD = 'Не удалось обновить карточку релизного фикса';
const ATTACH_NO_CARD = 'Карточка в канале фикса не найдена, связь записана';
const ATTACH_DONE = 'Уже присоединено';
const DISCORD_PARTIAL = 'Не удалось отправить часть сообщений в Discord';
const PUBLISH_FAILED = 'Не удалось изменить публикацию';
const FLAG_FAILED = 'Не удалось изменить состояние';
const DUPLICATE_FAILED = 'Не удалось изменить дубликат';
const PUBLISH_DISCORD = 'Не удалось обновить Discord';
const PUBLISH_SPLIT = 'Состояние в базе и в Discord разъехалось';
const REPORT_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEXT_FIELDS = new Set(['talk', 'talk-dialog', 'fix', 'fix-dialog']);
const TEXT_SKILL_DOC = 'betafix-text-skill.md';
const TEXT_SKILL_FOLDER = 'betafix-text';
const DISCORD_PROFILE = 'Не удалось прочитать профиль Discord';
const WEBHOOK_DENIED = 'Боту Discord нужно право «Управлять вебхуками»';
const SYNC_CODE = 'Код не принят';
const SYNC_IDS = 'fix_id: целые числа через запятую';
const SYNC_UNREAD = 'Тред не дочитан, такие фиксы в список не попали';
const SYNC_STALE = 'Список относится к другому проекту';

interface FontView {
  fontPage: number;
  fontChip: number;
  fontQuote: number;
  fontScale: number;
}

interface ShellMessage {
  type: 'shell';
  admins: { id: number; idProfile: number; nickname: string }[];
  activeProfileId: number;
  projects: { id: number; title: string }[];
  activeProjectId: number | null;
  canManageProjectIds: number[];
  canCreateProject: boolean;
  slotProd: boolean;
  slotTest: boolean;
  canWriteMessage: boolean;
  canWriteFix: boolean;
  fonts: FontView;
  bagsPageSize: number;
  fixesPageSize: number;
  bagsShowThread: boolean;
  locks: string[];
  loadedThreadIds: string[];
  sortOldestBags: boolean;
  sortOldestFixes: boolean;
  showErrors: boolean;
  showIdeas: boolean;
  showMessages: boolean;
  showAndroid: boolean;
  showIos: boolean;
  onlyWithoutTask: boolean;
  onlyWithoutFix: boolean;
}

type ViewMessage =
  | { type: 'auth'; error?: string; busy?: boolean; key?: string }
  | { type: 'status'; text: string; spin?: boolean }
  | { type: 'chips'; chips: Chip[]; mode: 'replace' | 'prepend' | 'append' | 'arrive'; hasMore: boolean }
  | { type: 'fixChips'; chips: Chip[]; mode: 'replace' | 'append' | 'prepend'; hasMore: boolean; notice?: string }
  | { type: 'thread'; id: string; replies: Reply[]; mode: 'replace' | 'prepend'; hasMore: boolean; force?: boolean; reveal?: boolean }
  | { type: 'threadIdle'; id: string; notice?: string }
  | { type: 'fixBody'; id: string; ok: true; name: string; avatar: string; text: string }
  | { type: 'fixBody'; id: string; ok: false }
  | { type: 'sendResult'; accepted: boolean; notice?: string; task?: boolean; ticket?: number }
  | { type: 'attachFixResult'; accepted: boolean; notice?: string; ticket?: number }
  | { type: 'jiraAuth'; parentId: string; email: string; token: string; site: string }
  | { type: 'jiraAuthResult'; ok: false; notice: string }
  | { type: 'jiraCreate'; ok: false; notice: string }
  | {
      type: 'jiraCreate';
      ok: true;
      parentId: string;
      quote: string;
      tone: 'error' | 'idea';
      epics: JiraEpicHit[];
      media: Chip['media'];
    }
  | { type: 'jiraSearch'; ticket: number; ok: true; epics: JiraEpicHit[] }
  | { type: 'jiraSearch'; ticket: number; ok: false; notice: string }
  | { type: 'jiraEpics'; epics: JiraEpicHit[] }
  | { type: 'jiraResult'; accepted: boolean; notice?: string; ticket: number }
  | { type: 'jiraNotice'; notice: string }
  | {
      type: 'jiraEdit';
      ok: true;
      ticket: number;
      parentId: string;
      issueKey: string;
      issueUrl: string;
      title: string;
      issueType: string;
      epic: JiraEpicHit | null;
      epics: JiraEpicHit[];
      media: Chip['media'];
      files: JiraIssueDraft['files'];
      parts: JiraIssueDraft['parts'];
    }
  | { type: 'jiraEdit'; ok: false; ticket: number; notice: string; fallback?: boolean }
  | { type: 'enabledResult'; id: string; ok: boolean; enabled?: boolean; notice?: string }
  | { type: 'flagResult'; id: string; field: 'release' | 'thanks'; ok: boolean; value?: boolean; notice?: string }
  | { type: 'duplicateResult'; id: string; ok: boolean; value?: boolean; notice?: string }
  | { type: 'editResult'; id: string; ok: boolean; notice?: string; chip?: Chip }
  | { type: 'banner'; text: string }
  | { type: 'rewriteResult'; field: string; id: number; ok: true; text: string }
  | { type: 'rewriteResult'; field: string; id: number; ok: false; notice: string }
  | { type: 'idle' }
  | ShellMessage
  | { type: 'fonts'; fonts: FontView }
  | { type: 'pageSizes'; bagsPageSize: number; fixesPageSize: number }
  | { type: 'bagsShowThread'; value: boolean }
  | { type: 'locks'; locks: string[] }
  | { type: 'profileKey'; error: string }
  | { type: 'refreshing'; active: boolean }
  | {
      type: 'searchResult';
      page: 'bags' | 'fixes';
      ok: boolean;
      chips: Chip[];
      empty: boolean;
      live: boolean;
      hasMore: boolean;
      notice?: string;
    }
  | { type: 'searchReset' }
  | {
      type: 'projectEdit';
      creating?: boolean;
      id: number;
      title: string;
      idChannel: string;
      idChannelFix: string;
      token: string;
      canEditRights: boolean;
      testEnv: boolean;
      testEnvLocked: boolean;
    }
  | { type: 'projectEditSaved' }
  | { type: 'projectEditError'; message: string; fields?: string[] }
  | {
      type: 'projectRights';
      id: number;
      selfId: number;
      profiles: { idProfile: number; nickname: string; rights: { family: string; level: number }[]; listed: boolean }[];
    }
  | { type: 'projectRightsSaved' }
  | { type: 'projectRightsError'; message: string }
  | { type: 'profileEdit'; nickname: string; discordId: string }
  | { type: 'profileEditSaved' }
  | { type: 'profileEditError'; message: string }
  | { type: 'syncScanResult'; ticket: number; ok: true; rows: { fixId: number; replyIds: string[] }[]; notice: string }
  | { type: 'syncScanResult'; ticket: number; ok: false; notice: string }
  | { type: 'syncFixResult'; ticket: number; fixId: number; ok: boolean; replyIds: string[]; notice: string };

interface ThreadState {
  replies: Reply[];
  hasMore: boolean;
}

interface SyncHole {
  text: string;
  dialog: string | null;
  enabled: boolean;
  release: boolean;
  thanks: boolean;
  platform: 1 | 2 | 3;
  replyTo: string[];
  reportIds: string[];
  missing: string[];
  toneById: Record<string, 'error' | 'idea' | 'talk'>;
}

type ReadySession = Extract<SessionResult, { ok: true }>;

interface JiraDocPartText {
  kind: 'text';
  text: string;
}

interface JiraDocPartMedia {
  kind: 'media';
  url: string;
  width: number;
  height: number;
}

interface JiraDoc {
  text: string;
  parts: Array<JiraDocPartText | JiraDocPartMedia>;
  files: Chip['media'];
}

function jiraDocument(chip: Chip, parts: unknown, attach: unknown, fallback: string): JiraDoc {
  const allowed = new Map(chip.media.map((item) => [chipMediaKey(item.url), item]));
  const parsed = jiraDocParts(parts, allowed);
  const text = parsed ? parsed.reduce((sum, part) => sum + (part.kind === 'text' ? part.text : ''), '') : fallback;
  const docParts = parsed ?? [{ kind: 'text', text: fallback }];
  const keys = new Set<string>();
  if (Array.isArray(attach)) {
    for (const url of attach) {
      if (typeof url === 'string') {
        const key = chipMediaKey(url);
        if (key && allowed.has(key)) {
          keys.add(key);
        }
      }
    }
  }
  for (const part of docParts) {
    if (part.kind === 'media') {
      const key = chipMediaKey(part.url);
      if (key) {
        keys.add(key);
      }
    }
  }
  const files: Chip['media'] = [];
  const seen = new Set<string>();
  for (const item of chip.media) {
    const key = chipMediaKey(item.url);
    if (!key || !keys.has(key) || seen.has(key)) {
      continue;
    }
    seen.add(key);
    files.push(item);
  }
  return { text, parts: docParts, files };
}

function jiraDocParts(
  value: unknown,
  allowed: Map<string, Chip['media'][number]>,
): Array<JiraDocPartText | JiraDocPartMedia> | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const parts: Array<JiraDocPartText | JiraDocPartMedia> = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const row = item as { kind?: unknown; text?: unknown; url?: unknown; width?: unknown };
    if (row.kind === 'text' && typeof row.text === 'string') {
      parts.push({ kind: 'text', text: row.text });
    } else if (row.kind === 'media' && typeof row.url === 'string') {
      const media = allowed.get(chipMediaKey(row.url));
      if (!media) {
        continue;
      }
      const width = typeof row.width === 'number' && row.width > 0 && row.width <= 4000 ? Math.round(row.width) : 150;
      parts.push({ kind: 'media', url: media.url, width, height: 150 });
    }
    if (parts.length >= 80) {
      break;
    }
  }
  return parts;
}

interface HeldMedia {
  kind: 'media';
  host: 'discord' | 'jira';
  url: string;
  attachmentId: string;
  mediaId: string;
  name: string;
  video: boolean;
  width: number;
  height: number;
}

function heldPartsOf(
  value: unknown,
  allowed: Map<string, Chip['media'][number]>,
): Array<{ kind: 'text'; text: string } | HeldMedia> | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const parts: Array<{ kind: 'text'; text: string } | HeldMedia> = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const row = item as { kind?: unknown; text?: unknown };
    if (row.kind === 'text' && typeof row.text === 'string') {
      parts.push({ kind: 'text', text: row.text });
    } else if (row.kind === 'media') {
      const media = heldMedia(item, allowed);
      if (media) {
        parts.push(media);
      }
    }
    if (parts.length >= 80) {
      break;
    }
  }
  return parts;
}

function heldList(value: unknown, allowed: Map<string, Chip['media'][number]>): HeldMedia[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: HeldMedia[] = [];
  for (const item of value) {
    const media = heldMedia(item, allowed);
    if (media) {
      items.push(media);
    }
    if (items.length >= 80) {
      break;
    }
  }
  return items;
}

function heldMedia(value: unknown, allowed: Map<string, Chip['media'][number]>): HeldMedia | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  const row = value as {
    host?: unknown;
    url?: unknown;
    attachmentId?: unknown;
    mediaId?: unknown;
    name?: unknown;
    video?: unknown;
    width?: unknown;
    height?: unknown;
  };
  const name = typeof row.name === 'string' ? row.name.replace(/[\r\n]/g, ' ').trim().slice(0, 200) : '';
  const mediaId =
    typeof row.mediaId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.mediaId.trim())
      ? row.mediaId.trim()
      : '';
  const attachmentId = typeof row.attachmentId === 'string' && /^\d+$/.test(row.attachmentId.trim()) ? row.attachmentId.trim() : '';
  const width = typeof row.width === 'number' && row.width > 0 && row.width <= 4000 ? Math.round(row.width) : 150;
  const height = typeof row.height === 'number' && row.height > 0 && row.height <= 4000 ? Math.round(row.height) : 150;
  if (row.host === 'discord' && typeof row.url === 'string') {
    const media = allowed.get(chipMediaKey(row.url));
    if (!media) {
      return undefined;
    }
    return {
      kind: 'media',
      host: 'discord',
      url: media.url,
      attachmentId: '',
      mediaId: '',
      name: name || chipFileName(media.url, media.kind),
      video: media.kind === 'video',
      width,
      height,
    };
  }
  if (row.host === 'jira' && (attachmentId || mediaId)) {
    return {
      kind: 'media',
      host: 'jira',
      url: '',
      attachmentId,
      mediaId,
      name: name || attachmentId || 'file',
      video: row.video === true,
      width,
      height,
    };
  }
  return undefined;
}

function heldDrop(value: unknown): Array<{ id: string; name: string }> {
  if (!Array.isArray(value)) {
    return [];
  }
  const drops: Array<{ id: string; name: string }> = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const row = item as { attachmentId?: unknown; name?: unknown };
    const id = typeof row.attachmentId === 'string' ? row.attachmentId.trim() : '';
    if (!/^\d+$/.test(id)) {
      continue;
    }
    const name = typeof row.name === 'string' ? row.name.replace(/[\r\n]/g, ' ').trim().slice(0, 200) : '';
    drops.push({ id, name: name || id });
    if (drops.length >= 40) {
      break;
    }
  }
  return drops;
}

function jiraDropNotice(names: string[]): string {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length === 0) {
    return '';
  }
  const line = `Не снялись: ${unique.join(', ')}`;
  return line.length > 400 ? `${line.slice(0, 399)}…` : line;
}

function jiraFileNotice(missed: string[], inline: string[]): string {
  const missedNames = [...new Set(missed.filter(Boolean))];
  const inlineNames = [...new Set(inline.filter(Boolean))];
  const lines: string[] = [];
  if (missedNames.length > 0) {
    lines.push(`Не прикрепились: ${missedNames.join(', ')}`);
  }
  if (inlineNames.length > 0) {
    lines.push(`Не встали в текст: ${inlineNames.join(', ')}`);
  }
  const notice = lines.join('. ');
  return notice.length > 400 ? `${notice.slice(0, 399)}…` : notice;
}

export function attachBetaPanel(
  panel: vscode.WebviewPanel,
  folder: vscode.Uri,
  extensionUri: vscode.Uri,
  secrets: vscode.SecretStorage,
): vscode.Disposable {
  const session = new BetaSession(panel, folder, extensionUri, secrets);
  session.start();
  return session;
}

class BetaSession implements vscode.Disposable {
  private disposed = false;
  private ready = false;
  private shell?: ShellMessage;
  private latest?: ViewMessage;
  private busy = false;
  private loadingOlder = false;
  private hasMore = false;
  private sortOldestBags = false;
  private sortOldestFixes = false;
  private showErrors = true;
  private showIdeas = true;
  private showMessages = true;
  private showAndroid = true;
  private showIos = true;
  private onlyWithoutTask = false;
  private onlyWithoutFix = false;
  private fetchOldest = '';
  private fetchNewest = '';
  private fixChips: Chip[] = [];
  private fixHasMore = false;
  private fixNewest = '';
  private fixView?: Extract<ViewMessage, { type: 'fixChips' }>;
  private searchHold = { bags: false, fixes: false };
  private searchSnap: { bags: Chip[] | null; fixes: Chip[] | null } = { bags: null, fixes: null };
  private searchGen = { bags: 0, fixes: 0 };
  private pollGeneration = 0;
  private pollingBags = false;
  private pollingFixes = false;
  private bagsQueue: Promise<void> = Promise.resolve();
  private fixesQueue: Promise<void> = Promise.resolve();
  private pollTimerBags?: ReturnType<typeof setInterval>;
  private pollTimerFixes?: ReturnType<typeof setInterval>;
  private chips: Chip[] = [];
  private readonly threads = new Map<string, ThreadState>();
  private readonly opening = new Set<string>();
  /** Latest show/hide choice for a thread fetch that is still in flight. */
  private readonly threadReveal = new Map<string, boolean>();
  private readonly loadingReplies = new Set<string>();
  private channelId = '';
  private fixChannelId = '';
  private guildId = '';
  private token = '';
  private key = '';
  /** SHA-256 of the publishable key and password. Sent with writes that check the admin hash. */
  private adminHash = '';
  /** Publishable key already known on this machine. A different login key must not reuse its project. */
  private rememberedKey = '';
  private session?: ReadySession;
  private profiles: Record<string, ProfilePrefs> = {};
  private hooks: Record<string, DiscordHook> = {};
  private jiraEpics: JiraEpicRef[] = [];
  /** Edit that is waiting for Jira access. Create clears it. */
  private jiraResume: { parentId: string; url: string; ticket: number } | null = null;
  private prefs: ProfilePrefs = defaultPrefs();
  private deliveryNotice = '';
  private faceDetail = '';
  private syncTicket = 0;
  private syncProjectId: number | null = null;
  private readonly syncHoles = new Map<number, SyncHole>();
  private readonly syncReleases = new Map<number, ReleaseHit>();
  private admins: AdminListItem[] = [];
  private settings?: BetaSettings;
  /** In-flight rewrite id per field. A late answer with another id is dropped. */
  private readonly textRuns = new Map<string, number>();
  private seal?: BetaSeal;
  private chain: Promise<void> = Promise.resolve();

  private readonly listener: vscode.Disposable;

  constructor(
    private readonly panel: vscode.WebviewPanel,
    private readonly folder: vscode.Uri,
    private readonly extensionUri: vscode.Uri,
    private readonly secrets: vscode.SecretStorage,
  ) {
    const media = vscode.Uri.joinPath(extensionUri, 'media');
    panel.webview.options = {
      enableScripts: true,
      localResourceRoots: [media],
    };
    this.listener = panel.webview.onDidReceiveMessage((message: unknown) => {
      this.chain = this.chain.then(() => this.onMessage(message)).catch(() => undefined);
    });
    panel.webview.html = html(panel.webview, media);
  }

  start(): void {
    this.chain = this.chain.then(() => this.bootstrap()).catch(() => undefined);
  }

  dispose(): void {
    this.disposed = true;
    this.clearPollTimers();
    this.settings?.dispose();
    this.seal?.dispose();
    this.listener.dispose();
  }

  private async bootstrap(): Promise<void> {
    const stored = await readConfig(this.folder);
    if (this.disposed) {
      return;
    }
    if (stored) {
      this.profiles = stored.profiles;
      this.hooks = stored.hooks;
      this.jiraEpics = stored.jiraEpics;
      if (stored.key) {
        try {
          await this.secrets.store(PUBLISHABLE_KEY, stored.key);
          await dropStoredKey(this.folder);
        } catch {
          // The file keeps the key until SecretStorage accepts it.
        }
      }
    }
    if (this.disposed) {
      return;
    }
    let saved = '';
    try {
      saved = ((await this.secrets.get(PUBLISHABLE_KEY)) ?? '').trim();
    } catch {
      saved = stored?.key ?? '';
    }
    if (!saved && stored?.key) {
      saved = stored.key;
    }
    if (this.disposed) {
      return;
    }
    this.key = saved;
    this.rememberedKey = saved;
    const seal = await this.readSeal();
    if (this.disposed) {
      return;
    }
    if (saved && /^[a-f0-9]{64}$/.test(seal)) {
      this.applyTabTitle(stored?.projectTitle ?? '');
      await this.resume(saved, seal);
      return;
    }
    this.post({ type: 'auth', key: saved });
  }

  private async onMessage(message: unknown): Promise<void> {
    const row = asRecord(message);
    if (!row || typeof row.type !== 'string') {
      return;
    }
    if (row.type === 'ready') {
      const wasReady = this.ready;
      this.ready = true;
      if (!wasReady) {
        if (this.shell) {
          void this.panel.webview.postMessage(this.shell);
        }
        if (this.latest) {
          void this.panel.webview.postMessage(this.latest);
        }
        if (this.fixView) {
          void this.panel.webview.postMessage(this.fixView);
        }
      }
      if (!this.session) {
        void this.panel.webview.postMessage({ type: 'auth', key: this.key });
      }
      return;
    }
    if (row.type === 'login' && typeof row.key === 'string' && typeof row.password === 'string') {
      await this.login(row.key, row.password);
      return;
    }
    if (row.type === 'create') {
      await this.createAccount(
        typeof row.nickname === 'string' ? row.nickname : '',
        typeof row.key === 'string' ? row.key : '',
        typeof row.password === 'string' ? row.password : '',
        typeof row.discord === 'string' ? row.discord : '',
        typeof row.code === 'string' ? row.code : '',
      );
      return;
    }
    if (row.type === 'logout') {
      await this.logout();
      return;
    }
    if (row.type === 'submitProfilePassword') {
      await this.submitProfilePassword(
        asInt(row.idProfile),
        typeof row.password === 'string' ? row.password : '',
      );
      return;
    }
    if (row.type === 'openSeal') {
      this.openSeal();
      return;
    }
    if (row.type === 'selectProject') {
      await this.selectProject(asInt(row.id));
      return;
    }
    if (row.type === 'editProject') {
      this.openProjectEdit(asInt(row.id));
      return;
    }
    if (row.type === 'openProjectCreate') {
      this.openProjectCreate();
      return;
    }
    if (row.type === 'editProfile') {
      this.openProfileEdit();
      return;
    }
    if (row.type === 'saveProfile') {
      await this.saveProfile(
        typeof row.nickname === 'string' ? row.nickname : '',
        typeof row.discordId === 'string' ? row.discordId : '',
      );
      return;
    }
    if (row.type === 'createProject') {
      await this.createProject(
        typeof row.title === 'string' ? row.title : '',
        typeof row.idChannel === 'string' ? row.idChannel : '',
        typeof row.idChannelFix === 'string' ? row.idChannelFix : '',
        typeof row.token === 'string' ? row.token : '',
        row.testEnv === true,
      );
      return;
    }
    if (row.type === 'saveProject') {
      await this.saveProject(
        asInt(row.id),
        typeof row.title === 'string' ? row.title : '',
        typeof row.idChannel === 'string' ? row.idChannel : '',
        typeof row.idChannelFix === 'string' ? row.idChannelFix : '',
        typeof row.token === 'string' ? row.token : '',
      );
      return;
    }
    if (row.type === 'loadProjectRights') {
      await this.loadProjectRights(asInt(row.id));
      return;
    }
    if (row.type === 'saveProjectRights') {
      await this.saveProjectRights(asInt(row.id), row.profiles);
      return;
    }
    if (row.type === 'toggleLock' && typeof row.id === 'string') {
      await this.toggleLock(row.id);
      return;
    }
    if (row.type === 'stepQuote' && typeof row.delta === 'number') {
      await this.setFont('fontQuote', this.prefs.fontQuote + row.delta);
      return;
    }
    if (row.type === 'setFont' && typeof row.field === 'string' && isFontField(row.field) && typeof row.value === 'number') {
      await this.setFont(row.field, row.value);
      return;
    }
    if (row.type === 'setPoll' && typeof row.field === 'string' && isPollField(row.field) && typeof row.value === 'number') {
      await this.setPoll(row.field, row.value);
      return;
    }
    if (
      row.type === 'setPageSize' &&
      typeof row.field === 'string' &&
      isPageSizeField(row.field) &&
      typeof row.value === 'number'
    ) {
      await this.setPageSize(row.field, row.value);
      return;
    }
    if (row.type === 'openSettings') {
      await this.openSettings();
      return;
    }
    if (row.type === 'confirmOpenLinkUrl' && typeof row.url === 'string') {
      await this.confirmOpenLink(row.url);
      return;
    }
    if (row.type === 'loadFix' && typeof row.id === 'string' && typeof row.url === 'string') {
      await this.loadFix(row.id, row.url);
      return;
    }
    if (row.type === 'clipboardWrite' && typeof row.text === 'string') {
      const text = row.text.trim();
      if (!text) {
        return;
      }
      const kind = row.kind === 'link' ? 'link' : 'report';
      try {
        await vscode.env.clipboard.writeText(text);
        void this.panel.webview.postMessage({ type: 'copied', ok: true, kind });
      } catch {
        void this.panel.webview.postMessage({ type: 'copied', ok: false, kind });
      }
      return;
    }
    if (row.type === 'toggleExplorer') {
      await vscode.commands.executeCommand('workbench.action.toggleSidebarVisibility');
      return;
    }
    if (row.type === 'loadOlder') {
      await this.loadOlder();
      return;
    }
    if (row.type === 'refreshPages') {
      await this.refreshPages();
      return;
    }
    if (row.type === 'searchChannel' && (row.page === 'bags' || row.page === 'fixes') && typeof row.query === 'string') {
      await this.searchPage(row.page, row.query, row.errors === true, row.ideas !== false);
      return;
    }
    if (row.type === 'searchClose' && (row.page === 'bags' || row.page === 'fixes')) {
      await this.closeSearch(row.page, row.ran === true);
      return;
    }
    if (row.type === 'syncScan') {
      this.syncTicket = typeof row.ticket === 'number' && Number.isSafeInteger(row.ticket) ? row.ticket : 0;
      await this.syncScan(typeof row.code === 'string' ? row.code : '', typeof row.fixIds === 'string' ? row.fixIds : '');
      return;
    }
    if (row.type === 'syncFix' && typeof row.fixId === 'number') {
      this.syncTicket = typeof row.ticket === 'number' && Number.isSafeInteger(row.ticket) ? row.ticket : 0;
      await this.syncFix(row.fixId);
      return;
    }
    if (row.type === 'toggleSort') {
      await this.toggleSort(row.page === 'fixes' ? 'fixes' : 'bags');
      return;
    }
    if (row.type === 'applyFilters') {
      await this.applyFilters(
        row.showErrors !== false,
        row.showIdeas !== false,
        row.showMessages !== false,
        row.showAndroid !== false,
        row.showIos !== false,
        row.onlyWithoutTask === true,
        row.onlyWithoutFix === true,
      );
      return;
    }
    if (row.type === 'openThread' && typeof row.id === 'string') {
      await this.openThread(row.id, row.reveal === true);
      return;
    }
    if (row.type === 'setBagsShowThread' && typeof row.value === 'boolean') {
      await this.setBagsShowThread(row.value);
      return;
    }
    if (row.type === 'openTaskLink' && typeof row.url === 'string') {
      await this.openLinkUrl(row.url, this.prefs.openTaskLinksInIde);
      return;
    }
    if (row.type === 'saveTaskLink' && typeof row.parentId === 'string' && typeof row.url === 'string') {
      await this.saveTaskLink(
        row.parentId,
        row.url,
        typeof row.replyId === 'string' ? row.replyId : '',
        typeof row.ticket === 'number' ? row.ticket : 0,
      );
      return;
    }
    if (row.type === 'deleteTaskLink' && typeof row.parentId === 'string' && typeof row.replyId === 'string') {
      await this.deleteTaskLink(row.parentId, row.replyId, typeof row.ticket === 'number' ? row.ticket : 0);
      return;
    }
    if (row.type === 'openJiraCreate' && typeof row.parentId === 'string') {
      await this.openJiraCreate(row.parentId);
      return;
    }
    if (row.type === 'openJiraEdit' && typeof row.parentId === 'string' && typeof row.url === 'string') {
      await this.openJiraEdit(row.parentId, row.url, typeof row.ticket === 'number' ? row.ticket : 0);
      return;
    }
    if (
      row.type === 'saveJiraAuth' &&
      typeof row.parentId === 'string' &&
      typeof row.email === 'string' &&
      typeof row.token === 'string' &&
      typeof row.site === 'string'
    ) {
      await this.saveJiraSecrets(row.email, row.token, row.site, row.parentId);
      return;
    }
    if (row.type === 'searchJiraEpics' && typeof row.query === 'string') {
      await this.searchJiraEpics(row.query, typeof row.ticket === 'number' ? row.ticket : 0);
      return;
    }
    if (row.type === 'rememberJiraEpic' && typeof row.name === 'string' && typeof row.url === 'string') {
      await this.rememberJiraEpic(row.name, row.url);
      return;
    }
    if (row.type === 'forgetJiraEpic' && typeof row.url === 'string') {
      await this.forgetJiraEpic(row.url);
      return;
    }
    if (
      row.type === 'createJiraIssue' &&
      typeof row.parentId === 'string' &&
      typeof row.url === 'string' &&
      typeof row.title === 'string' &&
      typeof row.body === 'string'
    ) {
      await this.createJiraIssue(
        row.parentId,
        row.url,
        row.title,
        row.body,
        typeof row.issueType === 'string' ? row.issueType : '',
        typeof row.ticket === 'number' ? row.ticket : 0,
        row.parts,
        row.attach,
      );
      return;
    }
    if (
      row.type === 'updateJiraIssue' &&
      typeof row.parentId === 'string' &&
      typeof row.issueUrl === 'string' &&
      typeof row.url === 'string' &&
      typeof row.title === 'string' &&
      typeof row.body === 'string'
    ) {
      await this.updateJiraIssue(
        row.parentId,
        row.issueUrl,
        row.url,
        row.title,
        row.body,
        typeof row.issueType === 'string' ? row.issueType : '',
        typeof row.ticket === 'number' ? row.ticket : 0,
        row.parts,
        row.attach,
        row.drop,
      );
      return;
    }
    if (row.type === 'loadOlderReplies' && typeof row.id === 'string') {
      await this.loadOlderReplies(row.id);
      return;
    }
    if (row.type === 'rewrite') {
      this.startRewrite(row);
      return;
    }
    if (row.type === 'send') {
      await this.send(
        typeof row.text === 'string' ? row.text : '',
        stringList(row.targetIds),
        row.betaFix === true,
        typeof row.dialog === 'string' ? row.dialog : null,
        row.publish === true,
        row.release === true,
        row.thanks === true,
        fixPlatform(row.platform),
      );
    }
    if (row.type === 'setEnabled' && typeof row.id === 'string' && typeof row.fixId === 'number') {
      await this.setEnabled(row.id, row.fixId, row.enabled === true, row.webhook === true);
    }
    if (
      row.type === 'setFlag' &&
      typeof row.id === 'string' &&
      typeof row.fixId === 'number' &&
      (row.field === 'release' || row.field === 'thanks')
    ) {
      await this.setFlag(row.id, row.fixId, row.field, row.value === true, row.webhook === true);
    }
    if (row.type === 'setDuplicate' && typeof row.id === 'string' && typeof row.value === 'boolean') {
      await this.setDuplicate(row.id, row.value);
    }
    if (row.type === 'editFix' && typeof row.id === 'string' && typeof row.fixId === 'number') {
      await this.editFix(
        row.id,
        row.fixId,
        typeof row.text === 'string' ? row.text : '',
        typeof row.dialog === 'string' ? row.dialog : null,
        fixPlatform(row.platform),
        row.webhook === true,
      );
    }
    if (row.type === 'attachFix' && typeof row.id === 'string' && typeof row.fixId === 'number') {
      await this.attachFix(row.id, row.fixId, asInt(row.ticket) ?? undefined);
    }
  }

  private async login(key: string, password: string): Promise<void> {
    if (this.busy) {
      return;
    }
    const publishable = key.trim();
    const pass = password.trim();
    const credentials = credentialError(publishable, pass);
    if (credentials) {
      this.post({ type: 'auth', error: credentials });
      return;
    }
    this.busy = true;
    this.post({ type: 'auth', busy: true });
    try {
      const seal = adminSeal(publishable, pass);
      const session = await loadSession(publishable, seal);
      if (this.disposed) {
        return;
      }
      if (!session.ok) {
        this.post({
          type: 'auth',
          error: session.reason === 'rejected' ? WRONG_CREDENTIALS : PROFILE_ERROR,
          busy: false,
        });
        return;
      }
      try {
        await this.secrets.store(PUBLISHABLE_KEY, publishable);
        await this.secrets.store(ADMIN_SEAL, seal);
      } catch {
        if (!this.disposed) {
          this.post({ type: 'auth', error: PROFILE_ERROR, busy: false });
        }
        return;
      }
      await this.enter(publishable, session, seal);
    } finally {
      this.busy = false;
    }
  }

  private async resume(publishable: string, seal: string): Promise<void> {
    if (this.busy) {
      return;
    }
    this.busy = true;
    this.post({ type: 'auth', key: publishable, busy: true });
    try {
      const session = await loadSession(publishable, seal);
      if (this.disposed) {
        return;
      }
      if (!session.ok) {
        if (session.reason === 'rejected') {
          await this.forgetSeal();
        }
        if (!this.disposed) {
          this.applyTabTitle('');
          this.post({
            type: 'auth',
            key: publishable,
            error: session.reason === 'rejected' ? '' : PROFILE_ERROR,
            busy: false,
          });
        }
        return;
      }
      await this.enter(publishable, session, seal);
    } finally {
      this.busy = false;
    }
  }

  private async enter(publishable: string, session: ReadySession, adminHash: string): Promise<void> {
    const stored = await readConfig(this.folder);
    if (this.disposed) {
      return;
    }
    if (stored) {
      this.profiles = stored.profiles;
      this.hooks = stored.hooks;
      this.jiraEpics = stored.jiraEpics;
    }
    const legacy = this.rememberedKey === publishable ? (stored?.activeProjectId ?? null) : null;
    this.key = publishable;
    this.adminHash = adminHash;
    this.rememberedKey = publishable;
    this.session = session;
    this.prefs = prefsFor(this.profiles, session.admin.id_profile, legacy);
    this.syncTabTitle();
    await this.refreshAdmins();
    await this.reloadChannel();
  }

  private async readSeal(): Promise<string> {
    try {
      return ((await this.secrets.get(ADMIN_SEAL)) ?? '').trim();
    } catch {
      return '';
    }
  }

  private async logout(): Promise<void> {
    this.pollGeneration += 1;
    this.clearPollTimers();
    this.session = undefined;
    this.adminHash = '';
    this.key = '';
    this.rememberedKey = '';
    this.profiles = {};
    this.hooks = {};
    this.prefs = defaultPrefs();
    this.admins = [];
    this.shell = undefined;
    this.latest = undefined;
    this.settings?.dispose();
    this.settings = undefined;
    this.clearChannel();
    this.fixView = undefined;
    try {
      await this.secrets.delete(PUBLISHABLE_KEY);
    } catch {
      // The next launch finds no key.
    }
    try {
      await this.secrets.delete(ADMIN_SEAL);
    } catch {
      // The next launch finds no hash.
    }
    await deleteConfig(this.folder);
    this.syncTabTitle();
    if (!this.disposed) {
      this.post({ type: 'auth', key: '' });
    }
  }

  private async forgetSeal(): Promise<void> {
    this.adminHash = '';
    try {
      await this.secrets.delete(ADMIN_SEAL);
    } catch {
      // The next launch tries this seal once more.
    }
  }

  private async submitProfilePassword(idProfile: number | null, password: string): Promise<void> {
    if (this.busy) {
      return;
    }
    const pass = password.trim();
    if (idProfile === null || !this.key || !pass) {
      this.post({ type: 'profileKey', error: WRONG_PASSWORD });
      return;
    }
    if (pass.length < 3) {
      this.post({ type: 'profileKey', error: SHORT_PASSWORD });
      return;
    }
    this.busy = true;
    try {
      const session = await loadSession(this.key, adminSeal(this.key, pass));
      if (this.disposed) {
        return;
      }
      if (!session.ok) {
        this.post({ type: 'profileKey', error: session.reason === 'rejected' ? WRONG_PASSWORD : PROFILE_ERROR });
        return;
      }
      if (session.admin.id_profile !== idProfile) {
        this.post({ type: 'profileKey', error: WRONG_PASSWORD });
        return;
      }
      const seal = adminSeal(this.key, pass);
      try {
        await this.secrets.store(ADMIN_SEAL, seal);
      } catch {
        if (!this.disposed) {
          this.post({ type: 'profileKey', error: PROFILE_ERROR });
        }
        return;
      }
      this.adminHash = seal;
      this.session = session;
      this.prefs = prefsFor(this.profiles, idProfile, null);
      await this.refreshAdmins();
      await this.reloadChannel();
    } finally {
      this.busy = false;
    }
  }

  private async createAccount(
    nickname: string,
    key: string,
    password: string,
    discord: string,
    code: string,
  ): Promise<void> {
    if (this.busy) {
      return;
    }
    const name = nickname.trim();
    const publishable = key.trim();
    const pass = password.trim();
    const discordId = discord.trim();
    const proof = code.trim();
    const credentials = credentialError(publishable, pass);
    if (credentials) {
      this.post({ type: 'auth', error: credentials });
      return;
    }
    if (!name) {
      this.post({ type: 'auth', error: ENTER_NAME });
      return;
    }
    if (!/^\d{5,}$/.test(discordId)) {
      this.post({ type: 'auth', error: DISCORD_ID });
      return;
    }
    this.busy = true;
    this.post({ type: 'auth', busy: true });
    let ready = false;
    try {
      const result = await createAdminProfile(publishable, {
        nickname: name,
        adminHash: adminSeal(publishable, pass),
        discordId,
        code: proof,
      });
      if (this.disposed) {
        return;
      }
      if (!result.ok) {
        this.post({ type: 'auth', error: createFailure(result), busy: false });
        return;
      }
      ready = true;
    } catch {
      if (!this.disposed) {
        this.post({ type: 'auth', error: `${CREATE_FAILED}. Code 6`, busy: false });
      }
    } finally {
      this.busy = false;
    }
    if (ready && !this.disposed) {
      await this.login(publishable, pass);
    }
  }

  private openSeal(): void {
    if (!this.seal) {
      this.seal = new BetaSeal(this.extensionUri, {
        copyMessages: (from, to, limit) => this.copyDiscordMessages(from, to, limit),
        clearMessages: (channel, limit) => this.clearDiscordMessages(channel, limit),
        clearTables: (key, code, scope) => this.clearBetaTables(key, code, scope),
      });
    }
    this.seal.open(this.key);
    this.seal.setProjectReady(this.token !== '');
  }

  private async copyDiscordMessages(from: string, to: string, limit: number): Promise<string> {
    const source = from.trim();
    const target = to.trim();
    if (!/^\d{5,}$/.test(source) || !/^\d{5,}$/.test(target)) {
      return 'Нужен id канала Discord.';
    }
    if (source === target) {
      return 'Нужны два разных канала.';
    }
    if (!this.token) {
      return 'Проект не выбран.';
    }
    const answer = await vscode.window.showInformationMessage('Вы уверены?', { modal: true }, 'Да');
    if (answer !== 'Да' || this.disposed) {
      return '';
    }
    if (!this.token) {
      return 'Проект не выбран.';
    }
    const report = await copyRecentMessages(this.token, source, target, limit);
    return this.disposed ? '' : formatCopyReport(report);
  }

  private async clearDiscordMessages(channel: string, limit: number): Promise<string> {
    const id = channel.trim();
    if (!/^\d{5,}$/.test(id)) {
      return 'Нужен id канала Discord.';
    }
    if (!this.token) {
      return 'Проект не выбран.';
    }
    const answer = await vscode.window.showInformationMessage('Вы уверены?', { modal: true }, 'Да');
    if (answer !== 'Да' || this.disposed) {
      return '';
    }
    if (!this.token) {
      return 'Проект не выбран.';
    }
    const report = await clearRecentMessages(this.token, id, limit);
    return this.disposed ? '' : formatClearReport(report);
  }

  private async clearBetaTables(
    key: string,
    code: string,
    scope: 'users' | 'fixes' | 'projects',
  ): Promise<{ text: string; ok: boolean }> {
    const apiKey = key.trim();
    const proof = code.trim();
    if (!apiKey || !proof) {
      return { text: 'Введите ключ и проверочный код', ok: false };
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(proof)) {
      return { text: 'Проверочный код не подошёл', ok: false };
    }
    const answer = await vscode.window.showInformationMessage(
      scope === 'projects'
        ? 'Стереть проекты, пользователей, роли, релизные фиксы и их связи? Это нельзя отменить.'
        : scope === 'users'
          ? 'Стереть пользователей, роли, релизные фиксы и их связи? Это нельзя отменить.'
          : 'Стереть релизные фиксы и их связи? Это нельзя отменить.',
      { modal: true },
      'Очистить',
    );
    if (answer !== 'Очистить' || this.disposed) {
      return { text: '', ok: false };
    }
    const result = await clearBetaFeedback(apiKey, proof, scope);
    if (this.disposed) {
      return { text: '', ok: false };
    }
    if (result.ok) {
      return {
        text: scope === 'projects'
          ? 'Проекты очищены'
          : scope === 'users'
            ? 'Пользователи очищены'
            : 'Релизные фиксы очищены',
        ok: true,
      };
    }
    if (result.reason === 'rejected') {
      return { text: 'Проверочный код не подошёл', ok: false };
    }
    return { text: 'Не удалось очистить.', ok: false };
  }

  private openProfileEdit(): void {
    const admin = this.session?.admin;
    if (!admin || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      return;
    }
    this.post({
      type: 'profileEdit',
      nickname: admin.nickname,
      discordId: admin.id_discord_profile,
    });
  }

  private async saveProfile(nickname: string, discordId: string): Promise<void> {
    const admin = this.session?.admin;
    if (!admin || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      this.post({ type: 'profileEditError', message: HASH_REJECTED });
      return;
    }
    const nextNick = nickname.trim();
    const nextDiscord = discordId.trim();
    if (!nextNick) {
      this.post({ type: 'profileEditError', message: ENTER_NAME });
      return;
    }
    if (!/^\d{5,}$/.test(nextDiscord)) {
      this.post({ type: 'profileEditError', message: DISCORD_ID });
      return;
    }
    const saved = await updateBetaProfile(this.key, this.adminHash, nextNick, nextDiscord);
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      this.post({
        type: 'profileEditError',
        message:
          saved.reason === 'duplicate'
            ? DISCORD_TAKEN
            : saved.reason === 'rejected'
              ? HASH_REJECTED
              : PROJECT_SAVE_FAILED,
      });
      return;
    }
    const discordChanged = admin.id_discord_profile !== nextDiscord;
    admin.nickname = nextNick;
    admin.id_discord_profile = nextDiscord;
    if (discordChanged) {
      this.prefs = { ...clonePrefs(this.prefs), discord: null };
    }
    const listed = this.admins.find((item) => item.id_profile === admin.id_profile);
    if (listed) {
      listed.nickname = nextNick;
    }
    const stored = await this.persist();
    if (this.disposed) {
      return;
    }
    this.postShell();
    if (!stored) {
      this.post({ type: 'profileEditError', message: PROFILE_ERROR });
      return;
    }
    this.post({ type: 'profileEditSaved' });
    if (discordChanged) {
      void this.ensureFace();
    }
  }

  private openProjectEdit(id: number | null): void {
    const session = this.session;
    if (!session || id === null || !this.managesProject(id)) {
      return;
    }
    const project = session.projects.find((item) => item.id === id);
    if (!project) {
      return;
    }
    this.post({
      type: 'projectEdit',
      id: project.id,
      title: project.title,
      idChannel: project.id_channel,
      idChannelFix: project.id_channel_fix,
      token: project.token,
      canEditRights: mayEditProjectRights(session.rules, project.id_project),
      testEnv: project.isProd !== true,
      testEnvLocked: true,
    });
  }

  private canOpenCreate(): boolean {
    const session = this.session;
    if (!session) {
      return false;
    }
    const { prod, test } = session.slots;
    if (prod && test) {
      return false;
    }
    if (!prod && !test) {
      return true;
    }
    return mayCreateProject(session.rules);
  }

  private createToggle(): { testEnv: boolean; testEnvLocked: boolean } {
    const slots = this.session?.slots;
    if (slots?.prod && !slots.test) {
      return { testEnv: true, testEnvLocked: true };
    }
    if (slots?.test && !slots.prod) {
      return { testEnv: false, testEnvLocked: true };
    }
    return { testEnv: true, testEnvLocked: false };
  }

  private openProjectCreate(): void {
    const session = this.session;
    if (!session || !this.canOpenCreate()) {
      return;
    }
    const toggle = this.createToggle();
    this.post({
      type: 'projectEdit',
      creating: true,
      id: 0,
      title: '',
      idChannel: '',
      idChannelFix: '',
      token: '',
      canEditRights: false,
      testEnv: toggle.testEnv,
      testEnvLocked: toggle.testEnvLocked,
    });
  }

  private async loadProjectRights(id: number | null): Promise<void> {
    const session = this.session;
    if (!session || id === null || !this.canEditProjectRights(id) || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      this.post({ type: 'projectRightsError', message: HASH_REJECTED });
      return;
    }
    const listed = await listBetaProjectRights(this.key, this.adminHash, id);
    if (this.disposed) {
      return;
    }
    if (!listed.ok) {
      this.post({
        type: 'projectRightsError',
        message: listed.reason === 'rejected' ? HASH_REJECTED : RIGHTS_LOAD_FAILED,
      });
      return;
    }
    await this.refreshAdmins();
    if (this.disposed) {
      return;
    }
    const byProfile = new Map<
      number,
      { idProfile: number; nickname: string; rights: { family: string; level: number }[]; listed: boolean }
    >();
    for (const profile of listed.profiles) {
      byProfile.set(profile.id_profile, {
        idProfile: profile.id_profile,
        nickname: profile.nickname,
        rights: profile.rights,
        listed: true,
      });
    }
    for (const admin of this.admins) {
      const row = byProfile.get(admin.id_profile);
      if (row) {
        if (!row.nickname) {
          row.nickname = admin.nickname;
        }
        continue;
      }
      byProfile.set(admin.id_profile, {
        idProfile: admin.id_profile,
        nickname: admin.nickname,
        rights: [],
        listed: false,
      });
    }
    this.post({
      type: 'projectRights',
      id,
      selfId: session.admin.id_profile,
      profiles: [...byProfile.values()],
    });
  }

  private async saveProjectRights(id: number | null, profiles: unknown): Promise<void> {
    const session = this.session;
    if (!session || id === null || !this.canEditProjectRights(id) || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      this.post({ type: 'projectRightsError', message: HASH_REJECTED });
      return;
    }
    const saved = await saveBetaProjectRights(this.key, this.adminHash, id, profiles);
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      this.post({
        type: 'projectRightsError',
        message: saved.reason === 'rejected' ? HASH_REJECTED : PROJECT_SAVE_FAILED,
      });
      return;
    }
    const next = await loadSession(this.key, this.adminHash);
    if (this.disposed) {
      return;
    }
    if (!next.ok) {
      this.post({ type: 'projectRightsError', message: PROFILE_ERROR });
      return;
    }
    this.session = next;
    const project = pickProject(next.projects, this.prefs.activeProjectId);
    this.prefs = { ...clonePrefs(this.prefs), activeProjectId: project?.id ?? null };
    const stored = await this.persist();
    if (this.disposed) {
      return;
    }
    if (!stored) {
      this.post({ type: 'projectRightsError', message: PROFILE_ERROR });
      return;
    }
    if (!project) {
      this.pollGeneration += 1;
      this.clearPollTimers();
      this.clearChannel();
      this.postShell();
      this.post({ type: 'status', text: NO_PROJECTS });
    } else {
      this.postShell();
    }
    this.post({ type: 'projectRightsSaved' });
  }

  private async saveProject(
    id: number | null,
    title: string,
    channel: string,
    fix: string,
    token: string,
  ): Promise<void> {
    const session = this.session;
    if (!session || id === null || !this.managesProject(id) || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      this.post({ type: 'projectEditError', message: HASH_REJECTED });
      return;
    }
    const project = session.projects.find((item) => item.id === id);
    if (!project) {
      this.post({ type: 'projectEditError', message: HASH_REJECTED });
      return;
    }
    const nextTitle = title.trim();
    const nextChannel = channel.trim();
    const nextFix = fix.trim();
    const nextToken = token.trim();
    const invalid = projectFieldError(nextTitle, nextChannel, nextFix, nextToken);
    if (invalid) {
      this.post({ type: 'projectEditError', message: invalid });
      return;
    }
    const saved = await updateBetaProject(this.key, this.adminHash, {
      id: project.id,
      title: nextTitle,
      id_channel: nextChannel,
      id_channel_fix: nextFix,
      token: nextToken,
    });
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      this.post({
        type: 'projectEditError',
        message: saved.reason === 'rejected' ? HASH_REJECTED : PROJECT_SAVE_FAILED,
      });
      return;
    }
    const feedChanged =
      project.id_channel !== nextChannel || project.id_channel_fix !== nextFix || project.token !== nextToken;
    const active = this.prefs.activeProjectId === project.id;
    project.title = nextTitle;
    project.id_channel = nextChannel;
    project.id_channel_fix = nextFix;
    project.token = nextToken;
    const stored = await this.persist();
    if (this.disposed) {
      return;
    }
    this.postShell();
    if (!stored) {
      this.post({ type: 'projectEditError', message: PROFILE_ERROR });
      return;
    }
    this.post({ type: 'projectEditSaved' });
    if (active && feedChanged) {
      await this.reloadChannel();
    }
  }

  private async createProject(
    title: string,
    channel: string,
    fix: string,
    token: string,
    testEnv: boolean,
  ): Promise<void> {
    const session = this.session;
    if (!session || !this.canOpenCreate() || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      this.post({ type: 'projectEditError', message: HASH_REJECTED });
      return;
    }
    const toggle = this.createToggle();
    if ((toggle.testEnvLocked && testEnv !== toggle.testEnv) || (testEnv && session.slots.test) || (!testEnv && session.slots.prod)) {
      this.post({ type: 'projectEditError', message: PROJECT_SLOT_TAKEN });
      return;
    }
    const nextTitle = title.trim();
    const nextChannel = channel.trim();
    const nextFix = fix.trim();
    const nextToken = token.trim();
    const invalid = projectFieldError(nextTitle, nextChannel, nextFix, nextToken);
    if (invalid) {
      this.post({ type: 'projectEditError', message: invalid });
      return;
    }
    const [bugsGuild, fixGuild] = await Promise.all([
      channelGuildId(nextToken, nextChannel),
      channelGuildId(nextToken, nextFix),
    ]);
    if (this.disposed) {
      return;
    }
    if (!this.session || !this.canOpenCreate()) {
      this.post({ type: 'projectEditError', message: HASH_REJECTED });
      return;
    }
    if (!bugsGuild || !fixGuild) {
      const fields = [
        ...(!bugsGuild ? ['bugs'] : []),
        ...(!fixGuild ? ['fix'] : []),
        ...(!bugsGuild && !fixGuild ? ['token'] : []),
      ];
      this.post({ type: 'projectEditError', message: PROJECT_DISCORD, fields });
      return;
    }
    const saved = await insertBetaProject(this.key, this.adminHash, {
      title: nextTitle,
      id_channel: nextChannel,
      id_channel_fix: nextFix,
      token: nextToken,
      is_prod: !testEnv,
    });
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      const message =
        saved.reason === 'rejected'
          ? HASH_REJECTED
          : saved.reason === 'title'
            ? PROJECT_TITLE_TAKEN
          : saved.reason === 'channel'
            ? PROJECT_CHANNEL_TAKEN
            : saved.reason === 'slot'
              ? PROJECT_SLOT_TAKEN
              : PROJECT_SAVE_FAILED;
      this.post({ type: 'projectEditError', message });
      return;
    }
    const next = await loadSession(this.key, this.adminHash);
    if (this.disposed) {
      return;
    }
    if (!next.ok) {
      this.post({ type: 'projectEditError', message: PROFILE_ERROR });
      return;
    }
    const project = next.projects.find((item) => item.id === saved.id);
    if (!project) {
      this.session = next;
      this.postShell();
      this.post({ type: 'projectEditError', message: PROFILE_ERROR });
      return;
    }
    this.session = next;
    this.prefs = { ...clonePrefs(this.prefs), activeProjectId: project.id };
    if (!(await this.persist())) {
      if (!this.disposed) {
        this.post({ type: 'projectEditError', message: PROFILE_ERROR });
      }
      return;
    }
    if (this.disposed) {
      return;
    }
    this.post({ type: 'projectEditSaved' });
    await this.reloadChannel();
  }

  private async selectProject(id: number | null): Promise<void> {
    if (!this.session || id === null || !this.session.projects.some((project) => project.id === id)) {
      return;
    }
    if (this.prefs.activeProjectId === id) {
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), activeProjectId: id };
    await this.reloadChannel();
  }

  private async toggleLock(id: string): Promise<void> {
    if (!this.session || !id) {
      return;
    }
    const locks = new Set(this.prefs.locks);
    if (locks.has(id)) {
      locks.delete(id);
    } else {
      locks.add(id);
    }
    this.prefs = { ...clonePrefs(this.prefs), locks: [...locks] };
    if (!(await this.persist())) {
      return;
    }
    this.noteShell();
    this.post({ type: 'locks', locks: this.prefs.locks });
  }

  private async setFont(field: FontField, value: number): Promise<void> {
    if (!this.session) {
      return;
    }
    const next = applyFont(this.prefs, field, value);
    if (
      next.fontPage === this.prefs.fontPage &&
      next.fontChip === this.prefs.fontChip &&
      next.fontQuote === this.prefs.fontQuote &&
      next.fontScale === this.prefs.fontScale
    ) {
      return;
    }
    this.prefs = next;
    if (!(await this.persist())) {
      return;
    }
    const fonts = fontsOf(this.prefs);
    this.noteShell();
    this.post({ type: 'fonts', fonts });
    this.settings?.push(this.prefs);
  }

  private async setPoll(field: PollField, value: number): Promise<void> {
    if (!this.session) {
      return;
    }
    const next = snapPollSec(value);
    if (this.prefs[field] === next) {
      this.settings?.push(this.prefs);
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), [field]: next };
    if (!(await this.persist())) {
      return;
    }
    this.settings?.push(this.prefs);
    this.armPollTimers();
  }

  private async setPageSize(field: PageSizeField, value: number): Promise<void> {
    if (!this.session) {
      return;
    }
    const next = snapPageSize(value);
    if (this.prefs[field] === next) {
      this.settings?.push(this.prefs);
      this.postPageSizes();
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), [field]: next };
    if (!(await this.persist())) {
      return;
    }
    this.settings?.push(this.prefs);
    this.postPageSizes();
  }

  private postPageSizes(): void {
    this.post({
      type: 'pageSizes',
      bagsPageSize: this.prefs.bagsPageSize,
      fixesPageSize: this.prefs.fixesPageSize,
    });
  }

  private async setBagsShowThread(value: boolean): Promise<void> {
    if (!this.session) {
      return;
    }
    if (this.prefs.bagsShowThread === value) {
      this.postBagsShowThread();
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), bagsShowThread: value };
    if (!(await this.persist())) {
      return;
    }
    this.settings?.push(this.prefs);
    this.postBagsShowThread();
  }

  private postBagsShowThread(): void {
    this.post({ type: 'bagsShowThread', value: this.prefs.bagsShowThread });
  }

  private async setOpenLinksInCursor(value: boolean): Promise<void> {
    if (!this.session || this.prefs.openLinksInCursor === value) {
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), openLinksInCursor: value };
    if (!(await this.persist())) {
      return;
    }
    this.settings?.push(this.prefs);
  }

  private async setOpenTaskLinksInIde(value: boolean): Promise<void> {
    if (!this.session || this.prefs.openTaskLinksInIde === value) {
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), openTaskLinksInIde: value };
    if (!(await this.persist())) {
      return;
    }
    this.settings?.push(this.prefs);
  }

  private async setTextModel(value: string): Promise<void> {
    const next = value.trim().toLowerCase();
    if (!this.session || this.prefs.textModel === next) {
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), textModel: next };
    if (!(await this.persist())) {
      return;
    }
    this.settings?.push(this.prefs);
  }

  private async setTextSkillPath(value: string): Promise<void> {
    const next = value.trim();
    if (!this.session || this.prefs.textSkillPath === next) {
      return;
    }
    this.prefs = { ...clonePrefs(this.prefs), textSkillPath: next };
    if (!(await this.persist())) {
      return;
    }
    this.settings?.push(this.prefs);
  }

  private async listSettingsDir(seq: number, rel: string): Promise<void> {
    const listed = await listWorkspaceDirectory(this.folder, rel);
    if (this.disposed) {
      return;
    }
    this.settings?.showDir({ seq, ...listed });
  }

  private async downloadTextSkill(): Promise<void> {
    const uri = vscode.Uri.joinPath(this.extensionUri, 'docs', TEXT_SKILL_DOC);
    let text: string;
    try {
      text = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8');
    } catch {
      void vscode.window.showErrorMessage('BetaFix: не удалось прочитать скилл');
      return;
    }
    const picked = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      defaultUri: this.folder,
      openLabel: 'Скачать скилл',
      title: 'Скачать скилл',
    });
    const parent = picked?.[0];
    if (!parent) {
      return;
    }
    const dir = vscode.Uri.joinPath(parent, TEXT_SKILL_FOLDER);
    try {
      await vscode.workspace.fs.createDirectory(dir);
      await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(dir, 'SKILL.md'), Buffer.from(text, 'utf8'));
    } catch {
      void vscode.window.showErrorMessage('BetaFix: не удалось записать скилл');
    }
  }

  private startRewrite(row: Record<string, unknown>): void {
    const field = typeof row.field === 'string' ? row.field : '';
    const id = typeof row.id === 'number' && Number.isSafeInteger(row.id) ? row.id : 0;
    const action = typeof row.action === 'string' ? row.action : '';
    const tone = typeof row.tone === 'string' ? row.tone : '';
    const text = typeof row.text === 'string' ? row.text : '';
    const reply = row.mode === 'reply';
    const variant = typeof row.variant === 'number' && Number.isSafeInteger(row.variant) ? row.variant : 0;
    const previous = typeof row.previous === 'string' ? row.previous : '';
    const fail = (notice: string) => {
      this.post({ type: 'rewriteResult', field, id, ok: false, notice });
    };
    if (!TEXT_FIELDS.has(field) || id < 1 || !isTextAction(action) || !text.trim()) {
      fail('Не удалось поправить текст');
      return;
    }
    if (reply && (action !== 'suggest' || (field !== 'talk' && field !== 'fix'))) {
      fail('Для ответа доступен только пункт «Предложить вариант»');
      return;
    }
    if (action === 'suggest' && !isTextTone(tone)) {
      fail('Выберите тон');
      return;
    }
    if (this.textRuns.has(field)) {
      fail('Правка этого поля уже идёт');
      return;
    }
    const skillPath = this.prefs.textSkillPath.trim();
    if (!skillPath) {
      fail('Укажите путь к скиллу в настройках');
      return;
    }
    this.textRuns.set(field, id);
    const model = this.prefs.textModel.trim();
    void this.runRewrite(
      field,
      id,
      action,
      action === 'suggest' && isTextTone(tone) ? tone : undefined,
      text,
      skillPath,
      model,
      reply,
      variant,
      previous,
    );
  }

  private async runRewrite(
    field: string,
    id: number,
    action: 'summarize' | 'proofread' | 'suggest' | 'improve',
    tone: 'pragmatic' | 'business' | 'casual' | undefined,
    text: string,
    skillPath: string,
    model: string,
    reply = false,
    variant = 0,
    previous = '',
  ): Promise<void> {
    const promptPath = path.isAbsolute(skillPath) ? skillPath : path.join(this.folder.fsPath, skillPath);
    try {
      const result = await runTextAsk({
        cwd: this.folder.fsPath,
        model,
        prompt: buildTextPrompt({ skillPath: promptPath, action, tone, text, reply, variant, previous }),
      });
      if (this.disposed || this.textRuns.get(field) !== id) {
        return;
      }
      if (result.ok) {
        const cleaned = cleanFieldAnswer(result.answer, text);
        if (!cleaned) {
          this.post({ type: 'rewriteResult', field, id, ok: false, notice: 'Не удалось поправить текст' });
          return;
        }
        result.report('текст подставлен', true);
        this.post({ type: 'rewriteResult', field, id, ok: true, text: cleaned });
        return;
      }
      this.post({
        type: 'rewriteResult',
        field,
        id,
        ok: false,
        notice: result.message || 'Не удалось поправить текст',
      });
    } catch {
      if (!this.disposed && this.textRuns.get(field) === id) {
        this.post({ type: 'rewriteResult', field, id, ok: false, notice: 'Не удалось поправить текст' });
      }
    } finally {
      if (this.textRuns.get(field) === id) {
        this.textRuns.delete(field);
      }
    }
  }

  /** Text, avatar and name of the message linked from a beta_fix chip. */
  private async loadFix(id: string, url: string): Promise<void> {
    const ref = discordMessageRef(url);
    if (!/^\d{5,}$/.test(id) || !this.token || !ref) {
      this.post({ type: 'fixBody', id, ok: false });
      return;
    }
    const message = await readMessage(this.token, ref.channelId, ref.messageId);
    if (this.disposed) {
      return;
    }
    if (!message) {
      this.post({ type: 'fixBody', id, ok: false });
      return;
    }
    this.post({
      type: 'fixBody',
      id,
      ok: true,
      name: message.name,
      avatar: message.avatar,
      text: message.text,
    });
  }

  /** Profile and thanks links: IDE browser, or a confirm then the system browser. */
  private async confirmOpenLink(url: string): Promise<void> {
    if (this.prefs.openLinksInCursor) {
      await this.openLinkUrl(url, true);
      return;
    }
    const answer = await vscode.window.showInformationMessage(
      'Открыть ссылку в браузере?',
      { modal: true },
      'Открыть',
    );
    if (answer === 'Открыть') {
      await this.openLinkUrl(url, false);
    }
  }

  private async openLinkUrl(url: string, inIde: boolean): Promise<void> {
    try {
      const uri = vscode.Uri.parse(url);
      if (uri.scheme !== 'http' && uri.scheme !== 'https') {
        return;
      }
      if (inIde) {
        await vscode.commands.executeCommand('simpleBrowser.show', uri.toString(true));
        return;
      }
      await vscode.env.openExternal(uri);
    } catch {
      // ignore bad urls
    }
  }

  private async openSettings(): Promise<void> {
    if (!this.session) {
      return;
    }
    if (!this.settings) {
      this.settings = new BetaSettings(
        (field, value) => {
          this.chain = this.chain.then(() => this.setFont(field, value)).catch(() => undefined);
        },
        (field, value) => {
          this.chain = this.chain.then(() => this.setPoll(field, value)).catch(() => undefined);
        },
        (value) => {
          this.chain = this.chain.then(() => this.setOpenLinksInCursor(value)).catch(() => undefined);
        },
        (field, value) => {
          this.chain = this.chain.then(() => this.setPageSize(field, value)).catch(() => undefined);
        },
        (value) => {
          this.chain = this.chain.then(() => this.setOpenTaskLinksInIde(value)).catch(() => undefined);
        },
        (value) => {
          this.chain = this.chain.then(() => this.setTextModel(value)).catch(() => undefined);
        },
        (value) => {
          this.chain = this.chain.then(() => this.setTextSkillPath(value)).catch(() => undefined);
        },
        () => {
          this.chain = this.chain.then(() => this.downloadTextSkill()).catch(() => undefined);
        },
        (seq, rel) => {
          void this.listSettingsDir(seq, rel);
        },
        (email, token, site) => {
          this.chain = this.chain.then(() => this.saveJiraSecrets(email, token, site)).catch(() => undefined);
        },
        (url) => {
          this.chain = this.chain.then(() => this.forgetJiraEpic(url)).catch(() => undefined);
        },
        (token) => {
          this.chain = this.chain.then(() => this.saveSearchToken(token)).catch(() => undefined);
        },
      );
    }
    const jira = await this.jiraSettingsView();
    const searchToken = await this.readSearchToken();
    if (this.disposed) {
      return;
    }
    this.settings.setSearchToken(searchToken);
    this.settings.open(this.prefs, jira);
  }

  private async readSearchToken(): Promise<string> {
    try {
      return ((await this.secrets.get(SEARCH_TOKEN)) ?? '').trim();
    } catch {
      return '';
    }
  }

  private async saveSearchToken(token: string): Promise<void> {
    const next = token.replace(/[\r\n]/g, '').trim();
    try {
      if (next) {
        await this.secrets.store(SEARCH_TOKEN, next);
      } else {
        await this.secrets.delete(SEARCH_TOKEN);
      }
    } catch {
      const stored = await this.readSearchToken();
      this.settings?.setSearchToken(stored, SEARCH_SECRET);
      return;
    }
    this.settings?.setSearchToken(next);
  }

  private async refreshAdmins(): Promise<void> {
    if (!this.session) {
      return;
    }
    const listed = await listActiveAdmins(this.key, this.adminHash);
    const rows = listed.ok ? [...listed.admins] : [];
    const admin = this.session.admin;
    if (!rows.some((row) => row.id_profile === admin.id_profile)) {
      rows.unshift({ id: admin.id, id_profile: admin.id_profile, nickname: admin.nickname });
    }
    this.admins = rows;
  }

  private async reloadChannel(options?: { keepSearch?: boolean; only?: 'bags' | 'fixes' }): Promise<void> {
    const session = this.session;
    if (!session) {
      return;
    }
    const only = options?.only;
    const keepBags = (options?.keepSearch === true && this.searchHold.bags) || only === 'fixes';
    const keepFixes = (options?.keepSearch === true && this.searchHold.fixes) || only === 'bags';
    if (!options?.keepSearch && !only) {
      this.dropSearch();
    }
    const project = pickProject(session.projects, this.prefs.activeProjectId);
    this.prefs = { ...clonePrefs(this.prefs), activeProjectId: project?.id ?? null };
    if (!(await this.persist())) {
      return;
    }
    if (this.disposed) {
      return;
    }
    this.pollGeneration += 1;
    const generation = this.pollGeneration;
    this.clearPollTimers();
    this.settings?.push(this.prefs);
    if (!project) {
      this.clearChannel();
      this.postShell();
      this.post({ type: 'status', text: NO_PROJECTS });
      return;
    }
    this.channelId = project.id_channel;
    this.fixChannelId = project.id_channel_fix;
    this.guildId = '';
    this.token = project.token;
    this.seal?.setProjectReady(true);
    if (!keepFixes) {
      this.resetFixes();
      this.postFix([], 'replace', false);
    }
    await this.ensureFace();
    let askDiscord = false;
    if (!keepBags) {
      this.threads.clear();
      this.opening.clear();
      this.loadingReplies.clear();
      this.chips = [];
      this.hasMore = false;
      this.fetchOldest = '';
      this.fetchNewest = '';
      this.postShell();
      this.post({ type: 'status', text: '', spin: true });
      const page = await this.pullVisible(this.sortOldestBags ? { after: '0' } : undefined);
      if (this.disposed || generation !== this.pollGeneration) {
        return;
      }
      askDiscord = !page.ok && discordUnauthorized(page.detail) && this.managesProject(project.id);
      if (!page.ok) {
        this.post({ type: 'status', text: askDiscord ? NO_DATA : dataError(page.detail) });
      } else {
        this.threads.clear();
        this.opening.clear();
        this.loadingReplies.clear();
        this.chips = page.chips;
        this.hasMore = page.hasMore;
        if (page.chips.length === 0) {
          this.post({ type: 'status', text: NO_DATA });
        } else {
          this.post({ type: 'chips', chips: this.chips, mode: 'replace', hasMore: page.hasMore });
        }
      }
    } else {
      this.postShell();
    }
    let fixesAsk = false;
    if (!keepFixes) {
      fixesAsk = await this.loadFixes(generation);
    }
    if (this.disposed || generation !== this.pollGeneration) {
      return;
    }
    if (askDiscord || fixesAsk) {
      this.openProjectEdit(project.id);
      return;
    }
    this.armPollTimers();
  }

  private dropSearch(): void {
    this.searchHold.bags = false;
    this.searchHold.fixes = false;
    this.searchSnap.bags = null;
    this.searchSnap.fixes = null;
    this.searchGen.bags += 1;
    this.searchGen.fixes += 1;
    this.post({ type: 'searchReset' });
  }

  private async searchPage(
    page: 'bags' | 'fixes',
    query: string,
    errors: boolean,
    ideas: boolean,
  ): Promise<void> {
    const text = query.trim();
    if (!text) {
      return;
    }
    this.searchGen[page] += 1;
    const generation = this.searchGen[page];
    this.searchHold[page] = true;
    const userToken = await this.readSearchToken();
    if (this.disposed || generation !== this.searchGen[page]) {
      return;
    }
    if (!userToken) {
      this.failSearch(page, generation, SEARCH_TOKEN_MISSING);
      return;
    }
    const channelId = page === 'fixes' ? this.fixChannelId : this.channelId;
    if (!this.token || !channelId) {
      this.failSearch(page, generation, DISCORD_ERROR);
      return;
    }
    const guild = await this.lookupGuild(channelId);
    if (this.disposed || generation !== this.searchGen[page]) {
      return;
    }
    if (!guild) {
      this.failSearch(page, generation, DISCORD_ERROR);
      return;
    }
    const found = await searchChannelMessages(userToken, guild, channelId, text);
    if (this.disposed || generation !== this.searchGen[page]) {
      return;
    }
    if (!found.ok) {
      this.failSearch(page, generation, found.detail || DISCORD_ERROR);
      return;
    }
    const matched = found.chips
      .map((chip) => this.paintChip(chip))
      .filter((chip) => this.keepSearchChip(chip, page, text, errors, ideas))
      .reverse();
    const chips = await this.attachSearchThreads(page, generation, channelId, matched);
    if (!chips) {
      return;
    }
    if (page === 'bags') {
      await this.stampDuplicates(chips);
      if (this.disposed || generation !== this.searchGen[page]) {
        return;
      }
    }
    this.searchSnap[page] = chips;
    this.searchHold[page] = true;
    this.post({
      type: 'searchResult',
      page,
      ok: true,
      chips,
      empty: chips.length === 0,
      live: false,
      hasMore: false,
    });
  }

  private failSearch(page: 'bags' | 'fixes', generation: number, notice: string): void {
    if (this.disposed || generation !== this.searchGen[page]) {
      return;
    }
    const snap = this.searchSnap[page];
    if (snap) {
      this.searchHold[page] = true;
      this.post({
        type: 'searchResult',
        page,
        ok: false,
        notice,
        chips: snap,
        empty: snap.length === 0,
        live: false,
        hasMore: false,
      });
      return;
    }
    this.searchHold[page] = false;
    const chips = page === 'fixes' ? this.fixChips : this.chips;
    this.post({
      type: 'searchResult',
      page,
      ok: false,
      notice,
      chips,
      empty: false,
      live: true,
      hasMore: page === 'fixes' ? this.fixHasMore : this.hasMore,
    });
  }

  /** Search hits omit the thread often enough that the chevron never appears. Read it from the message. */
  private async attachSearchThreads(
    page: 'bags' | 'fixes',
    generation: number,
    channelId: string,
    chips: Chip[],
  ): Promise<Chip[] | undefined> {
    const next: Chip[] = [];
    for (const chip of chips) {
      if (this.disposed || generation !== this.searchGen[page]) {
        return undefined;
      }
      if ((chip.threadId && chip.replyCount > 0) || !this.token) {
        next.push(chip);
        continue;
      }
      const thread = await messageThread(this.token, channelId, chip.id);
      if (this.disposed || generation !== this.searchGen[page]) {
        return undefined;
      }
      if (!thread.id) {
        next.push(chip);
        continue;
      }
      next.push({ ...chip, threadId: thread.id, replyCount: thread.replyCount });
    }
    return next;
  }

  /** Chip on the open search page, then the live channel lists. */
  private chipById(id: string): Chip | undefined {
    if (this.searchHold.bags) {
      const hit = this.searchSnap.bags?.find((item) => item.id === id);
      if (hit) {
        return hit;
      }
    }
    if (this.searchHold.fixes) {
      const hit = this.searchSnap.fixes?.find((item) => item.id === id);
      if (hit) {
        return hit;
      }
    }
    return this.chips.find((item) => item.id === id) ?? this.fixChips.find((item) => item.id === id);
  }

  private keepSearchChip(
    chip: Chip,
    page: 'bags' | 'fixes',
    query: string,
    errors: boolean,
    ideas: boolean,
  ): boolean {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return false;
    }
    if (page === 'fixes') {
      const dialog = chip.release?.dialog ?? '';
      return (
        chip.release !== undefined &&
        (chip.text.toLowerCase().includes(needle) || dialog.toLowerCase().includes(needle))
      );
    }
    if (chip.tone === 'error') {
      return errors && chip.quote.toLowerCase().includes(needle);
    }
    if (chip.tone === 'idea') {
      return ideas && chip.quote.toLowerCase().includes(needle);
    }
    return false;
  }

  private async closeSearch(page: 'bags' | 'fixes', ran: boolean): Promise<void> {
    if (!ran) {
      return;
    }
    this.searchHold[page] = false;
    this.searchSnap[page] = null;
    this.searchGen[page] += 1;
    await this.reloadChannel({ only: page });
  }

  private async loadFixes(generation: number): Promise<boolean> {
    if (!this.token || !this.fixChannelId) {
      this.resetFixes();
      this.postFix([], 'replace', false);
      return false;
    }
    const page = await this.pullChannel(
      this.fixChannelId,
      this.sortOldestFixes ? { after: '0' } : undefined,
    );
    if (this.disposed || generation !== this.pollGeneration) {
      return false;
    }
    if (!page.ok) {
      this.resetFixes();
      const ask =
        discordUnauthorized(page.detail) && this.managesProject(this.prefs.activeProjectId ?? -1);
      this.postFix([], 'replace', false, ask ? '' : dataError(page.detail));
      return ask;
    }
    const chips = this.sortOldestFixes ? [...page.chips].reverse() : page.chips;
    this.fixChips = chips;
    this.fixNewest = page.newest;
    if (chips.length === 0) {
      this.postFix([], 'replace', page.hasMore, NO_DATA);
      return false;
    }
    this.postFix(chips, 'replace', page.hasMore);
    return false;
  }

  private async pullChannel(
    channelId: string,
    cursor?: { before?: string; after?: string },
  ): Promise<{ ok: true; chips: Chip[]; hasMore: boolean; newest: string } | { ok: false; detail: string }> {
    const limit = this.prefs.fixesPageSize;
    const page = await listMessages(this.token, channelId, cursor ? { ...cursor, limit } : { limit });
    if (!page.ok) {
      return { ok: false, detail: page.detail };
    }
    return {
      ok: true,
      chips: page.page.chips.map((chip) => this.paintChip(chip)),
      hasMore: page.page.hasMore,
      newest: page.page.newestId,
    };
  }

  private queueBags(): Promise<void> {
    const run = this.bagsQueue.then(() => this.pollBags());
    this.bagsQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private queueFixes(): Promise<void> {
    const run = this.fixesQueue.then(() => this.pollFixes());
    this.fixesQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async refreshPages(): Promise<void> {
    if (!this.session) {
      return;
    }
    this.post({ type: 'refreshing', active: true });
    try {
      await this.reloadChannel({ keepSearch: true });
    } finally {
      if (!this.disposed) {
        this.post({ type: 'refreshing', active: false });
      }
    }
  }

  private async pollBags(): Promise<void> {
    // Oldest-first anchors at the start of the channel, so the messages past
    // the loaded page sit above it. That edge grows only when the user scrolls.
    // The interval appends at the bottom, and only messages newer than the live head.
    if (
      this.searchHold.bags ||
      this.sortOldestBags ||
      this.pollingBags ||
      this.loadingOlder ||
      this.busy ||
      !this.token ||
      !this.channelId ||
      !this.fetchNewest
    ) {
      return;
    }
    const generation = this.pollGeneration;
    this.pollingBags = true;
    try {
      const fresh = await this.pullNewer(
        this.channelId,
        this.fetchNewest,
        new Set(this.chips.map((chip) => chip.id)),
        (chip) => this.keepChip(chip),
      );
      if (!fresh || this.disposed || generation !== this.pollGeneration || this.sortOldestBags) {
        return;
      }
      if (strictlyNewer(fresh.newest, this.fetchNewest)) {
        this.fetchNewest = fresh.newest;
      }
      if (fresh.chips.length === 0) {
        return;
      }
      for (const chip of fresh.chips) {
        this.placeChip(chip);
      }
      this.post({
        type: 'chips',
        chips: fresh.chips,
        mode: 'append',
        hasMore: this.hasMore,
      });
    } finally {
      this.pollingBags = false;
    }
  }

  private async pollFixes(): Promise<void> {
    // Oldest-first stays on the start of the channel. New releases land above that page.
    if (
      this.searchHold.fixes ||
      this.sortOldestFixes ||
      this.pollingFixes ||
      !this.token ||
      !this.fixChannelId
    ) {
      return;
    }
    const generation = this.pollGeneration;
    this.pollingFixes = true;
    try {
      if (!this.fixNewest) {
        await this.loadFixes(generation);
        return;
      }
      const fresh = await this.pullNewer(
        this.fixChannelId,
        this.fixNewest,
        new Set(this.fixChips.map((chip) => chip.id)),
        () => true,
      );
      if (!fresh || this.disposed || generation !== this.pollGeneration) {
        return;
      }
      if (strictlyNewer(fresh.newest, this.fixNewest)) {
        this.fixNewest = fresh.newest;
      }
      if (fresh.chips.length === 0) {
        return;
      }
      this.fixChips.push(...fresh.chips);
      this.postFix(fresh.chips, 'append', this.fixHasMore);
    } finally {
      this.pollingFixes = false;
    }
  }

  /** Messages newer than `cursor`, oldest first, so the caller can append them at the bottom. */
  private async pullNewer(
    channelId: string,
    cursor: string,
    known: Set<string>,
    accept: (chip: Chip) => boolean | Promise<boolean>,
  ): Promise<{ chips: Chip[]; newest: string } | undefined> {
    const head = await listMessages(this.token, channelId, { limit: 100 });
    if (!head.ok) {
      return undefined;
    }
    const collected: Chip[] = [];
    const take = async (chips: Chip[]): Promise<void> => {
      for (const chip of chips) {
        const painted = this.paintChip(chip);
        if (!strictlyNewer(painted.id, cursor) || known.has(painted.id) || !(await accept(painted))) {
          continue;
        }
        known.add(painted.id);
        collected.push(painted);
      }
    };
    const gap = head.page.hasMore && strictlyNewer(head.page.oldestId, cursor);
    if (!gap) {
      await take(head.page.chips);
      await this.stampDuplicates(collected);
      return { chips: collected, newest: head.page.newestId };
    }
    let edge = cursor;
    let newest = head.page.newestId;
    for (let i = 0; i < 8; i++) {
      const page = await listMessages(this.token, channelId, { after: edge, limit: 100 });
      if (!page.ok) {
        return undefined;
      }
      await take(page.page.chips);
      if (strictlyNewer(page.page.newestId, newest)) {
        newest = page.page.newestId;
      }
      if (!page.page.hasMore || !strictlyNewer(page.page.newestId, edge)) {
        break;
      }
      edge = page.page.newestId;
    }
    await this.stampDuplicates(collected);
    return { chips: collected, newest };
  }

  private armPollTimers(): void {
    this.clearPollTimers();
    if (this.disposed || !this.token) {
      return;
    }
    if (this.channelId) {
      const bags = snapPollSec(this.prefs.bagsPollSec);
      this.pollTimerBags = setInterval(() => {
        void this.queueBags();
      }, bags * 1000);
    }
    if (this.fixChannelId) {
      const fixes = snapPollSec(this.prefs.fixesPollSec);
      this.pollTimerFixes = setInterval(() => {
        void this.queueFixes();
      }, fixes * 1000);
    }
  }

  private clearPollTimers(): void {
    if (this.pollTimerBags) {
      clearInterval(this.pollTimerBags);
      this.pollTimerBags = undefined;
    }
    if (this.pollTimerFixes) {
      clearInterval(this.pollTimerFixes);
      this.pollTimerFixes = undefined;
    }
  }

  private resetFixes(): void {
    this.fixChips = [];
    this.fixHasMore = false;
    this.fixNewest = '';
    this.fixView = undefined;
  }

  private postFix(chips: Chip[], mode: 'replace' | 'append' | 'prepend', hasMore: boolean, notice = ''): void {
    this.fixHasMore = hasMore;
    this.fixView = { type: 'fixChips', chips: this.fixChips, mode: 'replace', hasMore, notice };
    this.post({ type: 'fixChips', chips, mode, hasMore, notice });
  }

  private async toggleSort(page: 'bags' | 'fixes'): Promise<void> {
    if (page === 'fixes') {
      this.sortOldestFixes = !this.sortOldestFixes;
    } else {
      this.sortOldestBags = !this.sortOldestBags;
    }
    this.postShell();
    await this.reloadChannel({ keepSearch: true, only: page });
  }

  private async applyFilters(
    showErrors: boolean,
    showIdeas: boolean,
    showMessages: boolean,
    showAndroid: boolean,
    showIos: boolean,
    onlyWithoutTask: boolean,
    onlyWithoutFix: boolean,
  ): Promise<void> {
    const changed =
      this.showErrors !== showErrors ||
      this.showIdeas !== showIdeas ||
      this.showMessages !== showMessages ||
      this.showAndroid !== showAndroid ||
      this.showIos !== showIos ||
      this.onlyWithoutTask !== onlyWithoutTask ||
      this.onlyWithoutFix !== onlyWithoutFix;
    this.showErrors = showErrors;
    this.showIdeas = showIdeas;
    this.showMessages = showMessages;
    this.showAndroid = showAndroid;
    this.showIos = showIos;
    this.onlyWithoutTask = onlyWithoutTask;
    this.onlyWithoutFix = onlyWithoutFix;
    this.postShell();
    if (changed) {
      await this.reloadChannel({ keepSearch: true });
    }
  }

  /** Bugs and suggestions only. Empty platform stays when both OS filters are on. */
  private keepPlatform(platform: Chip['platform']): boolean {
    if (platform === 'android') {
      return this.showAndroid;
    }
    if (platform === 'ios') {
      return this.showIos;
    }
    return this.showAndroid && this.showIos;
  }

  private async keepChip(chip: Chip): Promise<boolean> {
    if (chip.tone === 'talk') {
      return this.showMessages || isBetaFixText(chip.text);
    }
    if (chip.tone === 'idea') {
      if (!this.showIdeas || !this.keepPlatform(chip.platform)) {
        return false;
      }
    } else if (chip.tone === 'error') {
      if (!this.showErrors || !this.keepPlatform(chip.platform)) {
        return false;
      }
    } else {
      return true;
    }
    if (!this.onlyWithoutTask && !this.onlyWithoutFix) {
      return true;
    }
    if (!chip.threadId || chip.replyCount <= 0 || !this.token) {
      return true;
    }
    const walked = await threadSoughtNotes(this.token, chip.threadId, {
      task: this.onlyWithoutTask,
      fix: this.onlyWithoutFix,
    });
    if (!walked.ok) {
      return true;
    }
    if (this.onlyWithoutTask && walked.task) {
      return false;
    }
    if (this.onlyWithoutFix && walked.fix) {
      return false;
    }
    return true;
  }

  private orderChips(chips: Chip[]): Chip[] {
    return this.sortOldestBags ? [...chips].reverse() : chips;
  }

  private async pullVisible(
    start?: { before?: string; after?: string },
    seen?: Set<string>,
  ): Promise<{ ok: true; chips: Chip[]; hasMore: boolean } | { ok: false; detail: string }> {
    const known = seen ?? new Set<string>();
    const collected: Chip[] = [];
    let cursor = start;
    let hasMore = true;
    let oldest = this.fetchOldest;
    let newest = this.fetchNewest;
    const limit = this.prefs.bagsPageSize;
    for (let i = 0; i < 8; i++) {
      const page = await listMessages(this.token, this.channelId, cursor ? { ...cursor, limit } : { limit });
      if (!page.ok) {
        return { ok: false, detail: page.detail };
      }
      hasMore = page.page.hasMore;
      if (!oldest) {
        oldest = page.page.oldestId;
      } else if (!this.sortOldestBags && page.page.oldestId) {
        oldest = page.page.oldestId;
      }
      if (!newest) {
        newest = page.page.newestId;
      } else if (this.sortOldestBags && page.page.newestId) {
        newest = page.page.newestId;
      }
      const visible: Chip[] = [];
      for (const chip of this.orderChips(page.page.chips).map((item) => this.paintChip(item))) {
        if (known.has(chip.id) || !(await this.keepChip(chip))) {
          continue;
        }
        known.add(chip.id);
        visible.push(chip);
      }
      collected.unshift(...visible);
      if (!hasMore || collected.length >= limit) {
        break;
      }
      const edge = this.sortOldestBags ? page.page.newestId : page.page.oldestId;
      if (!edge) {
        break;
      }
      cursor = this.sortOldestBags ? { after: edge } : { before: edge };
    }
    this.fetchOldest = oldest;
    this.fetchNewest = newest;
    await this.stampDuplicates(collected);
    return { ok: true, chips: collected, hasMore };
  }

  private async stampDuplicates(chips: Chip[]): Promise<void> {
    if (!this.token) {
      return;
    }
    const pending = chips.filter(
      (chip) =>
        !chip.release &&
        (chip.tone === 'error' || chip.tone === 'idea') &&
        chip.threadId.length > 0 &&
        chip.replyCount > 0,
    );
    let cursor = 0;
    const run = async (): Promise<void> => {
      while (cursor < pending.length) {
        const chip = pending[cursor];
        cursor += 1;
        if (this.disposed) {
          return;
        }
        const scanned = await scanThreadDuplicate(this.token, chip.threadId);
        if (!scanned.ok || this.disposed) {
          continue;
        }
        if (scanned.ids.length > 0) {
          chip.duplicate = true;
        }
        if (scanned.hiddenOnly) {
          chip.replyCount = 0;
        }
      }
    };
    const width = Math.min(4, pending.length);
    await Promise.all(Array.from({ length: width }, () => run()));
  }

  private async persist(): Promise<boolean> {
    const session = this.session;
    if (!session) {
      return false;
    }
    this.profiles[String(session.admin.id_profile)] = clonePrefs(this.prefs);
    const config: BetaConfig = {
      admin: session.admin,
      rules: session.rules,
      projects: session.projects,
      activeProjectId: this.prefs.activeProjectId,
      profiles: this.profiles,
      hooks: this.hooks,
      jiraEpics: this.jiraEpics,
    };
    try {
      await writeConfig(this.folder, config);
      return true;
    } catch {
      if (!this.disposed) {
        this.post({ type: 'banner', text: PROFILE_ERROR });
      }
      return false;
    }
  }

  private async loadOlder(): Promise<void> {
    if (this.searchHold.bags) {
      this.post({ type: 'idle' });
      return;
    }
    if (this.loadingOlder) {
      return;
    }
    const edge = this.sortOldestBags ? this.fetchNewest : this.fetchOldest;
    if (!this.hasMore || !this.token || !this.channelId || !edge) {
      this.post({ type: 'idle' });
      return;
    }
    this.loadingOlder = true;
    try {
      const page = await this.pullVisible(
        this.sortOldestBags ? { after: edge } : { before: edge },
        new Set(this.chips.map((chip) => chip.id)),
      );
      if (this.disposed) {
        return;
      }
      if (!page.ok) {
        this.post({ type: 'banner', text: noticeWithReason(DISCORD_ERROR, page.detail) });
        return;
      }
      if (page.chips.length === 0) {
        this.hasMore = false;
        this.post({ type: 'chips', chips: [], mode: 'prepend', hasMore: false });
        return;
      }
      this.chips = [...page.chips, ...this.chips];
      this.hasMore = page.hasMore;
      this.post({
        type: 'chips',
        chips: page.chips,
        mode: 'prepend',
        hasMore: page.hasMore,
      });
    } finally {
      this.loadingOlder = false;
    }
  }

  private async openThread(id: string, reveal: boolean): Promise<void> {
    const chip = this.chipById(id);
    if (!chip?.threadId || chip.replyCount <= 0 || !this.token) {
      this.post({ type: 'threadIdle', id });
      return;
    }
    const wanted = reveal && !this.prefs.locks.includes(id);
    if (this.opening.has(id)) {
      this.threadReveal.set(id, wanted);
      return;
    }
    const known = this.threads.get(id);
    if (known) {
      this.post({
        type: 'thread',
        id,
        replies: known.replies,
        hasMore: known.hasMore,
        mode: 'replace',
        reveal: wanted,
      });
      return;
    }
    this.opening.add(id);
    this.threadReveal.set(id, wanted);
    try {
      const page = await listThreadReplies(this.token, chip.threadId);
      if (this.disposed || !this.chipById(id)) {
        return;
      }
      const show = this.threadReveal.get(id) === true && !this.prefs.locks.includes(id);
      if (!page.ok) {
        const notice = noticeWithReason(DISCORD_ERROR, page.detail);
        if (show) {
          this.post({ type: 'banner', text: notice });
          this.post({ type: 'threadIdle', id });
        } else {
          this.post({ type: 'threadIdle', id, notice });
        }
        return;
      }
      const replies = page.page.replies.map((reply) => this.paintReply(reply));
      this.threads.set(id, { replies, hasMore: page.page.hasMore });
      this.noteShell();
      this.post({
        type: 'thread',
        id,
        replies,
        hasMore: page.page.hasMore,
        mode: 'replace',
        reveal: show,
      });
    } finally {
      this.opening.delete(id);
      this.threadReveal.delete(id);
    }
  }

  private async loadOlderReplies(id: string): Promise<void> {
    if (this.loadingReplies.has(id)) {
      return;
    }
    const chip = this.chipById(id);
    const state = this.threads.get(id);
    const oldest = state?.replies[0]?.id;
    if (!chip?.threadId || !state?.hasMore || !oldest || !this.token) {
      this.post({ type: 'threadIdle', id });
      return;
    }
    this.loadingReplies.add(id);
    try {
      const page = await listThreadReplies(this.token, chip.threadId, oldest);
      if (this.disposed || !this.chipById(id)) {
        return;
      }
      const current = this.threads.get(id);
      if (!current) {
        this.post({ type: 'threadIdle', id });
        return;
      }
      if (!page.ok) {
        this.post({ type: 'banner', text: noticeWithReason(DISCORD_ERROR, page.detail) });
        this.post({ type: 'threadIdle', id });
        return;
      }
      const seen = new Set(current.replies.map((reply) => reply.id));
      const fresh = page.page.replies
        .filter((reply) => !seen.has(reply.id))
        .map((reply) => this.paintReply(reply));
      if (fresh.length === 0) {
        current.hasMore = false;
        this.post({ type: 'thread', id, replies: [], hasMore: false, mode: 'prepend' });
        return;
      }
      current.replies = [...fresh, ...current.replies];
      current.hasMore = page.page.hasMore;
      this.post({
        type: 'thread',
        id,
        replies: fresh,
        hasMore: current.hasMore,
        mode: 'prepend',
      });
    } finally {
      this.loadingReplies.delete(id);
    }
  }

  private async send(
    raw: string,
    targetIds: string[],
    betaFix: boolean,
    dialogRaw: string | null,
    publish: boolean,
    release: boolean,
    thanks: boolean,
    platform: 1 | 2 | 3 | 0,
  ): Promise<void> {
    const text = raw.trim();
    if (!text || !this.session) {
      this.post({ type: 'sendResult', accepted: false });
      return;
    }
    if (!this.token || !this.channelId) {
      this.post({ type: 'sendResult', accepted: false, notice: SEND_REFUSED });
      return;
    }
    const requested = uniqueIds(targetIds);
    const ids = requested.filter((id) => this.chipById(id));
    if (requested.length > 0 && ids.length === 0) {
      this.post({ type: 'sendResult', accepted: true, notice: SEND_ERROR });
      return;
    }
    this.deliveryNotice = '';
    const discordId = this.session.admin.id_discord_profile;
    const face = discordId ? await this.ensureFace() : undefined;
    if (discordId && !face) {
      this.post({
        type: 'sendResult',
        accepted: false,
        notice: noticeWithReason(DISCORD_PROFILE, this.faceDetail),
      });
      return;
    }
    const nick = face?.name || this.session.admin.nickname.trim() || '—';
    const discordBody = face ? text : `${nick}\n${text}`;
    if (betaFix) {
      if (!this.canFamily('write_fix')) {
        this.post({ type: 'sendResult', accepted: false, notice: RELEASE_DENIED });
        return;
      }
      if (this.plainTalk(ids)) {
        this.post({ type: 'sendResult', accepted: false, notice: PLAIN_MESSAGE });
        return;
      }
      if (ids.length > 0) {
        const told = await this.releaseAlreadyTold(ids);
        if (this.disposed) {
          return;
        }
        if (told === 'yes') {
          this.post({ type: 'sendResult', accepted: false, notice: ALREADY_FIX });
          return;
        }
        if (told === 'error') {
          this.post({
            type: 'sendResult',
            accepted: false,
            notice: noticeWithReason(DISCORD_ERROR, this.deliveryNotice),
          });
          return;
        }
      }
      const dialog = dialogPayload(dialogRaw);
      if (!dialog.ok) {
        this.post({ type: 'sendResult', accepted: false, notice: dialog.notice });
        return;
      }
      if (platform !== 1 && platform !== 2 && platform !== 3) {
        this.post({ type: 'sendResult', accepted: false, notice: SEND_REFUSED });
        return;
      }
      await this.sendBetaFix(text, ids, nick, dialog.text, publish, release, thanks, platform);
      return;
    }
    if (!this.canFamily('write_message')) {
      this.post({ type: 'sendResult', accepted: false, notice: MESSAGE_DENIED });
      return;
    }
    let failed = false;
    if (ids.length === 0) {
      failed = !(await this.postToChannel(discordBody));
      if (this.disposed) {
        return;
      }
      if (failed) {
        this.post({
          type: 'sendResult',
          accepted: false,
          notice: noticeWithReason(SEND_REFUSED, this.deliveryNotice),
        });
        return;
      }
    } else {
      failed = !(await this.postPlainThreads(ids, discordBody));
    }
    if (this.disposed) {
      return;
    }
    this.post({
      type: 'sendResult',
      accepted: true,
      notice: failed ? noticeWithReason(SEND_ERROR, this.deliveryNotice) : undefined,
    });
  }

  private async sendBetaFix(
    text: string,
    ids: string[],
    nick: string,
    dialog: string | null,
    publish: boolean,
    release: boolean,
    thanks: boolean,
    platform: 1 | 2 | 3,
  ): Promise<void> {
    const reportIds = this.reportIds(ids);
    if (!reportIds) {
      this.post({ type: 'sendResult', accepted: false, notice: NO_REPORT_ID });
      return;
    }
    const saved = await this.saveBetaFix(text, ids, reportIds, dialog, publish, release, thanks, platform);
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      console.error(`BetaFix: ${SEND_ERROR}. ${saved.detail}`);
      this.post({ type: 'sendResult', accepted: false, notice: noticeWithReason(SEND_ERROR, saved.detail) });
      return;
    }
    const delivered = await this.publishRelease(
      text,
      ids,
      nick,
      reportIds,
      dialog,
      saved.fixId,
      publish,
      release,
      thanks,
      platform,
    );
    if (this.disposed) {
      return;
    }
    this.post({
      type: 'sendResult',
      accepted: true,
      notice: delivered ? undefined : noticeWithReason(DISCORD_PARTIAL, this.deliveryNotice),
    });
  }

  private async syncScan(code: string, fixIdRaw: string): Promise<void> {
    const parsed = parseSyncFixIds(fixIdRaw);
    if (!parsed.ok) {
      this.post({ type: 'syncScanResult', ticket: this.syncTicket, ok: false, notice: SYNC_IDS });
      return;
    }
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    if (!session || !project || !this.canFamily('write_fix') || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      this.post({ type: 'syncScanResult', ticket: this.syncTicket, ok: false, notice: RELEASE_DENIED });
      return;
    }
    const bugs = project.id_channel;
    const fixes = project.id_channel_fix;
    if (!this.token || !/^\d{5,}$/.test(bugs) || !/^\d{5,}$/.test(fixes)) {
      this.post({ type: 'syncScanResult', ticket: this.syncTicket, ok: false, notice: SEND_REFUSED });
      return;
    }
    const listed = await listBetaFixesForSync(this.key, this.adminHash, code, project.id_project, parsed.ids);
    if (this.disposed) {
      return;
    }
    if (!listed.ok) {
      this.post({
        type: 'syncScanResult', ticket: this.syncTicket,
        ok: false,
        notice: /admin key rejected/i.test(listed.detail) ? SYNC_CODE : noticeWithReason(DISCORD_ERROR, listed.detail),
      });
      return;
    }
    if (listed.rows.length === 0) {
      this.syncHoles.clear();
      this.syncReleases.clear();
      this.syncProjectId = project.id;
      this.post({ type: 'syncScanResult', ticket: this.syncTicket, ok: true, rows: [], notice: '' });
      return;
    }
    const indexed = await indexReleaseFixes(this.token, fixes);
    if (this.disposed) {
      return;
    }
    if (!indexed.ok) {
      this.post({ type: 'syncScanResult', ticket: this.syncTicket, ok: false, notice: noticeWithReason(DISCORD_ERROR, indexed.detail) });
      return;
    }
    this.syncReleases.clear();
    indexed.hits.forEach((hit, id) => this.syncReleases.set(id, hit));
    this.syncHoles.clear();
    this.syncProjectId = project.id;
    let unread = false;
    const rows: { fixId: number; replyIds: string[] }[] = [];
    for (const row of listed.rows) {
      const measured = await this.measureHole(bugs, row);
      if (this.disposed) {
        return;
      }
      if (measured.status === 'error') {
        this.syncHoles.clear();
        this.post({ type: 'syncScanResult', ticket: this.syncTicket, ok: false, notice: noticeWithReason(DISCORD_ERROR, measured.detail) });
        return;
      }
      if (measured.status === 'unread') {
        unread = true;
        continue;
      }
      if (measured.status === 'skip') {
        continue;
      }
      this.syncHoles.set(row.fixId, measured.hole);
      rows.push({ fixId: row.fixId, replyIds: measured.hole.missing });
    }
    this.post({
      type: 'syncScanResult', ticket: this.syncTicket,
      ok: true,
      rows,
      notice: unread ? SYNC_UNREAD : '',
    });
  }

  private async measureHole(
    channelId: string,
    row: BetaFixSyncRow,
  ): Promise<
    | { status: 'skip' }
    | { status: 'unread' }
    | { status: 'error'; detail: string }
    | { status: 'hole'; hole: SyncHole }
  > {
    const toneById: SyncHole['toneById'] = {};
    const missing: string[] = [];
    for (const id of row.replyTo) {
      const probed = await probeBugMessage(this.token, channelId, id);
      if (!probed.ok) {
        return { status: 'error', detail: probed.detail };
      }
      if (!probed.found) {
        return { status: 'skip' };
      }
      toneById[id] = probed.probe.tone;
      if (!probed.probe.threadId) {
        missing.push(id);
        continue;
      }
      const note = await threadHasBetaFix(this.token, probed.probe.threadId);
      if (!note.ok) {
        return { status: 'error', detail: note.detail };
      }
      if (note.state === 'unread') {
        return { status: 'unread' };
      }
      if (note.state === 'no') {
        missing.push(id);
      }
    }
    if (missing.length === 0) {
      return { status: 'skip' };
    }
    return {
      status: 'hole',
      hole: {
        text: row.text,
        dialog: row.dialog,
        enabled: row.enabled,
        release: row.release,
        thanks: row.thanks,
        platform: row.platform,
        replyTo: row.replyTo,
        reportIds: row.reportIds,
        missing,
        toneById,
      },
    };
  }

  private async syncFix(fixId: number): Promise<void> {
    const hole = this.syncHoles.get(fixId);
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    if (!hole || !session || !project || project.id !== this.syncProjectId) {
      this.post({ type: 'syncFixResult', ticket: this.syncTicket, fixId, ok: false, replyIds: hole?.missing ?? [], notice: SYNC_STALE });
      return;
    }
    if (!this.canFamily('write_fix') || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      this.post({ type: 'syncFixResult', ticket: this.syncTicket, fixId, ok: false, replyIds: hole.missing, notice: RELEASE_DENIED });
      return;
    }
    const bugs = project.id_channel;
    const fixChannel = project.id_channel_fix || this.fixChannelId;
    if (!this.token || !/^\d{5,}$/.test(bugs) || !/^\d{5,}$/.test(fixChannel)) {
      this.post({ type: 'syncFixResult', ticket: this.syncTicket, fixId, ok: false, replyIds: hole.missing, notice: SEND_REFUSED });
      return;
    }
    const discordId = session.admin.id_discord_profile;
    const face = discordId ? await this.ensureFace() : undefined;
    if (this.disposed) {
      return;
    }
    if (discordId && !face) {
      this.post({
        type: 'syncFixResult', ticket: this.syncTicket,
        fixId,
        ok: false,
        replyIds: hole.missing,
        notice: noticeWithReason(DISCORD_PROFILE, this.faceDetail),
      });
      return;
    }
    const open = await this.confirmMissing(bugs, hole);
    if (this.disposed) {
      return;
    }
    if (open.status === 'error') {
      this.post({
        type: 'syncFixResult', ticket: this.syncTicket,
        fixId,
        ok: false,
        replyIds: hole.missing,
        notice: noticeWithReason(DISCORD_ERROR, open.detail),
      });
      return;
    }
    if (open.status === 'gone') {
      this.syncHoles.delete(fixId);
      this.post({ type: 'syncFixResult', ticket: this.syncTicket, fixId, ok: true, replyIds: [], notice: '' });
      return;
    }
    hole.missing = open.missing;
    if (open.postIds.length === 0) {
      if (open.missing.length === 0) {
        this.syncHoles.delete(fixId);
      }
      this.post({
        type: 'syncFixResult', ticket: this.syncTicket,
        fixId,
        ok: open.missing.length === 0,
        replyIds: open.missing,
        notice: open.unread ? SYNC_UNREAD : '',
      });
      return;
    }
    this.deliveryNotice = '';
    const ownerName = session.admin.nickname.trim() || '—';
    const nick = face?.name || ownerName;
    const linked = await this.ensureSyncRelease(fixChannel, fixId, hole, session.admin.id_profile, ownerName);
    if (this.disposed) {
      return;
    }
    if (!linked.ok) {
      this.post({
        type: 'syncFixResult', ticket: this.syncTicket,
        fixId,
        ok: false,
        replyIds: hole.missing,
        notice: noticeWithReason(SEND_REFUSED, linked.detail),
      });
      if (linked.posted && !this.disposed) {
        await this.refreshPages();
      }
      return;
    }
    const notice = `beta_fix\nсообщен [релизный фикс](${linked.link})\nОтветил: ${nick}`;
    const failed: string[] = [];
    let postedAny = linked.posted;
    for (const id of open.postIds) {
      const wrote = await this.postSyncNote(bugs, id, hole.toneById[id] ?? 'talk', notice);
      if (this.disposed) {
        return;
      }
      if (wrote) {
        postedAny = true;
      } else {
        failed.push(id);
      }
    }
    const left = [...failed, ...open.held];
    hole.missing = left;
    if (left.length === 0) {
      this.syncHoles.delete(fixId);
    }
    let rowNotice = '';
    if (failed.length > 0) {
      rowNotice = noticeWithReason(failed.length < open.postIds.length ? DISCORD_PARTIAL : SEND_REFUSED, this.deliveryNotice);
    } else if (open.held.length > 0) {
      rowNotice = SYNC_UNREAD;
    }
    this.post({
      type: 'syncFixResult', ticket: this.syncTicket,
      fixId,
      ok: left.length === 0,
      replyIds: left,
      notice: rowNotice,
    });
    if (postedAny && !this.disposed) {
      await this.refreshPages();
    }
  }

  private async confirmMissing(
    channelId: string,
    hole: SyncHole,
  ): Promise<
    | { status: 'error'; detail: string }
    | { status: 'gone' }
    | { status: 'ready'; missing: string[]; postIds: string[]; held: string[]; unread: boolean }
  > {
    const postIds: string[] = [];
    const held: string[] = [];
    let unread = false;
    for (const id of hole.missing) {
      const probed = await probeBugMessage(this.token, channelId, id);
      if (!probed.ok) {
        return { status: 'error', detail: probed.detail };
      }
      if (!probed.found) {
        return { status: 'gone' };
      }
      hole.toneById[id] = probed.probe.tone;
      if (!probed.probe.threadId) {
        postIds.push(id);
        continue;
      }
      const note = await threadHasBetaFix(this.token, probed.probe.threadId);
      if (!note.ok) {
        return { status: 'error', detail: note.detail };
      }
      if (note.state === 'yes') {
        continue;
      }
      if (note.state === 'unread') {
        unread = true;
        held.push(id);
        continue;
      }
      postIds.push(id);
    }
    return { status: 'ready', missing: [...postIds, ...held], postIds, held, unread };
  }

  private async ensureSyncRelease(
    fixChannel: string,
    fixId: number,
    hole: SyncHole,
    ownerId: number,
    ownerName: string,
  ): Promise<{ ok: true; link: string; posted: boolean } | { ok: false; detail: string; posted: boolean }> {
    const existing = this.syncReleases.get(fixId);
    if (existing) {
      const link = messageUrl(existing.guildId, existing.channelId, existing.messageId);
      if (!link) {
        return { ok: false, detail: 'не собрана ссылка на сообщение', posted: false };
      }
      return { ok: true, link, posted: false };
    }
    const current = await latestReleaseNumber(this.token, fixChannel);
    if (!current.ok) {
      return { ok: false, detail: stepReason('номер релиза', current.detail), posted: false };
    }
    const embed = releaseEmbed({
      ownerId,
      ownerName,
      messageIds: hole.replyTo,
      categories: this.syncCategories(hole),
      reportIds: hole.reportIds,
      n: current.n + 1,
      dialog: hole.dialog ?? undefined,
      fixId,
      enabled: hole.enabled,
      release: hole.release,
      thanks: hole.thanks,
      platform: hole.platform,
    });
    const posted = await this.deliver(fixChannel, hole.text, '', embed, 'канал фикса');
    if (!posted) {
      return { ok: false, detail: this.deliveryNotice || 'канал фикса', posted: false };
    }
    this.rememberGuild(posted.guildId);
    const guild = posted.guildId || this.guildId || (await this.lookupGuild(fixChannel));
    const link = messageUrl(guild, posted.channelId, posted.id);
    this.syncReleases.set(fixId, { messageId: posted.id, channelId: posted.channelId, guildId: guild });
    if (!link) {
      return { ok: false, detail: 'не собрана ссылка на сообщение', posted: true };
    }
    return { ok: true, link, posted: true };
  }

  private syncCategories(hole: SyncHole): Array<'error' | 'idea' | 'talk'> {
    const categories: Array<'error' | 'idea' | 'talk'> = [];
    const seen = new Set<string>();
    for (const id of hole.replyTo) {
      const tone = hole.toneById[id];
      if (!tone || seen.has(tone)) {
        continue;
      }
      seen.add(tone);
      categories.push(tone);
    }
    return categories;
  }

  private async postSyncNote(channelId: string, messageId: string, tone: Chip['tone'], content: string): Promise<boolean> {
    let threadId = await messageThreadId(this.token, channelId, messageId);
    if (!threadId) {
      const started = await startThread(this.token, channelId, messageId, threadTitle(tone));
      const threadDetail = started.ok ? '' : started.detail;
      threadId = started.ok ? started.threadId : await messageThreadId(this.token, channelId, messageId);
      if (!threadId) {
        this.noteDelivery(stepReason('создание ветки', threadDetail));
        return false;
      }
    }
    const posted = await this.deliver(channelId, content, threadId, undefined, 'ответ в ветку');
    return Boolean(posted);
  }

  private async publishRelease(
    text: string,
    ids: string[],
    nick: string,
    reportIds: string[],
    dialog: string | null,
    fixId: number,
    enabled: boolean,
    release: boolean,
    thanks: boolean,
    platform: 1 | 2 | 3,
  ): Promise<boolean> {
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    const fixChannel = project?.id_channel_fix || this.fixChannelId;
    if (!session || !fixChannel) {
      this.noteDelivery('нет канала релизного фикса');
      return false;
    }
    const current = await latestReleaseNumber(this.token, fixChannel);
    if (!current.ok) {
      this.noteDelivery(stepReason('номер релиза', current.detail));
      return false;
    }
    const embed = releaseEmbed({
      ownerId: session.admin.id_profile,
      ownerName: session.admin.nickname.trim(),
      messageIds: ids,
      categories: this.releaseCategories(ids),
      reportIds,
      n: current.n + 1,
      dialog: dialog ?? undefined,
      fixId,
      enabled,
      release,
      thanks,
      platform,
    });
    const posted = await this.deliver(fixChannel, text, '', embed, 'канал фикса');
    if (!posted) {
      return false;
    }
    this.rememberGuild(posted.guildId);
    if (!this.disposed) {
      this.showPostedFix(posted.chip);
    }
    const guild = posted.guildId || this.guildId || (await this.lookupGuild(fixChannel));
    const link = messageUrl(guild, posted.channelId, posted.id);
    if (!link) {
      this.noteDelivery('не собрана ссылка на сообщение');
      return false;
    }
    const notice = `beta_fix\nсообщен [релизный фикс](${link})\nОтветил: ${nick}`;
    if (ids.length === 0) {
      return this.postToChannel(notice);
    }
    return this.postPlainThreads(ids, notice);
  }

  private plainTalk(ids: string[]): boolean {
    return ids.some((id) => {
      const chip = this.chipById(id);
      return chip?.tone === 'talk' && !isBetaFixText(chip.text);
    });
  }

  private async releaseAlreadyTold(ids: string[]): Promise<'yes' | 'no' | 'error'> {
    for (const id of ids) {
      const told = await this.parentHasReleaseFix(id);
      if (told !== 'no') {
        return told;
      }
    }
    return 'no';
  }

  private async parentHasReleaseFix(id: string): Promise<'yes' | 'no' | 'error'> {
    const chip = this.chipById(id);
    if (!chip || !this.token) {
      this.noteDelivery('нет сообщения или токена');
      return 'error';
    }
    if (!chip.threadId) {
      return 'no';
    }
    const cached = this.threads.get(id);
    if (cached?.replies.some((reply) => isBetaFixText(reply.text))) {
      return 'yes';
    }
    if (cached && !cached.hasMore) {
      return 'no';
    }
    if (!cached && chip.replyCount < 1) {
      return 'no';
    }
    let before = cached?.replies[0]?.id;
    for (let page = 0; page < 40; page += 1) {
      const listed = await listThreadReplies(this.token, chip.threadId, before);
      if (!listed.ok) {
        this.noteDelivery(stepReason('чтение ответов', listed.detail));
        return 'error';
      }
      if (listed.page.replies.some((reply) => isBetaFixText(reply.text))) {
        return 'yes';
      }
      if (!listed.page.hasMore) {
        return 'no';
      }
      const oldest = listed.page.replies[0]?.id;
      if (!oldest || oldest === before) {
        return 'no';
      }
      before = oldest;
    }
    this.noteDelivery('в ветке слишком много ответов');
    return 'error';
  }

  private releaseCategories(ids: string[]): Array<'error' | 'idea' | 'talk'> {
    const categories: Array<'error' | 'idea' | 'talk'> = [];
    const seen = new Set<string>();
    for (const id of ids) {
      const tone = this.chipById(id)?.tone;
      if ((tone !== 'error' && tone !== 'idea' && tone !== 'talk') || seen.has(tone)) {
        continue;
      }
      seen.add(tone);
      categories.push(tone);
    }
    return categories;
  }

  private reportIds(ids: string[]): string[] | undefined {
    if (ids.length === 0) {
      return [];
    }
    const reports: string[] = [];
    for (const id of ids) {
      const chip = this.chipById(id);
      const recordId = chip?.recordId.trim() ?? '';
      if (!REPORT_UUID.test(recordId)) {
        return undefined;
      }
      reports.push(recordId);
    }
    return reports;
  }

  private async saveBetaFix(
    text: string,
    ids: string[],
    reportIds: string[],
    dialog: string | null,
    enabled: boolean,
    release: boolean,
    thanks: boolean,
    platform: 1 | 2 | 3,
  ): Promise<{ ok: true; fixId: number } | { ok: false; detail: string }> {
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    if (!session || !project || !/^[a-f0-9]{64}$/.test(this.adminHash)) {
      return { ok: false, detail: 'нет проекта или хеша в сессии' };
    }
    return insertBetaFix(this.key, this.adminHash, {
      text,
      id_profile: session.admin.id_profile,
      id_project: project.id_project,
      reply_to_id_message: ids,
      reportIds,
      dialog,
      enabled,
      release,
      thanks,
      platform,
    });
  }

  private attachResult(ticket: number | undefined, accepted: boolean, notice?: string): void {
    if (this.disposed) {
      return;
    }
    this.post({ type: 'attachFixResult', accepted, notice, ticket });
  }

  private async attachFix(messageId: string, fixId: number, ticket: number | undefined): Promise<void> {
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    const chip = this.chipById(messageId);
    const reportId = chip?.recordId.trim() ?? '';
    const bugs = project?.id_channel || this.channelId;
    const fixChannel = project?.id_channel_fix || this.fixChannelId;
    if (
      !session ||
      !project ||
      !this.canFamily('write_fix') ||
      !this.token ||
      !bugs ||
      !/^[a-f0-9]{64}$/.test(this.adminHash) ||
      !Number.isSafeInteger(fixId) ||
      fixId < 1 ||
      !chip ||
      chip.release ||
      (chip.tone !== 'error' && chip.tone !== 'idea') ||
      !REPORT_UUID.test(reportId)
    ) {
      this.attachResult(ticket, false, RELEASE_DENIED);
      return;
    }
    this.deliveryNotice = '';
    const told = await this.parentHasReleaseFix(messageId);
    if (this.disposed) {
      return;
    }
    if (told === 'yes') {
      this.attachResult(ticket, false, ALREADY_FIX);
      return;
    }
    if (told === 'error') {
      this.attachResult(ticket, false, noticeWithReason(DISCORD_ERROR, this.deliveryNotice));
      return;
    }
    const previewed = await previewBetaFixAttach(
      this.key,
      this.adminHash,
      project.id_project,
      fixId,
      reportId,
      messageId,
    );
    if (this.disposed) {
      return;
    }
    if (!previewed.ok) {
      this.attachResult(ticket, false, noticeWithReason(SEND_ERROR, previewed.detail));
      return;
    }
    const preview = previewed.preview;
    if (!preview.found) {
      this.attachResult(ticket, false, ATTACH_MISSING);
      return;
    }
    if (preview.atCap) {
      this.attachResult(ticket, false, ATTACH_CAP);
      return;
    }
    const note = await this.newestAttachNote(bugs, preview.replyTo, messageId);
    if (this.disposed) {
      return;
    }
    if (!note) {
      this.attachResult(ticket, false, ATTACH_NO_NOTE);
      return;
    }
    const moving = preview.otherFix;
    let hits: Map<number, ReleaseHit> | undefined;
    let card: ReleaseHit | undefined;
    if (fixChannel) {
      const indexed = await indexReleaseFixes(this.token, fixChannel);
      if (this.disposed) {
        return;
      }
      if (indexed.ok) {
        hits = indexed.hits;
        card = hits.get(fixId);
      }
    }
    const needWrite = moving || !preview.hasLink || !preview.hasMessage;
    if (!card && !needWrite) {
      this.attachResult(ticket, true, ATTACH_DONE);
      return;
    }
    let movedFrom: number[] = [];
    if (needWrite || card) {
      const saved = await attachBetaFix(
        this.key,
        this.adminHash,
        project.id_project,
        fixId,
        reportId,
        messageId,
      );
      if (this.disposed) {
        return;
      }
      if (!saved.ok) {
        this.attachResult(ticket, false, noticeWithReason(SEND_ERROR, saved.detail));
        return;
      }
      movedFrom = saved.movedFrom;
    }
    if (!card && !moving) {
      this.attachResult(ticket, true, ATTACH_NO_CARD);
      return;
    }
    const cardFails: string[] = [];
    for (const oldId of movedFrom) {
      const oldCard = hits?.get(oldId);
      if (!oldCard) {
        cardFails.push(`фикс ${oldId}: карточка не найдена`);
        continue;
      }
      const dropped = await patchReleaseDetach(
        this.token,
        oldCard.channelId,
        oldCard.messageId,
        messageId,
        reportId,
        this.hooks[oldCard.channelId],
      );
      if (this.disposed) {
        return;
      }
      if (!dropped.ok) {
        cardFails.push(dropped.detail);
      }
    }
    if (card) {
      const patched = await patchReleaseAttach(
        this.token,
        card.channelId,
        card.messageId,
        messageId,
        reportId,
        this.hooks[card.channelId],
      );
      if (this.disposed) {
        return;
      }
      if (!patched.ok) {
        cardFails.push(patched.detail);
      }
    } else {
      cardFails.push('карточка нового фикса не найдена');
    }
    const posted = await this.postIntoThread(messageId, note);
    if (this.disposed) {
      return;
    }
    if (posted) {
      await this.refreshThread(messageId);
    }
    if (this.disposed) {
      return;
    }
    if (!posted) {
      this.attachResult(ticket, true, noticeWithReason(DISCORD_PARTIAL, this.deliveryNotice));
      return;
    }
    if (cardFails.length > 0) {
      this.attachResult(ticket, true, noticeWithReason(ATTACH_CARD, cardFails[0]));
      return;
    }
    this.attachResult(ticket, true);
  }

  /** Newest beta_fix note among other reply_to threads. Page errors count as no note there. */
  private async newestAttachNote(
    bugsChannel: string,
    replyTo: string[],
    skipId: string,
  ): Promise<string> {
    let best: { text: string; timestamp: string; id: string } | undefined;
    for (const id of replyTo) {
      if (id === skipId || !/^\d{5,}$/.test(id)) {
        continue;
      }
      const loaded = this.chipById(id);
      let threadId = loaded?.threadId ?? '';
      if (!threadId) {
        threadId = await messageThreadId(this.token, bugsChannel, id);
      }
      if (!threadId) {
        continue;
      }
      const noted = await newestBetaFixNote(this.token, threadId);
      if (!noted.ok || !noted.text) {
        continue;
      }
      const stamp = noted.timestamp || '';
      if (
        !best ||
        (stamp && best.timestamp && stamp > best.timestamp) ||
        (stamp === best.timestamp && id > best.id) ||
        (!best.timestamp && stamp)
      ) {
        best = { text: noted.text, timestamp: stamp, id };
      }
    }
    return best?.text ?? '';
  }

  private async setEnabled(messageId: string, fixId: number, enabled: boolean, webhook: boolean): Promise<void> {
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    const channel = project?.id_channel_fix || this.fixChannelId;
    if (
      !project ||
      !this.canFamily('write_fix') ||
      !channel ||
      !/^[a-f0-9]{64}$/.test(this.adminHash) ||
      !Number.isSafeInteger(fixId) ||
      fixId < 1
    ) {
      this.post({ type: 'enabledResult', id: messageId, ok: false, notice: PUBLISH_FAILED });
      return;
    }
    const saved = await setBetaFixEnabled(this.key, this.adminHash, project.id_project, fixId, enabled);
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      this.post({
        type: 'enabledResult',
        id: messageId,
        ok: false,
        notice: noticeWithReason(PUBLISH_FAILED, saved.detail),
      });
      return;
    }
    const patched = await patchReleaseEnabled(this.token, channel, messageId, enabled, this.hooks[channel], webhook);
    if (this.disposed) {
      return;
    }
    if (patched.ok) {
      this.post({ type: 'enabledResult', id: messageId, ok: true, enabled });
      return;
    }
    const reverted = await setBetaFixEnabled(this.key, this.adminHash, project.id_project, fixId, !enabled);
    if (this.disposed) {
      return;
    }
    this.post({
      type: 'enabledResult',
      id: messageId,
      ok: false,
      notice: noticeWithReason(reverted.ok ? PUBLISH_DISCORD : PUBLISH_SPLIT, patched.detail),
    });
  }

  private async setDuplicate(messageId: string, value: boolean): Promise<void> {
    const chip = this.chipById(messageId);
    if (
      !this.canWriteTask() ||
      !this.token ||
      !this.channelId ||
      !chip ||
      chip.release ||
      (chip.tone !== 'error' && chip.tone !== 'idea')
    ) {
      this.post({ type: 'duplicateResult', id: messageId, ok: false, notice: DUPLICATE_FAILED });
      return;
    }
    if (value) {
      await this.markDuplicateNote(messageId, chip);
      return;
    }
    await this.clearDuplicateNote(messageId, chip);
  }

  private async markDuplicateNote(messageId: string, chip: Chip): Promise<void> {
    if (chip.threadId) {
      const scanned = await scanThreadDuplicate(this.token, chip.threadId);
      if (this.disposed) {
        return;
      }
      if (!scanned.ok) {
        this.post({
          type: 'duplicateResult',
          id: messageId,
          ok: false,
          notice: noticeWithReason(DUPLICATE_FAILED, scanned.detail),
        });
        return;
      }
      if (scanned.ids.length > 0) {
        this.markDuplicate(messageId, true);
        this.post({ type: 'duplicateResult', id: messageId, ok: true, value: true });
        return;
      }
    }
    const before = this.deliveryNotice;
    const wrote = await this.postIntoThread(messageId, DUPLICATE_NOTE);
    const detail = this.deliveryNotice;
    this.deliveryNotice = before;
    if (this.disposed) {
      return;
    }
    if (!wrote) {
      const reason = detail.startsWith(before) ? detail.slice(before.length).replace(/^;\s*/, '') : detail;
      this.post({
        type: 'duplicateResult',
        id: messageId,
        ok: false,
        notice: noticeWithReason(DUPLICATE_FAILED, reason),
      });
      return;
    }
    this.markDuplicate(messageId, true);
    this.post({ type: 'duplicateResult', id: messageId, ok: true, value: true });
  }

  private async clearDuplicateNote(messageId: string, chip: Chip): Promise<void> {
    if (!chip.threadId) {
      this.markDuplicate(messageId, false);
      this.post({ type: 'duplicateResult', id: messageId, ok: true, value: false });
      return;
    }
    const scanned = await scanThreadDuplicate(this.token, chip.threadId);
    if (this.disposed) {
      return;
    }
    if (!scanned.ok) {
      this.post({
        type: 'duplicateResult',
        id: messageId,
        ok: false,
        notice: noticeWithReason(DUPLICATE_FAILED, scanned.detail),
      });
      return;
    }
    for (const noteId of scanned.ids) {
      const dropped = await deleteThreadNote(this.token, this.channelId, chip.threadId, noteId, this.hooks[this.channelId]);
      if (this.disposed) {
        return;
      }
      if (!dropped.ok) {
        this.post({
          type: 'duplicateResult',
          id: messageId,
          ok: false,
          notice: noticeWithReason(DUPLICATE_FAILED, dropped.detail),
        });
        return;
      }
      if (dropped.hook) {
        await this.rememberHook(this.channelId, dropped.hook);
      }
    }
    if (scanned.hiddenOnly) {
      chip.replyCount = 0;
    }
    this.markDuplicate(messageId, false);
    this.post({ type: 'duplicateResult', id: messageId, ok: true, value: false });
  }

  private markDuplicate(messageId: string, value: boolean): void {
    const lists = [this.chips, this.searchSnap.bags, this.searchSnap.fixes];
    for (const list of lists) {
      const chip = list?.find((item) => item.id === messageId);
      if (chip && !chip.release && (chip.tone === 'error' || chip.tone === 'idea')) {
        chip.duplicate = value;
      }
    }
  }

  private async setFlag(
    messageId: string,
    fixId: number,
    field: 'release' | 'thanks',
    value: boolean,
    webhook: boolean,
  ): Promise<void> {
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    const channel = project?.id_channel_fix || this.fixChannelId;
    if (
      !project ||
      !this.canFamily('write_fix') ||
      !channel ||
      !/^[a-f0-9]{64}$/.test(this.adminHash) ||
      !Number.isSafeInteger(fixId) ||
      fixId < 1
    ) {
      this.post({ type: 'flagResult', id: messageId, field, ok: false, notice: FLAG_FAILED });
      return;
    }
    const saved = await setBetaFixFlag(this.key, this.adminHash, project.id_project, fixId, field, value);
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      this.post({
        type: 'flagResult',
        id: messageId,
        field,
        ok: false,
        notice: noticeWithReason(FLAG_FAILED, saved.detail),
      });
      return;
    }
    const patched = await patchReleaseFlag(this.token, channel, messageId, field, value, this.hooks[channel], webhook);
    if (this.disposed) {
      return;
    }
    if (patched.ok) {
      this.post({ type: 'flagResult', id: messageId, field, ok: true, value });
      return;
    }
    const reverted = await setBetaFixFlag(this.key, this.adminHash, project.id_project, fixId, field, !value);
    if (this.disposed) {
      return;
    }
    this.post({
      type: 'flagResult',
      id: messageId,
      field,
      ok: false,
      notice: noticeWithReason(reverted.ok ? PUBLISH_DISCORD : PUBLISH_SPLIT, patched.detail),
    });
  }

  private async editFix(
    messageId: string,
    fixId: number,
    raw: string,
    dialogRaw: string | null,
    platform: 1 | 2 | 3 | 0,
    webhook: boolean,
  ): Promise<void> {
    const text = raw.trim();
    const chip = this.fixChips.find((item) => item.id === messageId);
    const release = chip?.release;
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    if (!session || !project || !hasFamily(session.rules, project.id_project, 'write_fix')) {
      this.post({ type: 'editResult', id: messageId, ok: false, notice: RELEASE_DENIED });
      return;
    }
    const channel = project?.id_channel_fix || this.fixChannelId;
    const previousText = chip?.text.trim() ?? '';
    const previousDialog = release?.dialog.trim() ? release.dialog.trim() : null;
    const previousPlatform = release && (release.platform === 1 || release.platform === 2 || release.platform === 3) ? release.platform : 3;
    if (
      !chip ||
      !release ||
      release.fixId !== fixId ||
      !Number.isSafeInteger(fixId) ||
      fixId < 1 ||
      !channel ||
      !this.token ||
      !/^[a-f0-9]{64}$/.test(this.adminHash) ||
      !previousText
    ) {
      this.post({ type: 'editResult', id: messageId, ok: false, notice: EDIT_FAILED });
      return;
    }
    if (!text || text.length > 8000) {
      this.post({
        type: 'editResult',
        id: messageId,
        ok: false,
        notice: text.length > 8000 ? TEXT_LONG : EDIT_FAILED,
      });
      return;
    }
    const dialog = dialogPayload(dialogRaw);
    if (!dialog.ok) {
      this.post({ type: 'editResult', id: messageId, ok: false, notice: dialog.notice });
      return;
    }
    if (platform !== 1 && platform !== 2 && platform !== 3) {
      this.post({ type: 'editResult', id: messageId, ok: false, notice: EDIT_FAILED });
      return;
    }
    const saved = await setBetaFixText(this.key, this.adminHash, project.id_project, fixId, text, dialog.text, platform);
    if (this.disposed) {
      return;
    }
    if (!saved.ok) {
      console.error(`BetaFix: ${EDIT_FAILED}. ${saved.detail}`);
      this.post({ type: 'editResult', id: messageId, ok: false, notice: noticeWithReason(EDIT_FAILED, saved.detail) });
      return;
    }
    const patched = await patchReleaseText(
      this.token,
      channel,
      messageId,
      text,
      dialog.text,
      platform,
      this.hooks[channel],
      webhook,
    );
    if (this.disposed) {
      return;
    }
    if (!patched.ok) {
      const reverted = await setBetaFixText(
        this.key,
        this.adminHash,
        project.id_project,
        fixId,
        previousText,
        previousDialog,
        previousPlatform,
      );
      if (this.disposed) {
        return;
      }
      this.post({
        type: 'editResult',
        id: messageId,
        ok: false,
        notice: noticeWithReason(reverted.ok ? PUBLISH_DISCORD : PUBLISH_SPLIT, patched.detail),
      });
      return;
    }
    const next: Chip = {
      ...chip,
      text,
      release: { ...release, dialog: dialog.text ?? '', platform },
    };
    const index = this.fixChips.findIndex((item) => item.id === messageId);
    if (index >= 0) {
      this.fixChips[index] = next;
    }
    this.post({ type: 'editResult', id: messageId, ok: true, chip: next });
  }

  private async postToChannel(content: string): Promise<boolean> {
    const posted = await this.deliver(this.channelId, content, '', undefined, 'канал');
    if (!posted?.chip) {
      return false;
    }
    this.rememberGuild(posted.guildId);
    this.placeChip(posted.chip);
    this.post({ type: 'chips', chips: [posted.chip], mode: 'arrive', hasMore: this.hasMore });
    return true;
  }

  private async postPlainThreads(ids: string[], content: string): Promise<boolean> {
    const posted: string[] = [];
    let ok = true;
    for (const id of ids) {
      if (await this.postIntoThread(id, content)) {
        posted.push(id);
      } else {
        ok = false;
      }
    }
    for (const id of posted) {
      if (!(await this.refreshThread(id))) {
        ok = false;
      }
    }
    return ok;
  }

  private canWriteTask(): boolean {
    return this.canFamily('write_message') || this.canFamily('write_fix');
  }

  private taskResult(ticket: number, accepted: boolean, notice?: string): void {
    if (this.disposed) {
      return;
    }
    this.post({ type: 'sendResult', accepted, notice, task: true, ticket });
  }

  private jiraResult(ticket: number, accepted: boolean, notice?: string): void {
    if (this.disposed) {
      return;
    }
    this.post({ type: 'jiraResult', accepted, notice, ticket });
  }

  private async readJiraFields(): Promise<{ email: string; token: string; site: string }> {
    try {
      const email = ((await this.secrets.get(JIRA_EMAIL)) ?? '').trim();
      const token = ((await this.secrets.get(JIRA_TOKEN)) ?? '').trim();
      const site = ((await this.secrets.get(JIRA_SITE)) ?? '').trim();
      return { email, token, site };
    } catch {
      return { email: '', token: '', site: '' };
    }
  }

  private async readJiraAuth(): Promise<JiraAuth | undefined> {
    const fields = await this.readJiraFields();
    const email = jiraEmail(fields.email);
    const token = jiraToken(fields.token);
    const site = jiraSite(fields.site);
    if (!email || !token || !site) {
      return undefined;
    }
    return { email, token, site };
  }

  private jiraEpicViews(): JiraEpicHit[] {
    const hits: JiraEpicHit[] = [];
    for (const epic of this.jiraEpics) {
      const key = epicKeyFromUrl(epic.url);
      if (!key) {
        continue;
      }
      hits.push({ name: epic.name, url: epic.url, key });
    }
    return hits;
  }

  private async jiraSettingsView(): Promise<{
    email: string;
    token: string;
    site: string;
    epics: JiraEpicHit[];
  }> {
    const fields = await this.readJiraFields();
    return { ...fields, epics: this.jiraEpicViews() };
  }

  private postJiraEpics(): void {
    this.post({ type: 'jiraEpics', epics: this.jiraEpicViews() });
  }

  private async pushSettingsJira(error = ''): Promise<void> {
    if (!this.settings) {
      return;
    }
    const view = await this.jiraSettingsView();
    if (this.disposed) {
      return;
    }
    this.settings.setJira(view, error);
  }

  private async openJiraCreate(parentId: string): Promise<void> {
    this.jiraResume = null;
    if (!this.canWriteTask()) {
      this.post({ type: 'jiraCreate', ok: false, notice: TASK_DENIED });
      return;
    }
    const chip = this.taskParent(parentId);
    if (!chip) {
      this.post({ type: 'jiraCreate', ok: false, notice: SEND_REFUSED });
      return;
    }
    const auth = await this.readJiraAuth();
    if (this.disposed) {
      return;
    }
    if (!auth) {
      const fields = await this.readJiraFields();
      if (this.disposed) {
        return;
      }
      this.post({ type: 'jiraAuth', parentId, ...fields });
      return;
    }
    this.post(this.jiraCreateMessage(chip));
  }

  private async saveJiraSecrets(email: string, token: string, site: string, parentId = ''): Promise<void> {
    const nextEmail = jiraEmail(email);
    const nextToken = jiraToken(token);
    const nextSite = jiraSite(site);
    if (!nextEmail || !nextToken || !nextSite) {
      if (parentId) {
        this.post({ type: 'jiraAuthResult', ok: false, notice: JIRA_FIELDS });
        return;
      }
      const draft = {
        email: email.trim(),
        token: token.trim(),
        site: site.trim(),
        epics: this.jiraEpicViews(),
      };
      const filled = Boolean(draft.email && draft.token && draft.site);
      this.settings?.setJira(draft, filled ? JIRA_FIELDS : '');
      return;
    }
    try {
      await this.secrets.store(JIRA_EMAIL, nextEmail);
      await this.secrets.store(JIRA_TOKEN, nextToken);
      await this.secrets.store(JIRA_SITE, nextSite);
    } catch {
      if (parentId) {
        this.post({ type: 'jiraAuthResult', ok: false, notice: JIRA_SECRET });
      } else {
        await this.pushSettingsJira(JIRA_SECRET);
      }
      return;
    }
    if (this.disposed) {
      return;
    }
    if (!parentId) {
      await this.pushSettingsJira();
      return;
    }
    const resume = this.jiraResume;
    if (resume && resume.parentId === parentId) {
      this.jiraResume = null;
      await this.openJiraEdit(resume.parentId, resume.url, resume.ticket);
      return;
    }
    const chip = this.taskParent(parentId);
    if (!chip || !this.canWriteTask()) {
      this.post({ type: 'jiraCreate', ok: false, notice: SEND_REFUSED });
      return;
    }
    this.post(this.jiraCreateMessage(chip));
  }

  private async openJiraEdit(parentId: string, url: string, ticket: number): Promise<void> {
    const safeTicket = Number.isSafeInteger(ticket) ? ticket : 0;
    if (!this.canWriteTask()) {
      this.post({ type: 'jiraEdit', ok: false, ticket: safeTicket, notice: TASK_DENIED });
      return;
    }
    const chip = this.taskParent(parentId);
    if (!chip) {
      this.post({ type: 'jiraEdit', ok: false, ticket: safeTicket, notice: SEND_REFUSED });
      return;
    }
    const auth = await this.readJiraAuth();
    if (this.disposed) {
      return;
    }
    if (!auth) {
      this.jiraResume = { parentId, url, ticket: safeTicket };
      const fields = await this.readJiraFields();
      if (this.disposed) {
        return;
      }
      this.post({ type: 'jiraAuth', parentId, ...fields });
      return;
    }
    const loaded = await readIssue(auth, url);
    if (this.disposed) {
      return;
    }
    if (!loaded.ok) {
      this.post({
        type: 'jiraEdit',
        ok: false,
        ticket: safeTicket,
        notice: loaded.foreign ? (epicKeyFromUrl(url) ? JIRA_SITE_ISSUE : JIRA_ISSUE_KEY) : loaded.detail,
        fallback: loaded.foreign,
      });
      return;
    }
    const epics = this.jiraEpicViews();
    if (loaded.issue.epic && !epics.some((item) => item.url === loaded.issue.epic?.url)) {
      epics.unshift(loaded.issue.epic);
    }
    this.post({
      type: 'jiraEdit',
      ok: true,
      ticket: safeTicket,
      parentId: chip.id,
      issueKey: loaded.issue.key,
      issueUrl: loaded.issue.url,
      title: loaded.issue.summary,
      issueType: loaded.issue.issueType,
      epic: loaded.issue.epic,
      epics,
      media: chip.media,
      files: loaded.issue.files,
      parts: loaded.issue.parts,
    });
  }

  private jiraCreateMessage(chip: Chip): ViewMessage {
    return {
      type: 'jiraCreate',
      ok: true,
      parentId: chip.id,
      quote: chip.quote,
      tone: chip.tone === 'idea' ? 'idea' : 'error',
      epics: this.jiraEpicViews(),
      media: chip.media,
    };
  }

  private async searchJiraEpics(query: string, ticket: number): Promise<void> {
    const auth = await this.readJiraAuth();
    if (this.disposed) {
      return;
    }
    if (!auth) {
      this.post({ type: 'jiraSearch', ticket, ok: false, notice: JIRA_FIELDS });
      return;
    }
    const found = await searchEpics(auth, query);
    if (this.disposed) {
      return;
    }
    if (!found.ok) {
      this.post({ type: 'jiraSearch', ticket, ok: false, notice: found.detail });
      return;
    }
    this.post({ type: 'jiraSearch', ticket, ok: true, epics: found.epics });
  }

  private async rememberJiraEpic(name: string, url: string): Promise<void> {
    const auth = await this.readJiraAuth();
    if (this.disposed) {
      return;
    }
    const epic = auth ? epicOnSite(auth.site, name, url) : undefined;
    if (!epic) {
      this.post({ type: 'jiraNotice', notice: auth ? JIRA_SITE_EPIC : JIRA_FIELDS });
      this.postJiraEpics();
      return;
    }
    const prev = this.jiraEpics;
    const rest = prev.filter((item) => item.url !== epic.url);
    this.jiraEpics = [epic, ...rest].slice(0, 40);
    if (!(await this.persist())) {
      this.jiraEpics = prev;
      this.post({ type: 'jiraNotice', notice: PROFILE_ERROR });
      this.postJiraEpics();
      return;
    }
    if (this.disposed) {
      return;
    }
    this.postJiraEpics();
    await this.pushSettingsJira();
  }

  private async forgetJiraEpic(url: string): Promise<void> {
    const prev = this.jiraEpics;
    const next = prev.filter((item) => item.url !== url.trim());
    if (next.length === prev.length) {
      return;
    }
    this.jiraEpics = next;
    if (!(await this.persist())) {
      this.jiraEpics = prev;
      this.post({ type: 'jiraNotice', notice: PROFILE_ERROR });
      this.postJiraEpics();
      return;
    }
    if (this.disposed) {
      return;
    }
    this.postJiraEpics();
    await this.pushSettingsJira();
  }

  private async createJiraIssue(
    parentId: string,
    url: string,
    title: string,
    body: string,
    issueType: string,
    ticket: number,
    parts: unknown,
    attach: unknown,
  ): Promise<void> {
    if (!this.canWriteTask()) {
      this.jiraResult(ticket, false, TASK_DENIED);
      return;
    }
    const chip = this.taskParent(parentId);
    if (!chip || (chip.tone !== 'error' && chip.tone !== 'idea')) {
      this.jiraResult(ticket, false, SEND_REFUSED);
      return;
    }
    const auth = await this.readJiraAuth();
    if (this.disposed) {
      return;
    }
    const epic = auth ? epicOnSite(auth.site, 'эпик', url) : undefined;
    if (!auth || !epic) {
      this.jiraResult(ticket, false, auth ? JIRA_SITE_EPIC : JIRA_FIELDS);
      return;
    }
    const doc = jiraDocument(chip, parts, attach, body);
    const named = this.jiraEpics.find((item) => item.url === epic.url);
    const created = await createIssue(
      auth,
      named ?? epic,
      title,
      doc.text,
      issueType === 'Bug' || issueType === 'DevTaskFrontend' ? issueType : issueTypeForTone(chip.tone),
    );
    if (this.disposed) {
      return;
    }
    if (!created.ok) {
      this.jiraResult(ticket, false, created.detail);
      return;
    }
    const filesNotice = await this.landChipFiles(auth, created.url, chip, doc);
    if (this.disposed) {
      return;
    }
    this.deliveryNotice = '';
    const wrote = await this.postIntoThread(parentId, taskNote(created.url));
    if (this.disposed) {
      return;
    }
    if (!wrote) {
      this.jiraResult(
        ticket,
        false,
        this.withFileNotice(`${noticeWithReason(SEND_REFUSED, this.deliveryNotice)}. ${JIRA_LEFT}`, filesNotice),
      );
      return;
    }
    const refreshed = await this.refreshThread(parentId);
    if (this.disposed) {
      return;
    }
    if (!refreshed) {
      this.jiraResult(
        ticket,
        false,
        this.withFileNotice(`${noticeWithReason(SEND_ERROR, this.deliveryNotice)}. ${JIRA_LEFT}`, filesNotice),
      );
      return;
    }
    this.jiraResult(ticket, true, filesNotice || undefined);
  }

  private async updateJiraIssue(
    parentId: string,
    issueUrl: string,
    epicUrl: string,
    title: string,
    body: string,
    issueType: string,
    ticket: number,
    parts: unknown,
    attach: unknown,
    drop: unknown,
  ): Promise<void> {
    if (!this.canWriteTask()) {
      this.jiraResult(ticket, false, TASK_DENIED);
      return;
    }
    const chip = this.taskParent(parentId);
    if (!chip) {
      this.jiraResult(ticket, false, SEND_REFUSED);
      return;
    }
    const auth = await this.readJiraAuth();
    if (this.disposed) {
      return;
    }
    const issueKey = epicKeyFromUrl(issueUrl);
    let origin = '';
    try {
      origin = new URL(issueUrl).origin;
    } catch {
      origin = '';
    }
    const epic = auth ? epicOnSite(auth.site, 'эпик', epicUrl) : undefined;
    if (!auth || !issueKey || origin !== auth.site || !epic) {
      this.jiraResult(
        ticket,
        false,
        !auth ? JIRA_FIELDS : !issueKey || origin !== auth.site ? JIRA_SITE_ISSUE : JIRA_SITE_EPIC,
      );
      return;
    }
    const allowed = new Map(chip.media.map((item) => [chipMediaKey(item.url), item]));
    const heldParts = heldPartsOf(parts, allowed) ?? [{ kind: 'text' as const, text: body }];
    const heldAttach = heldList(attach, allowed);
    const dropped = heldDrop(drop);
    const keep = new Set<string>();
    for (const part of heldParts) {
      if (part.kind === 'media' && part.attachmentId) {
        keep.add(part.attachmentId);
      }
    }
    for (const item of heldAttach) {
      if (item.attachmentId) {
        keep.add(item.attachmentId);
      }
    }
    const wanted: Chip['media'] = [];
    const seen = new Set<string>();
    const consider = (file: HeldMedia): void => {
      if (file.host !== 'discord') {
        return;
      }
      const key = chipMediaKey(file.url);
      const media = key ? allowed.get(key) : undefined;
      if (!key || !media || seen.has(key)) {
        return;
      }
      seen.add(key);
      wanted.push(media);
    };
    for (const part of heldParts) {
      if (part.kind === 'media') {
        consider(part);
      }
    }
    for (const item of heldAttach) {
      consider(item);
    }
    const labels = new Map(wanted.map((item) => [chipMediaKey(item.url), chipFileName(item.url, item.kind)]));
    const missed: string[] = [];
    const uploaded = new Map<string, { id: string; name: string; video: boolean }>();
    if (wanted.length > 0 && this.token && this.channelId) {
      const downloaded = await readChipFiles(
        this.token,
        this.channelId,
        chip.id,
        wanted.map((item) => item.url),
      );
      if (this.disposed) {
        return;
      }
      const byKey = new Map<string, ChipFile>(downloaded.map((file) => [file.key, file]));
      for (const media of wanted) {
        const key = chipMediaKey(media.url);
        const file = byKey.get(key);
        if (!file) {
          missed.push(labels.get(key) ?? chipFileName(media.url, media.kind));
          continue;
        }
        const stored = await uploadIssueFile(auth, issueKey, file);
        if (this.disposed) {
          return;
        }
        if (!stored.ok) {
          missed.push(file.name);
          continue;
        }
        uploaded.set(key, { id: stored.id, name: file.name, video: file.kind === 'video' });
      }
    } else if (wanted.length > 0) {
      for (const item of wanted) {
        missed.push(labels.get(chipMediaKey(item.url)) ?? chipFileName(item.url, item.kind));
      }
    }
    const inlineMissed: string[] = [];
    const blocks: Array<JiraDescriptionBlock | JiraDescriptionMedia> = [];
    for (const part of heldParts) {
      if (part.kind === 'text') {
        blocks.push(part);
        continue;
      }
      const resolved = await this.resolveHeldMedia(auth, part, uploaded);
      if (this.disposed) {
        return;
      }
      if (!resolved) {
        inlineMissed.push(part.name || 'file');
        continue;
      }
      blocks.push(resolved);
    }
    const named = this.jiraEpics.find((item) => item.url === epic.url);
    const epicRef = named ?? epic;
    let wrote = await updateIssue(auth, issueKey, epicRef, title, blocks, issueType);
    if (this.disposed) {
      return;
    }
    if (!wrote.ok) {
      const mediaBlocks = blocks.filter((block): block is JiraDescriptionMedia => block.kind === 'media');
      const videos = mediaBlocks.filter((block) => block.video);
      const rest = blocks.filter((block) => block.kind !== 'media' || !block.video);
      const restUseful = rest.some((block) => (block.kind === 'text' ? block.text.trim() : Boolean(block.id)));
      if (videos.length > 0 && restUseful) {
        const again = await updateIssue(auth, issueKey, epicRef, title, rest, issueType);
        if (this.disposed) {
          return;
        }
        wrote = again;
        if (again.ok) {
          inlineMissed.push(...videos.map((block) => block.name));
        }
      }
    }
    if (!wrote.ok) {
      this.jiraResult(ticket, false, this.withFileNotice(wrote.detail, jiraFileNotice(missed, inlineMissed)));
      return;
    }
    const failed = await deleteIssueFiles(
      auth,
      issueKey,
      dropped.filter((item) => !keep.has(item.id)).map((item) => item.id),
    );
    if (this.disposed) {
      return;
    }
    const dropNames = failed.map((id) => dropped.find((item) => item.id === id)?.name || id);
    const filesNotice = [jiraFileNotice(missed, inlineMissed), jiraDropNotice(dropNames)].filter(Boolean).join('. ');
    this.jiraResult(ticket, true, filesNotice || undefined);
  }

  private async resolveHeldMedia(
    auth: JiraAuth,
    part: HeldMedia,
    uploaded: Map<string, { id: string; name: string; video: boolean }>,
  ): Promise<JiraDescriptionMedia | undefined> {
    if (part.host === 'discord') {
      const stored = uploaded.get(chipMediaKey(part.url));
      if (!stored) {
        return undefined;
      }
      const mediaId = await issueMediaId(auth, stored.id);
      if (!mediaId) {
        return undefined;
      }
      return {
        kind: 'media',
        id: mediaId,
        name: stored.name,
        video: stored.video,
        width: part.width,
        height: part.height,
      };
    }
    const mediaId = part.mediaId || (part.attachmentId ? await issueMediaId(auth, part.attachmentId) : '');
    if (!mediaId) {
      return undefined;
    }
    return {
      kind: 'media',
      id: mediaId,
      name: part.name || 'file',
      video: part.video,
      width: part.width,
      height: part.height,
    };
  }

  private withFileNotice(notice: string, filesNotice: string): string {
    if (!filesNotice) {
      return notice;
    }
    return `${notice} ${filesNotice}`;
  }

  private async landChipFiles(auth: JiraAuth, issueUrl: string, chip: Chip, doc: JiraDoc): Promise<string> {
    if (doc.files.length === 0) {
      return '';
    }
    const issueKey = epicKeyFromUrl(issueUrl);
    const labels = new Map(doc.files.map((item) => [chipMediaKey(item.url), chipFileName(item.url, item.kind)]));
    if (!issueKey || !this.token || !this.channelId) {
      return jiraFileNotice(
        doc.files.map((item) => labels.get(chipMediaKey(item.url)) ?? ''),
        [],
      );
    }
    const downloaded = await readChipFiles(
      this.token,
      this.channelId,
      chip.id,
      doc.files.map((item) => item.url),
    );
    if (this.disposed) {
      return '';
    }
    const byKey = new Map<string, ChipFile>(downloaded.map((file) => [file.key, file]));
    const missed: string[] = [];
    const uploaded = new Map<string, { id: string; name: string; video: boolean }>();
    for (const media of doc.files) {
      const key = chipMediaKey(media.url);
      const file = byKey.get(key);
      if (!file) {
        missed.push(labels.get(key) ?? chipFileName(media.url, media.kind));
        continue;
      }
      const stored = await uploadIssueFile(auth, issueKey, file);
      if (this.disposed) {
        return '';
      }
      if (!stored.ok) {
        missed.push(file.name);
        continue;
      }
      uploaded.set(key, { id: stored.id, name: file.name, video: file.kind === 'video' });
    }
    const inlineMissed: string[] = [];
    const blocks: Array<JiraDescriptionBlock | JiraDescriptionMedia> = [];
    for (const part of doc.parts) {
      if (part.kind === 'text') {
        blocks.push(part);
        continue;
      }
      const file = uploaded.get(chipMediaKey(part.url));
      if (!file) {
        continue;
      }
      const mediaId = await issueMediaId(auth, file.id);
      if (this.disposed) {
        return '';
      }
      if (!mediaId) {
        inlineMissed.push(file.name);
        continue;
      }
      blocks.push({
        kind: 'media',
        id: mediaId,
        name: file.name,
        video: file.video,
        width: part.width,
        height: part.height,
      });
    }
    if (blocks.some((block) => block.kind === 'media')) {
      const wrote = await writeIssueDescription(auth, issueKey, blocks);
      if (this.disposed) {
        return '';
      }
      if (!wrote.ok) {
        const mediaBlocks = blocks.filter((block): block is JiraDescriptionMedia => block.kind === 'media');
        const videos = mediaBlocks.filter((block) => block.video);
        const rest = blocks.filter((block) => block.kind !== 'media' || !block.video);
        if (videos.length > 0 && rest.length > 0) {
          const again = await writeIssueDescription(auth, issueKey, rest);
          if (this.disposed) {
            return '';
          }
          inlineMissed.push(...(again.ok ? videos : mediaBlocks).map((block) => block.name));
        } else {
          inlineMissed.push(...mediaBlocks.map((block) => block.name));
        }
      }
    }
    return jiraFileNotice(missed, inlineMissed);
  }

  private async rememberHook(channelId: string, hook: DiscordHook): Promise<void> {
    const prev = this.hooks[channelId];
    if (prev && prev.id === hook.id && prev.token === hook.token) {
      return;
    }
    this.hooks[channelId] = hook;
    await this.persist();
  }

  private taskParent(parentId: string): Chip | undefined {
    const chip = this.chipById(parentId);
    if (!chip || (chip.tone !== 'error' && chip.tone !== 'idea')) {
      return undefined;
    }
    return chip;
  }

  private async saveTaskLink(parentId: string, url: string, replyId: string, ticket: number): Promise<void> {
    if (!this.canWriteTask()) {
      this.taskResult(ticket, false, TASK_DENIED);
      return;
    }
    const link = url.trim();
    if (!isTaskUrl(link)) {
      this.taskResult(ticket, false, TASK_URL);
      return;
    }
    if (!this.token || !this.channelId) {
      this.taskResult(ticket, false, SEND_REFUSED);
      return;
    }
    const chip = this.taskParent(parentId);
    if (!chip) {
      this.taskResult(ticket, false, SEND_REFUSED);
      return;
    }
    const content = taskNote(link);
    this.deliveryNotice = '';
    if (replyId) {
      await this.editTaskNote(chip, replyId, content, ticket);
      return;
    }
    const wrote = await this.postIntoThread(parentId, content);
    if (this.disposed) {
      return;
    }
    if (!wrote) {
      this.taskResult(ticket, false, noticeWithReason(SEND_REFUSED, this.deliveryNotice));
      return;
    }
    const refreshed = await this.refreshThread(parentId);
    if (this.disposed) {
      return;
    }
    if (!refreshed) {
      this.taskResult(ticket, false, noticeWithReason(SEND_ERROR, this.deliveryNotice));
      return;
    }
    this.taskResult(ticket, true);
  }

  private async editTaskNote(chip: Chip, replyId: string, content: string, ticket: number): Promise<void> {
    if (!chip.threadId || !this.token || !this.channelId) {
      this.taskResult(ticket, false, SEND_REFUSED);
      return;
    }
    const current = await readThreadText(this.token, chip.threadId, replyId);
    if (this.disposed) {
      return;
    }
    if (!current.ok) {
      this.taskResult(
        ticket,
        false,
        current.missing ? TASK_GONE : noticeWithReason(SEND_REFUSED, current.detail),
      );
      return;
    }
    if (!isBetaTaskNote(current.text)) {
      this.taskResult(ticket, false, TASK_GONE);
      return;
    }
    const webhook = Boolean(this.session?.admin.id_discord_profile);
    const patched = await patchThreadNote(
      this.token,
      this.channelId,
      chip.threadId,
      replyId,
      content,
      this.hooks[this.channelId],
      webhook,
    );
    if (this.disposed) {
      return;
    }
    if (!patched.ok) {
      this.taskResult(ticket, false, noticeWithReason(EDIT_FAILED, patched.detail));
      return;
    }
    if (patched.hook) {
      await this.rememberHook(this.channelId, patched.hook);
    }
    if (this.disposed) {
      return;
    }
    const refreshed = await this.refreshThread(chip.id);
    if (this.disposed) {
      return;
    }
    if (!refreshed) {
      this.taskResult(ticket, false, noticeWithReason(SEND_ERROR, this.deliveryNotice));
      return;
    }
    this.taskResult(ticket, true);
  }

  private async deleteTaskLink(parentId: string, replyId: string, ticket: number): Promise<void> {
    if (!this.canWriteTask()) {
      this.taskResult(ticket, false, TASK_DENIED);
      return;
    }
    if (!this.token || !this.channelId) {
      this.taskResult(ticket, false, SEND_REFUSED);
      return;
    }
    const chip = this.taskParent(parentId);
    if (!chip?.threadId) {
      this.taskResult(ticket, false, SEND_REFUSED);
      return;
    }
    const current = await readThreadText(this.token, chip.threadId, replyId);
    if (this.disposed) {
      return;
    }
    if (!current.ok) {
      this.taskResult(
        ticket,
        false,
        current.missing ? TASK_GONE : noticeWithReason(SEND_REFUSED, current.detail),
      );
      return;
    }
    if (!isBetaTaskNote(current.text)) {
      this.taskResult(ticket, false, TASK_GONE);
      return;
    }
    this.deliveryNotice = '';
    const dropped = await deleteThreadNote(
      this.token,
      this.channelId,
      chip.threadId,
      replyId,
      this.hooks[this.channelId],
    );
    if (this.disposed) {
      return;
    }
    if (!dropped.ok) {
      this.taskResult(ticket, false, noticeWithReason(SEND_REFUSED, dropped.detail));
      return;
    }
    if (dropped.hook) {
      await this.rememberHook(this.channelId, dropped.hook);
    }
    if (this.disposed) {
      return;
    }
    const refreshed = await this.refreshThread(chip.id);
    if (this.disposed) {
      return;
    }
    if (!refreshed) {
      this.taskResult(ticket, false, noticeWithReason(SEND_ERROR, this.deliveryNotice));
      return;
    }
    this.taskResult(ticket, true);
  }

  private async postIntoThread(id: string, content: string): Promise<boolean> {
    const chip = this.chipById(id);
    if (!chip || !this.token || !this.channelId) {
      return false;
    }
    let threadId = chip.threadId;
    if (!threadId) {
      const started = await startThread(this.token, this.channelId, chip.id, threadTitle(chip.tone));
      const threadDetail = started.ok ? '' : started.detail;
      threadId = started.ok ? started.threadId : await messageThreadId(this.token, this.channelId, chip.id);
      if (!threadId) {
        this.noteDelivery(stepReason('создание ветки', threadDetail));
        return false;
      }
      chip.threadId = threadId;
    }
    const posted = await this.deliver(this.channelId, content, threadId, undefined, 'ответ в ветку');
    if (!posted) {
      return false;
    }
    if (chip.replyCount < 1) {
      chip.replyCount = 1;
    }
    return true;
  }

  private async refreshThread(id: string): Promise<boolean> {
    const chip = this.chipById(id);
    if (!chip?.threadId || !this.token) {
      this.noteDelivery('чтение ответов — ветка не найдена');
      return false;
    }
    this.threads.delete(id);
    const page = await listThreadReplies(this.token, chip.threadId);
    if (this.disposed || !this.chipById(id)) {
      return false;
    }
    if (!page.ok) {
      this.noteDelivery(stepReason('чтение ответов', page.detail));
      return false;
    }
    const replies = page.page.replies.map((reply) => this.paintReply(reply));
    this.threads.set(id, { replies, hasMore: page.page.hasMore });
    this.noteShell();
    if (this.prefs.locks.includes(id)) {
      return true;
    }
    this.post({
      type: 'thread',
      id,
      replies,
      hasMore: page.page.hasMore,
      mode: 'replace',
      force: true,
    });
    return true;
  }

  private async lookupGuild(channelId: string): Promise<string> {
    if (this.guildId) {
      return this.guildId;
    }
    const guild = await channelGuildId(this.token, channelId);
    if (guild) {
      this.guildId = guild;
    }
    return guild;
  }

  private rememberGuild(guildId: string): void {
    if (guildId) {
      this.guildId = guildId;
    }
  }

  private async ensureFace(): Promise<DiscordFace | undefined> {
    const id = this.session?.admin.id_discord_profile ?? '';
    const cached = this.prefs.discord;
    if (!id) {
      if (cached) {
        this.prefs = { ...clonePrefs(this.prefs), discord: null };
        await this.persist();
      }
      return undefined;
    }
    if (cached && cached.id === id && cached.name && cached.avatar) {
      this.faceDetail = '';
      return cached;
    }
    if (!this.token) {
      this.faceDetail = 'токен бота не задан';
      return undefined;
    }
    const loaded = await loadDiscordFace(this.token, id);
    if (!loaded.face) {
      this.faceDetail = loaded.detail;
      return cached && cached.id === id ? cached : undefined;
    }
    this.faceDetail = '';
    this.prefs = { ...clonePrefs(this.prefs), discord: loaded.face };
    await this.persist();
    return loaded.face;
  }

  private async deliver(
    channelId: string,
    content: string,
    threadId = '',
    embed?: DiscordEmbed,
    step = '',
  ): Promise<PostedMessage | undefined> {
    const discordId = this.session?.admin.id_discord_profile ?? '';
    if (!discordId) {
      const posted = await postMessage(this.token, threadId || channelId, content, embed);
      if (!posted.ok) {
        this.noteDelivery(stepReason(step, posted.detail));
        return undefined;
      }
      return posted.message;
    }
    const face = await this.ensureFace();
    if (!face) {
      this.noteDelivery(stepReason(step, noticeWithReason(DISCORD_PROFILE, this.faceDetail)));
      return undefined;
    }
    const posted = await postAsFace(this.token, channelId, content, face, this.hooks[channelId], threadId, embed);
    if (!posted.ok) {
      const reason = posted.denied ? noticeWithReason(WEBHOOK_DENIED, posted.detail) : posted.detail;
      this.noteDelivery(stepReason(step, reason));
      return undefined;
    }
    const prev = this.hooks[channelId];
    if (!prev || prev.id !== posted.hook.id || prev.token !== posted.hook.token) {
      this.hooks[channelId] = posted.hook;
      await this.persist();
    }
    return posted.message;
  }

  private noteDelivery(detail: string): void {
    const text = detail.replace(/\s+/g, ' ').trim();
    if (!text) {
      return;
    }
    const parts = this.deliveryNotice ? this.deliveryNotice.split('; ') : [];
    if (parts.includes(text)) {
      return;
    }
    parts.push(text);
    this.deliveryNotice = parts.join('; ');
  }

  private paintChip(chip: Chip): Chip {
    if (chip.release || chip.tone !== 'talk' || chip.avatar) {
      return chip;
    }
    const avatar = this.cachedAvatar(chip.name);
    return avatar ? { ...chip, avatar } : chip;
  }

  private paintReply(reply: Reply): Reply {
    if (reply.avatar) {
      return reply;
    }
    const avatar = this.cachedAvatar(reply.name);
    return avatar ? { ...reply, avatar } : reply;
  }

  private cachedAvatar(name: string): string {
    const face = this.prefs.discord;
    if (!face || !name || name !== face.name) {
      return '';
    }
    return face.avatar;
  }

  /** Puts a release just written to id_channel_fix on the release page, including when that page was empty. */
  private showPostedFix(chip: Chip | undefined): void {
    if (!chip) {
      void this.loadFixes(this.pollGeneration);
      return;
    }
    const painted = this.paintChip(chip);
    if (newerId(painted.id, this.fixNewest) === painted.id) {
      this.fixNewest = painted.id;
    }
    const index = this.fixChips.findIndex((item) => item.id === painted.id);
    if (index >= 0) {
      this.fixChips[index] = painted;
      this.postFix(this.fixChips, 'replace', this.fixHasMore);
      return;
    }
    if (this.sortOldestFixes) {
      this.fixChips.unshift(painted);
      this.postFix([painted], 'prepend', this.fixHasMore);
      return;
    }
    this.fixChips.push(painted);
    this.postFix([painted], 'append', this.fixHasMore);
  }

  private placeChip(chip: Chip): void {
    const painted = this.paintChip(chip);
    chip = painted;
    const index = this.chips.findIndex((item) => item.id === chip.id);
    if (index >= 0) {
      this.chips[index] = chip;
    } else if (this.sortOldestBags) {
      this.chips.unshift(chip);
    } else {
      this.chips.push(chip);
    }
    if (newerId(chip.id, this.fetchNewest) === chip.id) {
      this.fetchNewest = chip.id;
    }
  }

  private clearChannel(): void {
    this.dropSearch();
    this.pollGeneration += 1;
    this.clearPollTimers();
    this.channelId = '';
    this.fixChannelId = '';
    this.guildId = '';
    this.token = '';
    this.seal?.setProjectReady(false);
    this.chips = [];
    this.threads.clear();
    this.opening.clear();
    this.loadingReplies.clear();
    this.hasMore = false;
    this.fetchOldest = '';
    this.fetchNewest = '';
    this.resetFixes();
    this.postFix([], 'replace', false);
    this.noteShell();
  }

  private canFamily(family: string): boolean {
    const session = this.session;
    if (!session) {
      return false;
    }
    const project = pickProject(session.projects, this.prefs.activeProjectId);
    return project !== undefined && hasFamily(session.rules, project.id_project, family);
  }

  private managesProject(id: number): boolean {
    const session = this.session;
    if (!session) {
      return false;
    }
    const project = session.projects.find((item) => item.id === id);
    return project !== undefined && hasFamily(session.rules, project.id_project, 'manage_project');
  }

  private canEditProjectRights(id: number): boolean {
    const session = this.session;
    if (!session) {
      return false;
    }
    const project = session.projects.find((item) => item.id === id);
    return project !== undefined && mayEditProjectRights(session.rules, project.id_project);
  }

  private postShell(): void {
    this.noteShell();
    if (this.shell) {
      this.post(this.shell);
    }
  }

  private noteShell(): void {
    const session = this.session;
    if (!session) {
      return;
    }
    this.shell = {
      type: 'shell',
      admins: this.admins.map((admin) => ({
        id: admin.id,
        idProfile: admin.id_profile,
        nickname: admin.nickname,
      })),
      activeProfileId: session.admin.id_profile,
      projects: session.projects.map((project) => ({ id: project.id, title: project.title })),
      activeProjectId: this.prefs.activeProjectId,
      canManageProjectIds: session.projects
        .filter((project) => hasFamily(session.rules, project.id_project, 'manage_project'))
        .map((project) => project.id),
      canCreateProject: mayCreateProject(session.rules),
      slotProd: session.slots.prod,
      slotTest: session.slots.test,
      canWriteMessage: this.canFamily('write_message'),
      canWriteFix: this.canFamily('write_fix'),
      fonts: fontsOf(this.prefs),
      bagsPageSize: this.prefs.bagsPageSize,
      fixesPageSize: this.prefs.fixesPageSize,
      bagsShowThread: this.prefs.bagsShowThread,
      locks: [...this.prefs.locks],
      loadedThreadIds: [...this.threads.keys()],
      sortOldestBags: this.sortOldestBags,
      sortOldestFixes: this.sortOldestFixes,
      showErrors: this.showErrors,
      showIdeas: this.showIdeas,
      showMessages: this.showMessages,
      showAndroid: this.showAndroid,
      showIos: this.showIos,
      onlyWithoutTask: this.onlyWithoutTask,
      onlyWithoutFix: this.onlyWithoutFix,
    };
    this.syncTabTitle();
  }

  /** Editor tab label: "BetaFix - project", or BetaFix when none is open. */
  private syncTabTitle(): void {
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    this.applyTabTitle(project?.title ?? '');
  }

  private applyTabTitle(projectTitle: string): void {
    const name = projectTitle.trim();
    const title = name ? `BetaFix - ${name}` : 'BetaFix';
    if (this.panel.title !== title) {
      this.panel.title = title;
    }
  }

  private post(message: ViewMessage): void {
    if (message.type === 'shell') {
      this.shell = message;
    } else if (message.type === 'fonts' && this.shell) {
      this.shell = { ...this.shell, fonts: message.fonts };
    } else if (message.type === 'pageSizes' && this.shell) {
      this.shell = {
        ...this.shell,
        bagsPageSize: message.bagsPageSize,
        fixesPageSize: message.fixesPageSize,
      };
    } else if (message.type === 'bagsShowThread' && this.shell) {
      this.shell = { ...this.shell, bagsShowThread: message.value };
    } else if (message.type === 'locks' && this.shell) {
      this.shell = { ...this.shell, locks: message.locks };
    } else if (message.type === 'chips') {
      this.latest = { type: 'chips', chips: this.chips, mode: 'replace', hasMore: this.hasMore };
    } else if (message.type === 'auth' || message.type === 'status') {
      this.latest = message;
    }
    if (!this.ready || this.disposed) {
      return;
    }
    void this.panel.webview.postMessage(message);
  }
}

function isBetaFixText(text: string): boolean {
  return isBetaFixNote(text);
}

function parseSyncFixIds(raw: string): { ok: true; ids: number[] } | { ok: false } {
  const text = raw.trim();
  if (!text) {
    return { ok: true, ids: [] };
  }
  const parts = text.split(',').map((part) => part.trim()).filter((part) => part.length > 0);
  if (parts.length === 0 || parts.length > 200) {
    return { ok: false };
  }
  const ids: number[] = [];
  const seen = new Set<number>();
  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      return { ok: false };
    }
    const id = Number(part);
    if (!Number.isSafeInteger(id) || id < 1) {
      return { ok: false };
    }
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return { ok: true, ids };
}

function createFailure(result: { ok: false; reason: 'exists' | 'failed' | 'orphan'; code?: string }): string {
  if (result.reason === 'exists') {
    return DATA_EXISTS;
  }
  if (result.reason === 'orphan') {
    return CREATE_ORPHAN;
  }
  return `${CREATE_FAILED}. Code ${result.code ?? '0'}`;
}

function credentialError(publishable: string, password: string): string {
  if (!publishable || !password) {
    return ENTER_CREDENTIALS;
  }
  if (/[\r\n]/.test(publishable)) {
    return WRONG_CREDENTIALS;
  }
  if (password.length < 3) {
    return SHORT_PASSWORD;
  }
  return '';
}

function fontsOf(prefs: ProfilePrefs): FontView {
  return {
    fontPage: prefs.fontPage,
    fontChip: prefs.fontChip,
    fontQuote: prefs.fontQuote,
    fontScale: prefs.fontScale,
  };
}

function html(webview: vscode.Webview, media: vscode.Uri): string {
  const css = webview.asWebviewUri(vscode.Uri.joinPath(media, 'panel.css'));
  const script = webview.asWebviewUri(vscode.Uri.joinPath(media, 'panel.js'));
  const csp = [
    "default-src 'none'",
    `style-src ${webview.cspSource}`,
    `script-src ${webview.cspSource}`,
    `img-src ${webview.cspSource} data: https://cdn.discordapp.com https://*.discordapp.com https://*.discordapp.net`,
    `media-src https://cdn.discordapp.com https://*.discordapp.com https://*.discordapp.net`,
  ].join('; ');
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${css}" />
  <title>BetaFix</title>
</head>
<body>
  <section id="boot"><span class="spinner"></span></section>
  <section id="auth" hidden>
    <div class="auth-head">
      <h1>Авторизация</h1>
      <button id="auth-seal" class="history-btn" type="button" title="Хеш для Supabase" aria-label="Хеш для Supabase">${icon(SETTINGS6)}</button>
    </div>
    <div class="auth-tabs" role="tablist">
      <button type="button" class="auth-tab" id="tab-login" role="tab" aria-selected="true">Войти</button>
      <button type="button" class="auth-tab" id="tab-create" role="tab" aria-selected="false">Создать</button>
    </div>
    <label class="auth-create" for="nickname" hidden>Имя профиля</label>
    <input class="auth-create" id="nickname" type="text" spellcheck="false" autocomplete="off" hidden />
    <label for="key">Публичный ключ</label>
    <input id="key" type="text" spellcheck="false" autocomplete="off" />
    <label for="password">Пароль</label>
    <div class="auth-password">
      <input id="password" type="password" spellcheck="false" autocomplete="off" />
      <button id="password-toggle" type="button" title="Показать пароль" aria-label="Показать пароль" aria-pressed="false">${icon(EYE, 'show')}${icon(EYE_OFF, 'hide')}</button>
    </div>
    <label class="auth-create" for="discord" hidden>Discord id</label>
    <input class="auth-create" id="discord" type="text" spellcheck="false" autocomplete="off" inputmode="numeric" hidden />
    <label class="auth-create" for="code" hidden>Проверочный код</label>
    <input class="auth-create" id="code" type="text" spellcheck="false" autocomplete="off" hidden />
    <button type="button" id="login"><span id="login-label">Войти</span><span id="login-spin" class="spinner" hidden></span></button>
    <p id="auth-error" class="error" hidden></p>
  </section>
  <div id="chrome" hidden>
    <div class="history-bar">
      <div class="bf-drop" id="project-drop">
        <button id="toolbar-project" class="history-btn" type="button" aria-label="Проект" aria-haspopup="menu" aria-expanded="false">${icon(APPS)}</button>
        <div id="project-menu" class="bf-menu" hidden>
          <div class="bf-menu-body">
            <div id="project-list" class="bf-menu-scroll"></div>
            <div id="project-bar" class="bf-overlay" hidden><div id="project-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <div class="bf-menu-create">
            <button id="project-create" class="history-btn" type="button" disabled title="Создать проект" aria-label="Создать проект">${icon(ADD)}</button>
          </div>
        </div>
      </div>
      <div class="bf-drop" id="profile-drop">
        <button id="toolbar-profile" class="history-btn" type="button" aria-label="Профиль" aria-haspopup="menu" aria-expanded="false">${icon(PERSON)}</button>
        <div id="profile-menu" class="bf-menu" hidden>
          <div class="bf-menu-body">
            <div id="profile-list" class="bf-menu-scroll"></div>
            <div id="profile-bar" class="bf-overlay" hidden><div id="profile-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <div class="bf-menu-create">
            <button class="history-btn" type="button" disabled title="Создать профиль" aria-label="Создать профиль">${icon(ADD)}</button>
          </div>
        </div>
      </div>
      <span class="toolbar-spacer" aria-hidden="true"></span>
      <div class="toolbar-extra">
        <button id="toolbar-collapse" class="history-btn" type="button" title="Свернуть все группы" aria-label="Свернуть все группы">${icon(CONTRACT, 'collapse')}${icon(EXPAND, 'expand')}</button>
        <button id="toolbar-explorer" class="history-btn" type="button" title="Проводник" aria-label="Проводник">${icon(EXPLORER)}</button>
        <button id="toolbar-seal" class="history-btn" type="button" title="Хеш для Supabase" aria-label="Хеш для Supabase">${icon(SETTINGS6)}</button>
        <button id="toolbar-settings" class="history-btn" type="button" title="Настройки" aria-label="Настройки">${icon(GEAR)}</button>
      </div>
    </div>
    <div class="bf-pages">
      <button id="page-refresh" class="history-btn" type="button" title="Обновить" aria-label="Обновить"><span class="scale-ico scale-ico-refresh"></span></button>
      <button id="page-bags" class="bf-page-btn" type="button" aria-pressed="true" title="Двойной клик — настройки">Баги</button>
      <button id="page-fixes" class="bf-page-btn" type="button" aria-pressed="false" title="Двойной клик — настройки">Релизный фикс</button>
      <span class="bf-pages-spacer" aria-hidden="true"></span>
      <button id="page-sync" class="history-btn" type="button" title="Синхронизация Discord" aria-label="Синхронизация Discord" disabled>${icon(RECORD_MAIL)}</button>
    </div>
    <div class="bf-filters">
      <button id="search-open" class="history-btn" type="button" title="Поиск" aria-label="Поиск" aria-expanded="false"><span class="scale-ico scale-ico-search"></span></button>
      <div id="search-box" class="bf-search" hidden>
        <div class="bf-search-field">
          <input id="search-input" type="text" spellcheck="false" autocomplete="off" aria-label="Поиск" />
          <span id="search-chips" class="bf-search-chips">
            <button id="search-error" class="bf-search-chip is-error" type="button" aria-pressed="true" title="Ошибка" aria-label="Ошибка"></button>
            <button id="search-idea" class="bf-search-chip is-idea" type="button" aria-pressed="true" title="Предложение" aria-label="Предложение"></button>
          </span>
        </div>
        <button id="search-close" class="history-btn" type="button" title="Закрыть поиск" aria-label="Закрыть поиск"><span class="scale-ico scale-ico-search-close"></span></button>
      </div>
      <button id="sort-order" class="history-btn" type="button" aria-pressed="false" title="Сначала старые" aria-label="Сначала старые"><span class="scale-ico scale-ico-sort"></span></button>
      <button id="filter-android" class="history-btn review-filter os-filter" type="button" aria-pressed="true" aria-label="Android"></button>
      <button id="filter-ios" class="history-btn review-filter os-filter" type="button" aria-pressed="true" aria-label="iOS"></button>
      <button id="filter-errors" class="history-btn review-filter" type="button" aria-pressed="true">Ошибки</button>
      <button id="filter-ideas" class="history-btn review-filter" type="button" aria-pressed="true">Предложения</button>
      <button id="filter-messages" class="history-btn review-filter" type="button" aria-pressed="true">Сообщения</button>
      <button id="filter-without-task" class="history-btn absence-filter" type="button" aria-pressed="false" title="Показать только без задач">Без задач</button>
      <button id="filter-without-fix" class="history-btn absence-filter" type="button" aria-pressed="false" title="Показать только без релиз-ответов">Без релиз-ответов</button>
      <button id="filter-apply" class="history-btn" type="button" hidden title="Применить фильтры" aria-label="Применить фильтры"><span class="scale-ico scale-ico-apply"></span></button>
      <span class="bf-filters-spacer" aria-hidden="true"></span>
      <button id="font-grow" class="history-btn" type="button" title="Увеличить текст пользователя" aria-label="Увеличить текст пользователя"><span class="scale-ico scale-ico-grow"></span></button>
      <button id="font-shrink" class="history-btn" type="button" title="Уменьшить текст пользователя" aria-label="Уменьшить текст пользователя"><span class="scale-ico scale-ico-shrink"></span></button>
    </div>
  </div>
  <div class="bf-stage">
    <section id="status" hidden>
      <span id="status-spin" class="spinner" hidden></span>
      <p id="status-text"></p>
    </section>
    <section id="list-view" class="bf-page" hidden>
      <p id="banner" class="error" hidden></p>
      <div id="list-wrap">
        <div id="list">
          <div id="chips"></div>
        </div>
        <div id="bar" hidden><div id="thumb"></div></div>
      </div>
      <form id="bf-talk" class="bf-talk" hidden>
        <div class="bf-talk-source">
          <div id="bf-talk-targets" class="bf-talk-targets" hidden></div>
          <div id="bf-talk-switches" class="bf-talk-switches" hidden>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">Релизный фикс</span>
              <input id="bf-talk-fix" type="checkbox" />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">Android</span>
              <input id="bf-talk-android" type="checkbox" checked disabled />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">iOS</span>
              <input id="bf-talk-ios" type="checkbox" checked disabled />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span id="bf-talk-release-name" class="bf-talk-switch-name">В работе</span>
              <input id="bf-talk-release" type="checkbox" disabled />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">Отметить пользователей</span>
              <input id="bf-talk-thanks" type="checkbox" checked disabled />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">Диалог</span>
              <input id="bf-talk-dialog" type="checkbox" disabled />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">Публикация</span>
              <input id="bf-talk-publish" type="checkbox" disabled />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
          </div>
        </div>
        <div id="bf-talk-dialog-field" class="bf-talk-row" hidden>
          ${spark('talk-dialog')}
          <div class="bf-talk-field">
            <textarea id="bf-talk-dialog-input" rows="1"></textarea>
            <div id="bf-talk-dialog-bar" class="bf-overlay" hidden><div id="bf-talk-dialog-thumb" class="bf-overlay-thumb"></div></div>
          </div>
        </div>
        <div class="bf-talk-row">
          ${spark('talk', true)}
          <div class="bf-talk-field">
            <textarea id="bf-talk-input" rows="1"></textarea>
            <div id="bf-talk-bar" class="bf-overlay" hidden><div id="bf-talk-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <button id="bf-talk-send" type="button" disabled aria-label="Отправить"></button>
        </div>
        <div id="bf-talk-thanks-row" class="bf-talk-thanks" hidden role="group" aria-label="Благодарность">
          <span id="bf-talk-thanks-icon" class="bf-talk-thanks-icon" aria-hidden="true"></span>
          <div id="bf-talk-thanks-chips" class="bf-talk-thanks-chips"></div>
        </div>
      </form>
    </section>
    <section id="fixes" class="bf-page" hidden>
      <p id="fixes-status" hidden></p>
      <div id="fixes-wrap">
        <div id="fixes-list">
          <div id="fixes-chips"></div>
        </div>
        <div id="fixes-bar" hidden><div id="fixes-thumb"></div></div>
      </div>
      <form id="bf-fix-edit" class="bf-talk bf-fix-edit" hidden>
        <button id="bf-fix-close" class="bf-fix-close" type="button" aria-label="Закрыть">${icon(CLOSE)}</button>
        <div class="bf-talk-source">
          <div class="bf-talk-switches">
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">Диалог</span>
              <input id="bf-fix-dialog" type="checkbox" />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">Android</span>
              <input id="bf-fix-android" type="checkbox" checked />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
            <label class="bf-talk-switch">
              <span class="bf-talk-switch-name">iOS</span>
              <input id="bf-fix-ios" type="checkbox" checked />
              <span class="bf-talk-switch-ui" aria-hidden="true"></span>
            </label>
          </div>
        </div>
        <div id="bf-fix-dialog-field" class="bf-talk-row" hidden>
          ${spark('fix-dialog')}
          <div class="bf-talk-field">
            <textarea id="bf-fix-dialog-input" rows="1"></textarea>
            <div id="bf-fix-dialog-bar" class="bf-overlay" hidden><div id="bf-fix-dialog-thumb" class="bf-overlay-thumb"></div></div>
          </div>
        </div>
        <div class="bf-talk-row">
          ${spark('fix', true)}
          <div class="bf-talk-field">
            <textarea id="bf-fix-input" rows="1"></textarea>
            <div id="bf-fix-bar" class="bf-overlay" hidden><div id="bf-fix-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <button id="bf-fix-send" type="button" disabled aria-label="Отправить"></button>
        </div>
      </form>
    </section>
  </div>
  <div id="bf-text-menu" class="bf-menu bf-text-menu" hidden role="menu">
    <button class="bf-row" type="button" data-action="summarize">Обобщить текст</button>
    <button class="bf-row" type="button" data-action="proofread">Поправить текст</button>
    <button class="bf-row bf-row-sub" type="button" data-action="suggest" aria-haspopup="menu"><span>Предложить вариант</span><span class="bf-row-caret" aria-hidden="true">▸</span></button>
    <button class="bf-row" type="button" data-action="improve">Улучшить текст</button>
  </div>
  <div id="bf-text-tone-menu" class="bf-menu bf-text-menu" hidden role="menu">
    <button class="bf-row" type="button" data-tone="pragmatic">Прагматичный</button>
    <button class="bf-row" type="button" data-tone="business">Деловой</button>
    <button class="bf-row" type="button" data-tone="casual">Лёгкий разговорный</button>
  </div>
  <div id="bf-fix-menu" class="bf-menu bf-fix-menu" hidden role="menu">
    <button id="bf-fix-menu-edit" class="bf-row" type="button" role="menuitem">Редактировать</button>
  </div>
  <div id="bf-task-menu" class="bf-menu bf-task-menu" hidden role="menu">
    <button id="bf-task-menu-create" class="bf-row" type="button" role="menuitem" hidden>Создать задачу</button>
    <button id="bf-task-menu-duplicate" class="bf-row" type="button" role="menuitem" hidden>Отметить как дубликат</button>
    <button id="bf-task-menu-link" class="bf-row" type="button" role="menuitem">Ссылка задачи</button>
    <button id="bf-task-menu-attach" class="bf-row" type="button" role="menuitem" hidden>Присоединить релизный фикс</button>
    <button id="bf-task-menu-edit" class="bf-row" type="button" role="menuitem" hidden>Редактировать</button>
    <button id="bf-task-menu-delete" class="bf-row" type="button" role="menuitem" hidden>Удалить</button>
  </div>
  <div id="bf-task-panel" class="bf-task-panel" hidden>
    <label class="bf-task-label" for="bf-task-input">Ссылка на задачу</label>
    <input id="bf-task-input" class="bf-task-input" type="text" spellcheck="false" />
    <button id="bf-task-save" class="bf-task-save" type="button" disabled>Сохранить</button>
  </div>
  <div id="bf-attach-panel" class="bf-task-panel" hidden>
    <label class="bf-task-label" for="bf-attach-input">fix_id</label>
    <input id="bf-attach-input" class="bf-task-input" type="text" inputmode="numeric" spellcheck="false" />
    <button id="bf-attach-save" class="bf-task-save" type="button" disabled>Присоединить</button>
  </div>
  <div id="bf-task-confirm" class="bf-task-panel bf-task-confirm" hidden>
    <p class="bf-task-ask">Удалить ссылку?</p>
    <div class="bf-task-confirm-row">
      <button id="bf-task-confirm-yes" class="bf-task-save" type="button">Удалить</button>
      <button id="bf-task-confirm-no" class="bf-task-quiet" type="button">Отмена</button>
    </div>
  </div>
  <div id="bf-jira-auth" class="bf-jira-shade" hidden>
    <form id="bf-jira-auth-card" class="bf-jira-card">
      <p class="bf-jira-title">Доступ Jira</p>
      <label class="bf-task-label" for="bf-jira-email">Почта</label>
      <input id="bf-jira-email" class="bf-task-input" type="text" spellcheck="false" autocomplete="off" />
      <label class="bf-task-label" for="bf-jira-token">API-токен</label>
      <input id="bf-jira-token" class="bf-task-input" type="text" spellcheck="false" autocomplete="off" />
      <label class="bf-task-label" for="bf-jira-site">Сайт</label>
      <input id="bf-jira-site" class="bf-task-input" type="text" spellcheck="false" autocomplete="off" placeholder="https://….atlassian.net" />
      <p class="bf-jira-note">Почта, токен и сайт сохраняются в секретах расширения. Кто откроет настройки на этой машине, увидит их и сможет создавать задачи в Jira от этой почты.</p>
      <div class="bf-task-confirm-row">
        <button id="bf-jira-auth-save" class="bf-task-save" type="submit" disabled>Сохранить</button>
        <button id="bf-jira-auth-cancel" class="bf-task-quiet" type="button">Отмена</button>
      </div>
    </form>
  </div>
  <div id="bf-jira-create" class="bf-jira-shade" hidden>
    <div id="bf-jira-create-bar" class="bf-overlay" hidden><div id="bf-jira-create-thumb" class="bf-overlay-thumb"></div></div>
    <form id="bf-jira-create-card" class="bf-jira-create">
      <div class="bf-jira-head">
        <p id="bf-jira-create-title" class="bf-jira-title">Задача в эпик</p>
        <button id="bf-jira-close" class="bf-jira-close" type="button" aria-label="Закрыть">${icon(CLOSE)}</button>
      </div>
      <div id="bf-jira-form-wrap" class="bf-jira-form-wrap">
        <div id="bf-jira-form" class="bf-jira-form">
          <div class="bf-jira-types" role="group" aria-label="Тип задачи">
            <button id="bf-jira-type-bug" class="bf-jira-type" type="button" aria-pressed="true">Баг</button>
            <button id="bf-jira-type-idea" class="bf-jira-type" type="button" aria-pressed="false">Предложение</button>
          </div>
          <div id="bf-jira-picked" class="bf-jira-picked" hidden>
            <span id="bf-jira-picked-key" class="bf-jira-picked-key"></span>
            <span id="bf-jira-picked-name" class="bf-jira-picked-name"></span>
            <a id="bf-jira-epic" class="bf-jira-picked-open" href="">Открыть</a>
          </div>
          <p id="bf-jira-epic-empty" class="bf-jira-picked is-empty">Выберите эпик в списке ниже</p>
          <label class="bf-task-label" for="bf-jira-search">Поиск</label>
          <input id="bf-jira-search" class="bf-task-input" type="text" spellcheck="false" autocomplete="off" placeholder="Название, ключ или ссылка" />
          <p id="bf-jira-hint" class="bf-jira-hint">Сохранённые</p>
          <div class="bf-jira-hits-wrap">
            <div id="bf-jira-hits" class="bf-jira-hits"></div>
            <div id="bf-jira-hits-bar" class="bf-overlay" hidden><div id="bf-jira-hits-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <label class="bf-task-label" for="bf-jira-title">Название</label>
          <input id="bf-jira-title" class="bf-task-input" type="text" spellcheck="false" autocomplete="off" />
          <label class="bf-task-label" id="bf-jira-body-label">Текст</label>
          <div class="bf-jira-body">
            <div id="bf-jira-body" class="bf-jira-doc" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="bf-jira-body-label" spellcheck="true"></div>
            <div id="bf-jira-body-bar" class="bf-overlay" hidden><div id="bf-jira-body-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <section id="bf-jira-attach" class="bf-jira-block">
            <p class="bf-task-label">Вложения</p>
            <div id="bf-jira-files" class="bf-jira-files"></div>
          </section>
          <section id="bf-jira-offers" class="bf-jira-block" hidden>
            <p class="bf-task-label">Файлы отзыва</p>
            <div id="bf-jira-offer-files" class="bf-jira-files"></div>
          </section>
        </div>
        <div id="bf-jira-form-bar" class="bf-overlay" hidden><div id="bf-jira-form-thumb" class="bf-overlay-thumb"></div></div>
      </div>
      <button id="bf-jira-save" class="bf-task-save" type="submit" disabled>Сохранить</button>
      <div id="bf-jira-load" class="bf-jira-load" hidden><span class="spinner" aria-hidden="true"></span></div>
      <button id="bf-jira-resize" class="bf-jira-resize" type="button" aria-label="Размер окна"></button>
    </form>
  </div>
  <div id="bf-media-shade" class="bf-media-shade" hidden>
    <button id="bf-media-prev" class="bf-media-arrow is-prev" type="button" hidden aria-label="Предыдущее"></button>
    <div class="bf-media-frame">
      <img id="bf-media-image" alt="" hidden />
      <video id="bf-media-video" controls playsinline hidden></video>
      <p id="bf-media-fail" class="bf-media-fail" hidden>Не удалось открыть</p>
    </div>
    <button id="bf-media-next" class="bf-media-arrow is-next" type="button" hidden aria-label="Следующее"></button>
  </div>
  <div id="bf-notices" class="bf-notices"></div>
  <script src="${script}"></script>
</body>
</html>`;
}

function spark(field: string, reply = false): string {
  const label = reply ? 'Предложить ответ' : 'Править текст';
  return `<button class="bf-text-spark" type="button" data-field="${field}" disabled aria-label="${label}">${icon(SPARKLE_FILL)}</button>`;
}

function icon(markup: string, mode?: string): string {
  const attr = mode ? ` data-mode="${mode}"` : '';
  return `<span class="tool-icon"${attr}>${markup}</span>`;
}

const SPARKLE_FILL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.0007 1.20825 18.3195 3.68108 20.7923 4.99992 18.3195 6.31876 17.0007 8.79159 15.6818 6.31876 13.209 4.99992 15.6818 3.68108 17.0007 1.20825ZM8.00065 4.33325 10.6673 9.33325 15.6673 11.9999 10.6673 14.6666 8.00065 19.6666 5.33398 14.6666.333984 11.9999 5.33398 9.33325 8.00065 4.33325ZM19.6673 16.3333 18.0007 13.2083 16.334 16.3333 13.209 17.9999 16.334 19.6666 18.0007 22.7916 19.6673 19.6666 22.7923 17.9999 19.6673 16.3333Z"/></svg>`;
const PERSON = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5" r="2.25" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M3 13.5c0-2.485 2.239-4.5 5-4.5s5 2.015 5 4.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
const APPS = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.25" y="2.25" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="8.95" y="2.25" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="2.25" y="8.95" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="8.95" y="8.95" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`;
const ADD = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.5C8 1.22386 7.77614 1 7.5 1C7.22386 1 7 1.22386 7 1.5V7H1.5C1.22386 7 1 7.22386 1 7.5C1 7.77614 1.22386 8 1.5 8H7V13.5C7 13.7761 7.22386 14 7.5 14C7.77614 14 8 13.7761 8 13.5V8H13.5C13.7761 8 14 7.77614 14 7.5C14 7.22386 13.7761 7 13.5 7H8V1.5Z"/></svg>`;
const CONTRACT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 5L12 11L6 5H18ZM18 19L12 13L6 19H18Z"/></svg>`;
const EXPAND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 9L12 3L6 9H18ZM18 15L12 21L6 15H18Z"/></svg>`;
const EXPLORER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5V19H19V5H12ZM4 3H20C20.5523 3 21 3.44772 21 4V20C21 20.5523 20.5523 21 20 21H4C3.44772 21 3 20.5523 3 20V4C3 3.44772 3.44772 3 4 3Z"/></svg>`;
const SETTINGS6 = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.5 2.47363L23 11.9999L17.5 21.5262H6.5L1 11.9999L6.5 2.47363H17.5ZM8.63398 8.16979L13.634 16.83L15.366 15.83L10.366 7.16979L8.63398 8.16979Z"/></svg>`;
const EYE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const EYE_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const RECORD_MAIL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9.74284 15H14.2572C13.4718 14.0491 13 12.8296 13 11.5C13 8.46243 15.4624 6 18.5 6C21.5376 6 24 8.46243 24 11.5C24 14.5376 21.5376 17 18.5 17H5.5C2.46243 17 0 14.5376 0 11.5C0 8.46243 2.46243 6 5.5 6C8.53757 6 11 8.46243 11 11.5C11 12.8296 10.5282 14.0491 9.74284 15ZM5.5 13C6.32843 13 7 12.3284 7 11.5C7 10.6716 6.32843 10 5.5 10C4.67157 10 4 10.6716 4 11.5C4 12.3284 4.67157 13 5.5 13ZM18.5 13C19.3284 13 20 12.3284 20 11.5C20 10.6716 19.3284 10 18.5 10C17.6716 10 17 10.6716 17 11.5C17 12.3284 17.6716 13 18.5 13Z"/></svg>`;
const GEAR = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M7.99997 6C6.89497 6 5.99997 6.895 5.99997 8C5.99997 9.105 6.89497 10 7.99997 10C9.10497 10 9.99997 9.105 9.99997 8C9.99997 6.895 9.10497 6 7.99997 6ZM7.99997 9C7.44797 9 6.99997 8.552 6.99997 8C6.99997 7.448 7.44797 7 7.99997 7C8.55197 7 8.99997 7.448 8.99997 8C8.99997 8.552 8.55197 9 7.99997 9ZM14.565 9.715L13.279 8.628C13.245 8.599 13.213 8.567 13.184 8.533C12.888 8.186 12.931 7.667 13.279 7.372L14.565 6.285C14.693 6.177 14.742 6.003 14.691 5.844C14.386 4.903 13.882 4.04 13.219 3.308C13.139 3.22 13.027 3.172 12.912 3.172C12.865 3.172 12.818 3.18 12.773 3.196L11.186 3.761C11.144 3.776 11.1 3.788 11.056 3.796C11.006 3.805 10.956 3.81 10.907 3.81C10.515 3.81 10.167 3.532 10.094 3.134L9.79097 1.482C9.76097 1.318 9.63397 1.188 9.46997 1.153C8.98997 1.051 8.49897 1 8.00097 1C7.50297 1 7.01097 1.052 6.53097 1.153C6.36697 1.188 6.23997 1.318 6.20997 1.482L5.90797 3.134C5.89997 3.178 5.88797 3.221 5.87297 3.263C5.75197 3.6 5.43397 3.81 5.09397 3.81C5.00197 3.81 4.90797 3.794 4.81597 3.762L3.22897 3.197C3.18397 3.181 3.13597 3.173 3.08997 3.173C2.97497 3.173 2.86297 3.221 2.78297 3.309C2.11897 4.041 1.61597 4.904 1.30997 5.845C1.25797 6.004 1.30797 6.178 1.43597 6.286L2.72197 7.373C2.75597 7.402 2.78797 7.434 2.81697 7.468C3.11297 7.815 3.06997 8.334 2.72197 8.629L1.43597 9.716C1.30797 9.824 1.25897 9.998 1.30997 10.157C1.61497 11.098 2.11897 11.961 2.78297 12.693C2.86297 12.781 2.97497 12.829 3.08997 12.829C3.13697 12.829 3.18397 12.821 3.22897 12.805L4.81597 12.24C4.85797 12.225 4.90197 12.213 4.94597 12.205C4.99597 12.196 5.04597 12.192 5.09497 12.192C5.48697 12.192 5.83497 12.47 5.90797 12.868L6.20997 14.52C6.23997 14.684 6.36697 14.814 6.53097 14.849C7.01097 14.951 7.50297 15.002 8.00097 15.002C8.49897 15.002 8.99097 14.95 9.46997 14.849C9.63397 14.814 9.76097 14.684 9.79097 14.52L10.094 12.868C10.102 12.824 10.114 12.781 10.129 12.739C10.25 12.402 10.568 12.192 10.908 12.192C11 12.192 11.094 12.208 11.186 12.24L12.772 12.805C12.818 12.821 12.865 12.829 12.911 12.829C13.026 12.829 13.138 12.781 13.218 12.693C13.882 11.961 14.385 11.098 14.69 10.157C14.742 9.998 14.692 9.824 14.564 9.716L14.565 9.715ZM12.728 11.726L11.521 11.296C11.323 11.226 11.117 11.19 10.908 11.19C10.139 11.19 9.44697 11.676 9.18797 12.399C9.15397 12.492 9.12897 12.588 9.11097 12.686L8.88097 13.937C8.59097 13.979 8.29597 14 8.00097 14C7.70597 14 7.41097 13.979 7.11997 13.936L6.89097 12.685C6.73197 11.818 5.97697 11.189 5.09497 11.189C4.98697 11.189 4.87697 11.199 4.76597 11.219C4.66897 11.237 4.57397 11.262 4.47997 11.295L3.27297 11.725C2.90497 11.264 2.61097 10.759 2.39397 10.214L3.36797 9.391C3.74097 9.076 3.96797 8.634 4.00797 8.148C4.04797 7.662 3.89497 7.19 3.57797 6.818C3.51397 6.743 3.44297 6.672 3.36797 6.608L2.39397 5.785C2.61097 5.24 2.90497 4.734 3.27297 4.274L4.47997 4.704C4.67797 4.774 4.88397 4.81 5.09397 4.81C5.86297 4.81 6.55497 4.324 6.81397 3.601C6.84797 3.507 6.87297 3.411 6.89097 3.314L7.11997 2.063C7.41097 2.021 7.70597 1.999 8.00097 1.999C8.29597 1.999 8.59097 2.02 8.88097 2.062L9.10997 3.313C9.26897 4.18 10.024 4.809 10.906 4.809C11.014 4.809 11.124 4.799 11.234 4.779C11.331 4.761 11.427 4.736 11.521 4.703L12.728 4.273C13.096 4.733 13.39 5.239 13.607 5.784L12.634 6.607C12.261 6.922 12.033 7.364 11.994 7.85C11.954 8.336 12.107 8.809 12.424 9.18C12.489 9.256 12.559 9.326 12.635 9.39L13.609 10.213C13.392 10.758 13.098 11.264 12.73 11.724L12.728 11.726Z"/></svg>`;
const CLOSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10.5859 12.0001L2.79297 4.20718L4.20718 2.79297L12.0001 10.5858L19.793 2.79297L21.2072 4.20718L13.4143 12.0001L21.2072 19.7929L19.793 21.2072L12.0001 13.4143L4.20718 21.2072L2.79297 19.7929L10.5859 12.0001Z"/></svg>`;

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

function fixPlatform(value: unknown): 1 | 2 | 3 | 0 {
  return value === 1 || value === 2 || value === 3 ? value : 0;
}

function dialogPayload(
  raw: string | null,
): { ok: true; text: string | null } | { ok: false; notice: string } {
  if (raw === null) {
    return { ok: true, text: null };
  }
  const text = raw.trim();
  if (!text) {
    return { ok: false, notice: DIALOG_EMPTY };
  }
  if (text.length > 1024) {
    return { ok: false, notice: DIALOG_LONG };
  }
  return { ok: true, text };
}

function uniqueIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    out.push(id);
  }
  return out;
}

function strictlyNewer(id: string, than: string): boolean {
  if (!id || !than || id === than) {
    return false;
  }
  return newerId(id, than) === id;
}

function newerId(left: string, right: string): string {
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

function threadTitle(tone: Chip['tone']): string {
  if (tone === 'idea') {
    return 'Предложение';
  }
  if (tone === 'talk') {
    return 'Сообщение';
  }
  return 'Ошибка';
}

function dataError(detail: string): string {
  return `Ошибка запроса данных: ${detail}`;
}

function noticeWithReason(summary: string, detail: string): string {
  const reason = detail.replace(/\s+/g, ' ').trim();
  if (!reason || summary.includes(reason)) {
    return summary;
  }
  const clipped = reason.length > 400 ? `${reason.slice(0, 399)}…` : reason;
  return `${summary}: ${clipped}`;
}

function stepReason(step: string, detail: string): string {
  const reason = detail.replace(/\s+/g, ' ').trim();
  if (!step) {
    return reason;
  }
  if (!reason) {
    return step;
  }
  return `${step} — ${reason}`;
}

function discordUnauthorized(detail: string): boolean {
  const text = detail.trim();
  return text === 'HTTP 401' || /^401\b/.test(text);
}

function formatCopyReport(report: CopyReport): string {
  if (report.readFailed) {
    return 'Не удалось прочитать канал.';
  }
  const eligible = report.copied + report.failed;
  return `Скопировано ${report.copied} из ${eligible}. Пропущено без текста: ${report.skipped}. Ошибок: ${report.failed}. Ответов в ветках: ${report.repliesCopied}, ошибок ответов: ${report.repliesFailed}. Веток не создано: ${report.threadsSkipped}.`;
}

function formatClearReport(report: ClearReport): string {
  if (report.readFailed) {
    return 'Не удалось прочитать канал.';
  }
  return `Удалено ${report.deleted} из ${report.found}. Ответов в ветках: ${report.repliesDeleted}. Ошибок: ${report.failed}.`;
}

function projectFieldError(title: string, channel: string, fix: string, token: string): string {
  if (!title) {
    return PROJECT_NAME_EMPTY;
  }
  if (!/^\d{5,}$/.test(channel) || !/^\d{5,}$/.test(fix)) {
    return PROJECT_CHANNEL;
  }
  if (channel === fix) {
    return PROJECT_CHANNELS;
  }
  if (!token || /[\r\n]/.test(token)) {
    return PROJECT_TOKEN_EMPTY;
  }
  return '';
}

function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isSafeInteger(value)) {
    return value;
  }
  if (typeof value === 'string' && /^-?\d+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isSafeInteger(parsed)) {
      return parsed;
    }
  }
  return null;
}
