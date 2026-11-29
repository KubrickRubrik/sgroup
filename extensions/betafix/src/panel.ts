import * as vscode from 'vscode';
import {
  applyFont,
  clonePrefs,
  defaultPrefs,
  isFontField,
  pickProject,
  prefsFor,
  readConfig,
  writeConfig,
  type BetaConfig,
  type FontField,
  type ProfilePrefs,
} from './config';
import {
  channelGuildId,
  listMessages,
  listThreadReplies,
  loadDiscordFace,
  messageThreadId,
  messageUrl,
  PAGE,
  postAsFace,
  postMessage,
  startThread,
  type Chip,
  type DiscordFace,
  type DiscordHook,
  type PostedMessage,
  type Reply,
} from './discord';
import { BetaSettings } from './settingsPanel';
import {
  insertBetaFix,
  listActiveAdmins,
  loadSession,
  type AdminListItem,
  type SessionResult,
} from './supabase';

const WRONG_KEY = 'Неверный public KEY supabase';
const PROFILE_ERROR = 'Не удалось обновить профиль';
const NO_PROJECTS = 'Нет доступных проектов';
const DISCORD_ERROR = 'Не удалось загрузить сообщения';
const SEND_ERROR = 'Не всё записалось';
const SEND_REFUSED = 'Не удалось отправить';
const DISCORD_PROFILE = 'Не удалось прочитать профиль Discord';
const WEBHOOK_DENIED = 'Боту Discord нужно право «Управлять вебхуками»';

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
  fonts: FontView;
  locks: string[];
  loadedThreadIds: string[];
  sortOldest: boolean;
  showErrors: boolean;
  showIdeas: boolean;
  showMessages: boolean;
}

type ViewMessage =
  | { type: 'auth'; error?: string; busy?: boolean }
  | { type: 'status'; text: string; spin?: boolean }
  | { type: 'chips'; chips: Chip[]; mode: 'replace' | 'prepend' | 'append' | 'arrive'; hasMore: boolean }
  | { type: 'thread'; id: string; replies: Reply[]; mode: 'replace' | 'prepend'; hasMore: boolean; force?: boolean }
  | { type: 'threadIdle'; id: string }
  | { type: 'sendResult'; accepted: boolean; notice?: string }
  | { type: 'banner'; text: string }
  | { type: 'idle' }
  | ShellMessage
  | { type: 'fonts'; fonts: FontView }
  | { type: 'locks'; locks: string[] }
  | { type: 'profileKey'; error: string };

interface ThreadState {
  replies: Reply[];
  hasMore: boolean;
}

type ReadySession = Extract<SessionResult, { ok: true }>;

export function attachBetaPanel(
  panel: vscode.WebviewPanel,
  folder: vscode.Uri,
  extensionUri: vscode.Uri,
): vscode.Disposable {
  const session = new BetaSession(panel, folder, extensionUri);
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
  private sortOldest = false;
  private showErrors = true;
  private showIdeas = true;
  private showMessages = true;
  private fetchOldest = '';
  private fetchNewest = '';
  private chips: Chip[] = [];
  private readonly threads = new Map<string, ThreadState>();
  private readonly opening = new Set<string>();
  private readonly loadingReplies = new Set<string>();
  private channelId = '';
  private fixChannelId = '';
  private guildId = '';
  private token = '';
  private key = '';
  private session?: ReadySession;
  private profiles: Record<string, ProfilePrefs> = {};
  private hooks: Record<string, DiscordHook> = {};
  private prefs: ProfilePrefs = defaultPrefs();
  private deliveryNotice = '';
  private admins: AdminListItem[] = [];
  private settings?: BetaSettings;
  private chain: Promise<void> = Promise.resolve();

  private readonly listener: vscode.Disposable;

  constructor(
    private readonly panel: vscode.WebviewPanel,
    private readonly folder: vscode.Uri,
    extensionUri: vscode.Uri,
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
    this.settings?.dispose();
    this.listener.dispose();
  }

  private async bootstrap(): Promise<void> {
    const stored = await readConfig(this.folder);
    if (this.disposed) {
      return;
    }
    if (!stored) {
      this.post({ type: 'auth' });
      return;
    }
    this.profiles = stored.profiles;
    this.hooks = stored.hooks;
    this.post({ type: 'status', text: '', spin: true });
    const session = await loadSession(stored.key);
    if (this.disposed) {
      return;
    }
    if (!session.ok) {
      if (session.reason === 'rejected') {
        this.post({ type: 'auth', error: WRONG_KEY });
        return;
      }
      this.post({ type: 'status', text: PROFILE_ERROR });
      return;
    }
    this.key = stored.key;
    this.session = session;
    this.prefs = prefsFor(this.profiles, session.admin.id_profile, stored.activeProjectId);
    await this.refreshAdmins();
    await this.reloadChannel();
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
      }
      return;
    }
    if (row.type === 'login' && typeof row.key === 'string') {
      await this.login(row.key.trim());
      return;
    }
    if (row.type === 'submitProfileKey') {
      await this.submitProfileKey(asInt(row.idProfile), typeof row.key === 'string' ? row.key.trim() : '');
      return;
    }
    if (row.type === 'selectProject') {
      await this.selectProject(asInt(row.id));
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
    if (row.type === 'openSettings') {
      this.openSettings();
      return;
    }
    if (row.type === 'confirmOpenLinkUrl' && typeof row.url === 'string') {
      await this.confirmOpenLink(row.url);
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
    if (row.type === 'toggleSort') {
      await this.toggleSort();
      return;
    }
    if (row.type === 'applyFilters') {
      await this.applyFilters(row.showErrors !== false, row.showIdeas !== false, row.showMessages !== false);
      return;
    }
    if (row.type === 'openThread' && typeof row.id === 'string') {
      await this.openThread(row.id);
      return;
    }
    if (row.type === 'loadOlderReplies' && typeof row.id === 'string') {
      await this.loadOlderReplies(row.id);
      return;
    }
    if (row.type === 'send') {
      await this.send(typeof row.text === 'string' ? row.text : '', stringList(row.targetIds), row.betaFix === true);
    }
  }

  private async login(key: string): Promise<void> {
    if (this.busy) {
      return;
    }
    if (!key) {
      this.post({ type: 'auth', error: WRONG_KEY });
      return;
    }
    this.busy = true;
    this.post({ type: 'auth', busy: true });
    try {
      const session = await loadSession(key);
      if (this.disposed) {
        return;
      }
      if (!session.ok) {
        this.post({
          type: 'auth',
          error: session.reason === 'rejected' ? WRONG_KEY : PROFILE_ERROR,
          busy: false,
        });
        return;
      }
      const stored = await readConfig(this.folder);
      if (this.disposed) {
        return;
      }
      if (stored) {
        this.profiles = stored.profiles;
        this.hooks = stored.hooks;
      }
      const legacy = stored?.key === key ? stored.activeProjectId : null;
      this.key = key;
      this.session = session;
      this.prefs = prefsFor(this.profiles, session.admin.id_profile, legacy);
      await this.refreshAdmins();
      await this.reloadChannel();
    } finally {
      this.busy = false;
    }
  }

  private async submitProfileKey(idProfile: number | null, key: string): Promise<void> {
    if (this.busy) {
      return;
    }
    if (idProfile === null || !key) {
      this.post({ type: 'profileKey', error: WRONG_KEY });
      return;
    }
    this.busy = true;
    try {
      const session = await loadSession(key);
      if (this.disposed) {
        return;
      }
      if (!session.ok) {
        this.post({ type: 'profileKey', error: session.reason === 'rejected' ? WRONG_KEY : PROFILE_ERROR });
        return;
      }
      if (session.admin.id_profile !== idProfile) {
        this.post({ type: 'profileKey', error: WRONG_KEY });
        return;
      }
      this.key = key;
      this.session = session;
      this.prefs = prefsFor(this.profiles, idProfile, null);
      await this.refreshAdmins();
      await this.reloadChannel();
    } finally {
      this.busy = false;
    }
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

  /** Same path as Syn3: Cursor Simple Browser, or a confirm then the system browser. */
  private async confirmOpenLink(url: string): Promise<void> {
    if (this.prefs.openLinksInCursor) {
      await this.openLinkUrl(url);
      return;
    }
    const answer = await vscode.window.showInformationMessage(
      'Открыть ссылку в браузере?',
      { modal: true },
      'Открыть',
    );
    if (answer === 'Открыть') {
      await this.openLinkUrl(url);
    }
  }

  private async openLinkUrl(url: string): Promise<void> {
    try {
      const uri = vscode.Uri.parse(url);
      if (uri.scheme !== 'http' && uri.scheme !== 'https') {
        return;
      }
      if (this.prefs.openLinksInCursor) {
        await vscode.commands.executeCommand('simpleBrowser.show', uri.toString(true));
        return;
      }
      await vscode.env.openExternal(uri);
    } catch {
      // ignore bad urls
    }
  }

  private openSettings(): void {
    if (!this.session) {
      return;
    }
    if (!this.settings) {
      this.settings = new BetaSettings(
        (field, value) => {
          this.chain = this.chain.then(() => this.setFont(field, value)).catch(() => undefined);
        },
        (value) => {
          this.chain = this.chain.then(() => this.setOpenLinksInCursor(value)).catch(() => undefined);
        },
      );
    }
    this.settings.open(this.prefs);
  }

  private async refreshAdmins(): Promise<void> {
    if (!this.session) {
      return;
    }
    const listed = await listActiveAdmins(this.key);
    const rows = listed.ok ? [...listed.admins] : [];
    const admin = this.session.admin;
    if (!rows.some((row) => row.id_profile === admin.id_profile)) {
      rows.unshift({ id: admin.id, id_profile: admin.id_profile, nickname: admin.nickname });
    }
    this.admins = rows;
  }

  private async reloadChannel(): Promise<void> {
    const session = this.session;
    if (!session) {
      return;
    }
    const project = pickProject(session.projects, this.prefs.activeProjectId);
    this.prefs = { ...clonePrefs(this.prefs), activeProjectId: project?.id ?? null };
    if (!(await this.persist())) {
      return;
    }
    if (this.disposed) {
      return;
    }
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
    await this.ensureFace();
    this.threads.clear();
    this.opening.clear();
    this.loadingReplies.clear();
    this.chips = [];
    this.hasMore = false;
    this.fetchOldest = '';
    this.fetchNewest = '';
    this.postShell();
    this.post({ type: 'status', text: '', spin: true });
    const page = await this.pullVisible(this.sortOldest ? { after: '0' } : undefined);
    if (this.disposed) {
      return;
    }
    if (!page.ok) {
      this.clearChannel();
      this.post({ type: 'status', text: DISCORD_ERROR });
      return;
    }
    this.threads.clear();
    this.opening.clear();
    this.loadingReplies.clear();
    this.chips = page.chips;
    this.hasMore = page.hasMore;
    this.post({ type: 'chips', chips: this.chips, mode: 'replace', hasMore: page.hasMore });
  }

  private async toggleSort(): Promise<void> {
    this.sortOldest = !this.sortOldest;
    this.postShell();
    await this.reloadChannel();
  }

  private async applyFilters(showErrors: boolean, showIdeas: boolean, showMessages: boolean): Promise<void> {
    const changed =
      this.showErrors !== showErrors || this.showIdeas !== showIdeas || this.showMessages !== showMessages;
    this.showErrors = showErrors;
    this.showIdeas = showIdeas;
    this.showMessages = showMessages;
    this.postShell();
    if (changed) {
      await this.reloadChannel();
    }
  }

  private keepChip(chip: Chip): boolean {
    if (chip.tone === 'talk') {
      return this.showMessages || isBetaFixText(chip.text);
    }
    if (chip.tone === 'idea') {
      return this.showIdeas;
    }
    if (chip.tone === 'error') {
      return this.showErrors;
    }
    return true;
  }

  private orderChips(chips: Chip[]): Chip[] {
    return this.sortOldest ? [...chips].reverse() : chips;
  }

  private async pullVisible(
    start?: { before?: string; after?: string },
    seen?: Set<string>,
  ): Promise<{ ok: true; chips: Chip[]; hasMore: boolean } | { ok: false }> {
    const known = seen ?? new Set<string>();
    const collected: Chip[] = [];
    let cursor = start;
    let hasMore = true;
    let oldest = this.fetchOldest;
    let newest = this.fetchNewest;
    for (let i = 0; i < 8; i++) {
      const page = await listMessages(this.token, this.channelId, cursor);
      if (!page.ok) {
        return { ok: false };
      }
      hasMore = page.page.hasMore;
      if (!oldest) {
        oldest = page.page.oldestId;
      } else if (!this.sortOldest && page.page.oldestId) {
        oldest = page.page.oldestId;
      }
      if (!newest) {
        newest = page.page.newestId;
      } else if (this.sortOldest && page.page.newestId) {
        newest = page.page.newestId;
      }
      const visible = this.orderChips(page.page.chips)
        .map((chip) => this.paintChip(chip))
        .filter((chip) => {
          if (known.has(chip.id) || !this.keepChip(chip)) {
            return false;
          }
          known.add(chip.id);
          return true;
        });
      collected.unshift(...visible);
      if (!hasMore || collected.length >= PAGE) {
        break;
      }
      const edge = this.sortOldest ? page.page.newestId : page.page.oldestId;
      if (!edge) {
        break;
      }
      cursor = this.sortOldest ? { after: edge } : { before: edge };
    }
    this.fetchOldest = oldest;
    this.fetchNewest = newest;
    return { ok: true, chips: collected, hasMore };
  }

  private async persist(): Promise<boolean> {
    const session = this.session;
    if (!session) {
      return false;
    }
    this.profiles[String(session.admin.id_profile)] = clonePrefs(this.prefs);
    const config: BetaConfig = {
      key: this.key,
      admin: session.admin,
      links: session.links,
      projects: session.projects,
      activeProjectId: this.prefs.activeProjectId,
      profiles: this.profiles,
      hooks: this.hooks,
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
    if (this.loadingOlder) {
      return;
    }
    const edge = this.sortOldest ? this.fetchNewest : this.fetchOldest;
    if (!this.hasMore || !this.token || !this.channelId || !edge) {
      this.post({ type: 'idle' });
      return;
    }
    this.loadingOlder = true;
    try {
      const page = await this.pullVisible(
        this.sortOldest ? { after: edge } : { before: edge },
        new Set(this.chips.map((chip) => chip.id)),
      );
      if (this.disposed) {
        return;
      }
      if (!page.ok) {
        this.post({ type: 'banner', text: DISCORD_ERROR });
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

  private async openThread(id: string): Promise<void> {
    if (this.prefs.locks.includes(id)) {
      this.post({ type: 'threadIdle', id });
      return;
    }
    const chip = this.chips.find((item) => item.id === id);
    if (!chip?.threadId || chip.replyCount <= 0 || !this.token) {
      this.post({ type: 'threadIdle', id });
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
      });
      return;
    }
    if (this.opening.has(id)) {
      return;
    }
    this.opening.add(id);
    try {
      const page = await listThreadReplies(this.token, chip.threadId);
      if (this.disposed || !this.chips.some((item) => item.id === id)) {
        return;
      }
      if (!page.ok) {
        this.post({ type: 'banner', text: DISCORD_ERROR });
        this.post({ type: 'threadIdle', id });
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
      });
    } finally {
      this.opening.delete(id);
    }
  }

  private async loadOlderReplies(id: string): Promise<void> {
    if (this.loadingReplies.has(id)) {
      return;
    }
    const chip = this.chips.find((item) => item.id === id);
    const state = this.threads.get(id);
    const oldest = state?.replies[0]?.id;
    if (!chip?.threadId || !state?.hasMore || !oldest || !this.token) {
      this.post({ type: 'threadIdle', id });
      return;
    }
    this.loadingReplies.add(id);
    try {
      const page = await listThreadReplies(this.token, chip.threadId, oldest);
      if (this.disposed || !this.chips.some((item) => item.id === id)) {
        return;
      }
      const current = this.threads.get(id);
      if (!current) {
        this.post({ type: 'threadIdle', id });
        return;
      }
      if (!page.ok) {
        this.post({ type: 'banner', text: DISCORD_ERROR });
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

  private async send(raw: string, targetIds: string[], betaFix: boolean): Promise<void> {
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
    const ids = requested.filter((id) => this.chips.some((chip) => chip.id === id));
    if (requested.length > 0 && ids.length === 0) {
      this.post({ type: 'sendResult', accepted: true, notice: SEND_ERROR });
      return;
    }
    this.deliveryNotice = '';
    const discordId = this.session.admin.id_discord_profile;
    const face = discordId ? await this.ensureFace() : undefined;
    if (discordId && !face) {
      this.post({ type: 'sendResult', accepted: false, notice: DISCORD_PROFILE });
      return;
    }
    const nick = face?.name || this.session.admin.nickname.trim() || '—';
    const discordBody = face ? text : `${nick}\n${text}`;
    let failed = false;
    if (ids.length === 0) {
      failed = !(await this.postToChannel(discordBody));
      if (this.disposed) {
        return;
      }
      if (failed) {
        this.post({ type: 'sendResult', accepted: false, notice: this.deliveryNotice || SEND_REFUSED });
        return;
      }
    } else if (!betaFix) {
      failed = !(await this.postPlainThreads(ids, discordBody));
    } else {
      failed = !(await this.postBetaFix(text, ids, nick, discordBody));
    }
    if (this.disposed) {
      return;
    }
    this.post({
      type: 'sendResult',
      accepted: true,
      notice: failed ? this.deliveryNotice || SEND_ERROR : undefined,
    });
  }

  private async postToChannel(content: string): Promise<boolean> {
    const posted = await this.deliver(this.channelId, content);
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

  private async postBetaFix(text: string, ids: string[], nick: string, discordBody: string): Promise<boolean> {
    const session = this.session;
    const project = session ? pickProject(session.projects, this.prefs.activeProjectId) : undefined;
    let ok = true;
    if (!session || !project) {
      ok = false;
    } else {
      const inserted = await insertBetaFix(this.key, {
        text,
        id_profile: session.admin.id_profile,
        id_project: project.id_project,
        reply_to_id_message: ids,
      });
      if (!inserted.ok) {
        ok = false;
      }
    }
    const fixChannel = project?.id_channel_fix || this.fixChannelId;
    let link = '';
    if (!fixChannel) {
      ok = false;
    } else {
      const posted = await this.deliver(fixChannel, discordBody);
      if (!posted) {
        ok = false;
      } else {
        this.rememberGuild(posted.guildId);
        const guild = posted.guildId || this.guildId || (await this.lookupGuild(fixChannel));
        link = messageUrl(guild, posted.channelId, posted.id);
        if (!link) {
          ok = false;
        }
      }
    }
    if (!link) {
      return ok;
    }
    const body = `beta_fix\nсообщен [релизный фикс](${link})\nОтветил: ${nick}`;
    const posted: string[] = [];
    for (const id of ids) {
      if (await this.postIntoThread(id, body)) {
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

  private async postIntoThread(id: string, content: string): Promise<boolean> {
    const chip = this.chips.find((item) => item.id === id);
    if (!chip || !this.token || !this.channelId) {
      return false;
    }
    let threadId = chip.threadId;
    if (!threadId) {
      const started = await startThread(this.token, this.channelId, chip.id, threadTitle(chip.tone));
      threadId = started.ok ? started.threadId : await messageThreadId(this.token, this.channelId, chip.id);
      if (!threadId) {
        return false;
      }
      chip.threadId = threadId;
    }
    const posted = await this.deliver(this.channelId, content, threadId);
    if (!posted) {
      return false;
    }
    if (chip.replyCount < 1) {
      chip.replyCount = 1;
    }
    return true;
  }

  private async refreshThread(id: string): Promise<boolean> {
    const chip = this.chips.find((item) => item.id === id);
    if (!chip?.threadId || !this.token) {
      return false;
    }
    this.threads.delete(id);
    const page = await listThreadReplies(this.token, chip.threadId);
    if (this.disposed || !this.chips.some((item) => item.id === id)) {
      return false;
    }
    if (!page.ok) {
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
      return cached;
    }
    if (!this.token) {
      return undefined;
    }
    const face = await loadDiscordFace(this.token, id);
    if (!face) {
      return cached && cached.id === id ? cached : undefined;
    }
    this.prefs = { ...clonePrefs(this.prefs), discord: face };
    await this.persist();
    return face;
  }

  private async deliver(channelId: string, content: string, threadId = ''): Promise<PostedMessage | undefined> {
    const discordId = this.session?.admin.id_discord_profile ?? '';
    if (!discordId) {
      const posted = await postMessage(this.token, threadId || channelId, content);
      return posted.ok ? posted.message : undefined;
    }
    const face = await this.ensureFace();
    if (!face) {
      this.deliveryNotice = DISCORD_PROFILE;
      return undefined;
    }
    const posted = await postAsFace(this.token, channelId, content, face, this.hooks[channelId], threadId);
    if (!posted.ok) {
      if (posted.denied) {
        this.deliveryNotice = WEBHOOK_DENIED;
      }
      return undefined;
    }
    const prev = this.hooks[channelId];
    if (!prev || prev.id !== posted.hook.id || prev.token !== posted.hook.token) {
      this.hooks[channelId] = posted.hook;
      await this.persist();
    }
    return posted.message;
  }

  private paintChip(chip: Chip): Chip {
    if (chip.tone !== 'talk' || chip.avatar) {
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

  private placeChip(chip: Chip): void {
    const painted = this.paintChip(chip);
    chip = painted;
    const index = this.chips.findIndex((item) => item.id === chip.id);
    if (index >= 0) {
      this.chips[index] = chip;
    } else if (this.sortOldest) {
      this.chips.unshift(chip);
    } else {
      this.chips.push(chip);
    }
    if (newerId(chip.id, this.fetchNewest) === chip.id) {
      this.fetchNewest = chip.id;
    }
  }

  private clearChannel(): void {
    this.channelId = '';
    this.fixChannelId = '';
    this.guildId = '';
    this.token = '';
    this.chips = [];
    this.threads.clear();
    this.opening.clear();
    this.loadingReplies.clear();
    this.hasMore = false;
    this.fetchOldest = '';
    this.fetchNewest = '';
    this.noteShell();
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
      fonts: fontsOf(this.prefs),
      locks: [...this.prefs.locks],
      loadedThreadIds: [...this.threads.keys()],
      sortOldest: this.sortOldest,
      showErrors: this.showErrors,
      showIdeas: this.showIdeas,
      showMessages: this.showMessages,
    };
  }

  private post(message: ViewMessage): void {
    if (message.type === 'shell') {
      this.shell = message;
    } else if (message.type === 'fonts' && this.shell) {
      this.shell = { ...this.shell, fonts: message.fonts };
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
  return text.split('\n').some((line) => line.trim() === 'beta_fix');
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
    `img-src ${webview.cspSource} https://cdn.discordapp.com`,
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
    <h1>Авторизация</h1>
    <label for="key">public KEY</label>
    <input id="key" type="text" spellcheck="false" autocomplete="off" />
    <button type="button" id="login"><span>Войти</span><span id="login-spin" class="spinner" hidden></span></button>
    <p id="auth-error" class="error" hidden></p>
  </section>
  <div id="chrome" hidden>
    <div class="history-bar">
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
      <div class="bf-drop" id="project-drop">
        <button id="toolbar-project" class="history-btn" type="button" aria-label="Проект" aria-haspopup="menu" aria-expanded="false">${icon(APPS)}</button>
        <div id="project-menu" class="bf-menu" hidden>
          <div class="bf-menu-body">
            <div id="project-list" class="bf-menu-scroll"></div>
            <div id="project-bar" class="bf-overlay" hidden><div id="project-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <div class="bf-menu-create">
            <button class="history-btn" type="button" disabled title="Создать проект" aria-label="Создать проект">${icon(ADD)}</button>
          </div>
        </div>
      </div>
      <span class="toolbar-spacer" aria-hidden="true"></span>
      <div class="toolbar-extra">
        <button id="toolbar-collapse" class="history-btn" type="button" title="Свернуть все группы" aria-label="Свернуть все группы">${icon(CONTRACT, 'collapse')}${icon(EXPAND, 'expand')}</button>
        <button id="toolbar-explorer" class="history-btn" type="button" title="Проводник" aria-label="Проводник">${icon(EXPLORER)}</button>
        <button id="toolbar-settings" class="history-btn" type="button" title="Настройки" aria-label="Настройки">${icon(GEAR)}</button>
      </div>
    </div>
    <div class="bf-pages">
      <button id="page-bags" class="bf-page-btn" type="button" aria-pressed="true">Bags</button>
      <button id="page-fixes" class="bf-page-btn" type="button" aria-pressed="false">Fixes</button>
    </div>
    <div class="bf-filters">
      <button id="sort-order" class="history-btn" type="button" aria-pressed="false" title="Сначала старые" aria-label="Сначала старые"><span class="scale-ico scale-ico-sort"></span></button>
      <button id="filter-errors" class="history-btn review-filter" type="button" aria-pressed="true">Ошибки</button>
      <button id="filter-ideas" class="history-btn review-filter" type="button" aria-pressed="true">Предложения</button>
      <button id="filter-messages" class="history-btn review-filter" type="button" aria-pressed="true">Сообщения</button>
      <button id="filter-apply" class="history-btn" type="button" hidden title="Применить фильтры" aria-label="Применить фильтры"><span class="scale-ico scale-ico-apply"></span></button>
      <span class="bf-filters-spacer" aria-hidden="true"></span>
      <button id="font-grow" class="history-btn" type="button" title="Увеличить текст пользователя" aria-label="Увеличить текст пользователя"><span class="scale-ico scale-ico-grow"></span></button>
      <button id="font-shrink" class="history-btn" type="button" title="Уменьшить текст пользователя" aria-label="Уменьшить текст пользователя"><span class="scale-ico scale-ico-shrink"></span></button>
    </div>
    <div id="bf-notices" class="bf-notices"></div>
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
          <label class="bf-talk-switch">
            <span class="bf-talk-switch-name">BetaFix</span>
            <input id="bf-talk-fix" type="checkbox" />
            <span class="bf-talk-switch-ui" aria-hidden="true"></span>
          </label>
        </div>
        <div class="bf-talk-row">
          <div class="bf-talk-field">
            <textarea id="bf-talk-input" rows="1"></textarea>
            <div id="bf-talk-bar" class="bf-overlay" hidden><div id="bf-talk-thumb" class="bf-overlay-thumb"></div></div>
          </div>
          <button id="bf-talk-send" type="button" disabled aria-label="Отправить"></button>
        </div>
      </form>
    </section>
    <section id="fixes" class="bf-page" hidden></section>
  </div>
  <script src="${script}"></script>
</body>
</html>`;
}

function icon(markup: string, mode?: string): string {
  const attr = mode ? ` data-mode="${mode}"` : '';
  return `<span class="tool-icon"${attr}>${markup}</span>`;
}

const PERSON = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5" r="2.25" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M3 13.5c0-2.485 2.239-4.5 5-4.5s5 2.015 5 4.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
const APPS = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.25" y="2.25" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="8.95" y="2.25" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="2.25" y="8.95" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="8.95" y="8.95" width="4.8" height="4.8" rx="0.85" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`;
const ADD = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.5C8 1.22386 7.77614 1 7.5 1C7.22386 1 7 1.22386 7 1.5V7H1.5C1.22386 7 1 7.22386 1 7.5C1 7.77614 1.22386 8 1.5 8H7V13.5C7 13.7761 7.22386 14 7.5 14C7.77614 14 8 13.7761 8 13.5V8H13.5C13.7761 8 14 7.77614 14 7.5C14 7.22386 13.7761 7 13.5 7H8V1.5Z"/></svg>`;
const CONTRACT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 5L12 11L6 5H18ZM18 19L12 13L6 19H18Z"/></svg>`;
const EXPAND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 9L12 3L6 9H18ZM18 15L12 21L6 15H18Z"/></svg>`;
const EXPLORER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5V19H19V5H12ZM4 3H20C20.5523 3 21 3.44772 21 4V20C21 20.5523 20.5523 21 20 21H4C3.44772 21 3 20.5523 3 20V4C3 3.44772 3.44772 3 4 3Z"/></svg>`;
const GEAR = `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M7.99997 6C6.89497 6 5.99997 6.895 5.99997 8C5.99997 9.105 6.89497 10 7.99997 10C9.10497 10 9.99997 9.105 9.99997 8C9.99997 6.895 9.10497 6 7.99997 6ZM7.99997 9C7.44797 9 6.99997 8.552 6.99997 8C6.99997 7.448 7.44797 7 7.99997 7C8.55197 7 8.99997 7.448 8.99997 8C8.99997 8.552 8.55197 9 7.99997 9ZM14.565 9.715L13.279 8.628C13.245 8.599 13.213 8.567 13.184 8.533C12.888 8.186 12.931 7.667 13.279 7.372L14.565 6.285C14.693 6.177 14.742 6.003 14.691 5.844C14.386 4.903 13.882 4.04 13.219 3.308C13.139 3.22 13.027 3.172 12.912 3.172C12.865 3.172 12.818 3.18 12.773 3.196L11.186 3.761C11.144 3.776 11.1 3.788 11.056 3.796C11.006 3.805 10.956 3.81 10.907 3.81C10.515 3.81 10.167 3.532 10.094 3.134L9.79097 1.482C9.76097 1.318 9.63397 1.188 9.46997 1.153C8.98997 1.051 8.49897 1 8.00097 1C7.50297 1 7.01097 1.052 6.53097 1.153C6.36697 1.188 6.23997 1.318 6.20997 1.482L5.90797 3.134C5.89997 3.178 5.88797 3.221 5.87297 3.263C5.75197 3.6 5.43397 3.81 5.09397 3.81C5.00197 3.81 4.90797 3.794 4.81597 3.762L3.22897 3.197C3.18397 3.181 3.13597 3.173 3.08997 3.173C2.97497 3.173 2.86297 3.221 2.78297 3.309C2.11897 4.041 1.61597 4.904 1.30997 5.845C1.25797 6.004 1.30797 6.178 1.43597 6.286L2.72197 7.373C2.75597 7.402 2.78797 7.434 2.81697 7.468C3.11297 7.815 3.06997 8.334 2.72197 8.629L1.43597 9.716C1.30797 9.824 1.25897 9.998 1.30997 10.157C1.61497 11.098 2.11897 11.961 2.78297 12.693C2.86297 12.781 2.97497 12.829 3.08997 12.829C3.13697 12.829 3.18397 12.821 3.22897 12.805L4.81597 12.24C4.85797 12.225 4.90197 12.213 4.94597 12.205C4.99597 12.196 5.04597 12.192 5.09497 12.192C5.48697 12.192 5.83497 12.47 5.90797 12.868L6.20997 14.52C6.23997 14.684 6.36697 14.814 6.53097 14.849C7.01097 14.951 7.50297 15.002 8.00097 15.002C8.49897 15.002 8.99097 14.95 9.46997 14.849C9.63397 14.814 9.76097 14.684 9.79097 14.52L10.094 12.868C10.102 12.824 10.114 12.781 10.129 12.739C10.25 12.402 10.568 12.192 10.908 12.192C11 12.192 11.094 12.208 11.186 12.24L12.772 12.805C12.818 12.821 12.865 12.829 12.911 12.829C13.026 12.829 13.138 12.781 13.218 12.693C13.882 11.961 14.385 11.098 14.69 10.157C14.742 9.998 14.692 9.824 14.564 9.716L14.565 9.715ZM12.728 11.726L11.521 11.296C11.323 11.226 11.117 11.19 10.908 11.19C10.139 11.19 9.44697 11.676 9.18797 12.399C9.15397 12.492 9.12897 12.588 9.11097 12.686L8.88097 13.937C8.59097 13.979 8.29597 14 8.00097 14C7.70597 14 7.41097 13.979 7.11997 13.936L6.89097 12.685C6.73197 11.818 5.97697 11.189 5.09497 11.189C4.98697 11.189 4.87697 11.199 4.76597 11.219C4.66897 11.237 4.57397 11.262 4.47997 11.295L3.27297 11.725C2.90497 11.264 2.61097 10.759 2.39397 10.214L3.36797 9.391C3.74097 9.076 3.96797 8.634 4.00797 8.148C4.04797 7.662 3.89497 7.19 3.57797 6.818C3.51397 6.743 3.44297 6.672 3.36797 6.608L2.39397 5.785C2.61097 5.24 2.90497 4.734 3.27297 4.274L4.47997 4.704C4.67797 4.774 4.88397 4.81 5.09397 4.81C5.86297 4.81 6.55497 4.324 6.81397 3.601C6.84797 3.507 6.87297 3.411 6.89097 3.314L7.11997 2.063C7.41097 2.021 7.70597 1.999 8.00097 1.999C8.29597 1.999 8.59097 2.02 8.88097 2.062L9.10997 3.313C9.26897 4.18 10.024 4.809 10.906 4.809C11.014 4.809 11.124 4.799 11.234 4.779C11.331 4.761 11.427 4.736 11.521 4.703L12.728 4.273C13.096 4.733 13.39 5.239 13.607 5.784L12.634 6.607C12.261 6.922 12.033 7.364 11.994 7.85C11.954 8.336 12.107 8.809 12.424 9.18C12.489 9.256 12.559 9.326 12.635 9.39L13.609 10.213C13.392 10.758 13.098 11.264 12.73 11.724L12.728 11.726Z"/></svg>`;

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
