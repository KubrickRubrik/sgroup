import * as crypto from 'crypto';
import * as vscode from 'vscode';
import { adminSeal } from './seal';

export interface SealActions {
  copyMessages(from: string, to: string, limit: number): Promise<string>;
  clearMessages(channel: string, limit: number): Promise<string>;
  clearTables(key: string, code: string, scope: 'users' | 'fixes' | 'projects'): Promise<{ text: string; ok: boolean }>;
}

/** Calculator for the beta_feedback_admin.key cell. Nothing typed here is stored. */
export class BetaSeal implements vscode.Disposable {
  private panel?: vscode.WebviewPanel;
  private ready = false;
  private pendingKey = '';
  private projectReady = false;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly actions: SealActions,
  ) {}

  open(publishableKey: string): void {
    this.pendingKey = publishableKey;
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
      this.pushKey();
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      'betafix.seal',
      'Хеш Supabase',
      vscode.ViewColumn.Active,
      { enableScripts: true, retainContextWhenHidden: true },
    );
    panel.iconPath = vscode.Uri.joinPath(this.extensionUri, 'media', 'icons', 'settings-6-fill.svg');
    this.panel = panel;
    panel.webview.onDidReceiveMessage((message: unknown) => {
      void this.onMessage(message);
    });
    panel.onDidDispose(() => {
      this.panel = undefined;
      this.ready = false;
    });
    panel.webview.html = html();
  }

  dispose(): void {
    this.panel?.dispose();
    this.panel = undefined;
    this.ready = false;
  }

  setProjectReady(ready: boolean): void {
    this.projectReady = ready;
    this.pushProject();
  }

  private pushKey(): void {
    if (!this.panel || !this.ready) {
      return;
    }
    void this.panel.webview.postMessage({ type: 'prefill', key: this.pendingKey });
  }

  private pushProject(): void {
    if (!this.panel || !this.ready) {
      return;
    }
    void this.panel.webview.postMessage({ type: 'project', ready: this.projectReady });
  }

  private async onMessage(message: unknown): Promise<void> {
    const row = asRecord(message);
    if (!row || typeof row.type !== 'string' || !this.panel) {
      return;
    }
    if (row.type === 'ready') {
      this.ready = true;
      this.pushKey();
      this.pushProject();
      return;
    }
    if (row.type === 'copyMessages') {
      const from = typeof row.from === 'string' ? row.from : '';
      const to = typeof row.to === 'string' ? row.to : '';
      const text = await this.actions.copyMessages(from, to, asCount(row.limit)).catch(() => 'Не удалось скопировать.');
      void this.panel.webview.postMessage({ type: 'copyResult', text });
      return;
    }
    if (row.type === 'clearMessages') {
      const channel = typeof row.channel === 'string' ? row.channel : '';
      const text = await this.actions.clearMessages(channel, asCount(row.limit)).catch(() => 'Не удалось очистить.');
      void this.panel.webview.postMessage({ type: 'clearResult', text });
      return;
    }
    if (row.type === 'clearTables') {
      const key = typeof row.key === 'string' ? row.key : '';
      const code = typeof row.code === 'string' ? row.code : '';
      const scope = row.scope === 'users' || row.scope === 'fixes' || row.scope === 'projects' ? row.scope : undefined;
      if (!scope) {
        void this.panel.webview.postMessage({
          type: 'clearTablesResult',
          text: 'Выберите, что очистить.',
          ok: false,
        });
        return;
      }
      const result = await this.actions.clearTables(key, code, scope).catch(() => ({
        text: 'Не удалось очистить.',
        ok: false,
      }));
      if (!this.panel) {
        return;
      }
      void this.panel.webview.postMessage({
        type: 'clearTablesResult',
        text: result.text,
        ok: result.ok,
      });
      return;
    }
    if (row.type === 'seal' && typeof row.key === 'string' && typeof row.password === 'string') {
      void this.panel.webview.postMessage({
        type: 'seal',
        seq: typeof row.seq === 'number' ? row.seq : 0,
        hash: adminSeal(row.key, row.password),
      });
      return;
    }
    if (row.type === 'copy' && typeof row.key === 'string' && typeof row.password === 'string') {
      const hash = adminSeal(row.key, row.password);
      if (!hash) {
        return;
      }
      try {
        await vscode.env.clipboard.writeText(hash);
        void this.panel.webview.postMessage({ type: 'copied', hash, ok: true });
      } catch {
        void this.panel.webview.postMessage({ type: 'copied', hash, ok: false });
      }
    }
  }
}

function html(): string {
  const nonce = crypto.randomBytes(16).toString('base64');
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Хеш Supabase</title>
  <style nonce="${nonce}">
    * { box-sizing: border-box; }
    html, body { height: 100%; }
    body {
      margin: 0;
      color: var(--vscode-foreground);
      background: var(--vscode-editor-background);
      font-family: var(--vscode-font-family);
      font-size: 13px;
    }
    html.bf-thin, body.bf-thin { overflow: auto; scrollbar-width: none; }
    html.bf-thin::-webkit-scrollbar, body.bf-thin::-webkit-scrollbar { display: none; }
    [hidden] { display: none !important; }
    .bf-overlay {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 4px;
      pointer-events: none;
      z-index: 2;
    }
    .bf-overlay-thumb {
      width: 4px;
      border-radius: 2px;
      background: var(--vscode-scrollbarSlider-background);
    }
    main { margin: 0 auto; max-width: 560px; padding: 20px 24px 40px; }
    h2 { font-size: 1em; font-weight: 600; margin: 0 0 14px; }
    #discord { margin-top: 28px; }
    #discord h2 { margin-top: 28px; }
    #discord h2:first-child { margin-top: 0; }
    #wipe { margin-top: 28px; }
    #wipe h2 { margin-top: 0; }
    .wipe-scope {
      display: flex;
      gap: 8px;
    }
    .wipe-scope button {
      flex: 1 1 0;
      margin: 0;
      padding: 6px 12px;
      border: none;
      border-radius: 2px;
      background: var(--vscode-button-secondaryBackground);
      color: var(--vscode-button-secondaryForeground);
      font: inherit;
      cursor: pointer;
    }
    .wipe-scope button:hover:not(:disabled):not([aria-pressed='true']) {
      background: var(--vscode-button-secondaryHoverBackground);
    }
    .wipe-scope button[aria-pressed='true'] {
      border-color: transparent;
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }
    .wipe-scope button[aria-pressed='true']:hover:not(:disabled) {
      background: var(--vscode-button-hoverBackground);
    }
    .wipe-scope button:disabled { opacity: 0.6; cursor: default; }
    .discord-run {
      margin-top: 14px;
      padding: 6px 12px;
      border: none;
      border-radius: 2px;
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      font: inherit;
      cursor: pointer;
    }
    .discord-run:hover:not(:disabled) {
      background: var(--vscode-button-hoverBackground);
    }
    .discord-run:disabled { opacity: 0.6; cursor: default; }
    .discord-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 14px;
    }
    .discord-actions label {
      display: inline;
      margin: 0;
    }
    .discord-actions input {
      width: 5.5rem;
      flex: 0 0 5.5rem;
      text-align: center;
    }
    .discord-actions .discord-run { margin-top: 0; }
    .discord-result {
      margin: 10px 0 0;
      min-height: 1.2em;
      color: var(--vscode-descriptionForeground);
    }
    label {
      display: block;
      margin: 12px 0 6px;
      color: var(--vscode-descriptionForeground);
    }
    input {
      width: 100%;
      padding: 6px 8px;
      color: var(--vscode-input-foreground);
      background: var(--vscode-input-background);
      border: 1px solid var(--vscode-input-border, transparent);
      border-radius: 2px;
      font: inherit;
    }
    .auth-password {
      position: relative;
    }
    .auth-password input {
      padding-right: 28px;
    }
    .password-toggle {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      padding: 0;
      border: none;
      border-radius: 2px;
      background: transparent;
      color: var(--vscode-descriptionForeground);
      cursor: pointer;
    }
    .password-toggle:hover:not(:disabled) {
      color: var(--vscode-foreground);
    }
    .password-toggle:disabled { opacity: 0.6; cursor: default; }
    .password-toggle .tool-icon {
      align-items: center;
      display: inline-flex;
      height: 16px;
      justify-content: center;
      width: 16px;
    }
    .password-toggle .tool-icon svg {
      display: block;
      height: 16px;
      width: 16px;
    }
    .password-toggle .tool-icon[data-mode='hide'] {
      display: none;
    }
    .password-toggle.is-shown .tool-icon[data-mode='show'] {
      display: none;
    }
    .password-toggle.is-shown .tool-icon[data-mode='hide'] {
      display: inline-flex;
    }
    #seal {
      display: block;
      width: 100%;
      margin-top: 14px;
      padding: 0;
      border: none;
      background: none;
      color: var(--vscode-textLink-foreground);
      font-family: var(--vscode-editor-font-family, monospace);
      font-size: 12px;
      line-height: 1.45;
      text-align: left;
      word-break: break-all;
      cursor: pointer;
    }
    #seal:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <main>
    <h2>Ключ и пароль</h2>
    <label for="key">Публичный ключ</label>
    <input id="key" type="text" spellcheck="false" autocomplete="off" />
    <label for="password">Пароль</label>
    <div class="auth-password">
      <input id="password" type="password" spellcheck="false" autocomplete="off" />
      <button id="password-toggle" class="password-toggle" type="button" title="Показать пароль" aria-label="Показать пароль" aria-pressed="false">${sealIcon(EYE, 'show')}${sealIcon(EYE_OFF, 'hide')}</button>
    </div>
    <button id="seal" type="button" hidden title="Скопировать"></button>
    <div id="discord" hidden>
      <h2>Копирование сообщений</h2>
      <label for="copy-from">Откуда</label>
      <input id="copy-from" type="text" spellcheck="false" autocomplete="off" inputmode="numeric" />
      <label for="copy-to">Куда</label>
      <input id="copy-to" type="text" spellcheck="false" autocomplete="off" inputmode="numeric" />
      <div class="discord-actions">
        <label for="copy-count">Сообщений</label>
        <input id="copy-count" type="number" min="1" max="100" step="1" value="10" inputmode="numeric" title="Сколько сообщений копировать, от 1 до 100" />
        <button id="copy-run" class="discord-run" type="button">Копировать</button>
      </div>
      <p id="copy-result" class="discord-result"></p>
      <h2>Очистка сообщений</h2>
      <label for="clear-channel">Канал</label>
      <input id="clear-channel" type="text" spellcheck="false" autocomplete="off" inputmode="numeric" />
      <div class="discord-actions">
        <label for="clear-count">Сообщений</label>
        <input id="clear-count" type="number" min="1" max="100" step="1" value="10" inputmode="numeric" title="Сколько сообщений очистить, от 1 до 100" />
        <button id="clear-run" class="discord-run" type="button">Очистить</button>
      </div>
      <p id="clear-result" class="discord-result"></p>
    </div>
    <div id="wipe">
      <h2>Очистка таблиц</h2>
      <div class="wipe-scope" role="group" aria-label="Что очистить">
        <button id="wipe-projects" type="button" aria-pressed="false">Проекты</button>
        <button id="wipe-users" type="button" aria-pressed="false">Пользователи</button>
        <button id="wipe-fixes" type="button" aria-pressed="false">Релизные фиксы</button>
      </div>
      <label for="wipe-key">Публичный ключ</label>
      <input id="wipe-key" type="text" spellcheck="false" autocomplete="off" />
      <label for="wipe-code">Проверочный код</label>
      <input id="wipe-code" type="text" spellcheck="false" autocomplete="off" />
      <button id="wipe-run" class="discord-run" type="button" disabled>Очистить</button>
      <p id="wipe-result" class="discord-result"></p>
    </div>
  </main>
  <div id="bar" class="bf-overlay" hidden><div id="thumb" class="bf-overlay-thumb"></div></div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const keyInput = document.getElementById('key');
    const passwordInput = document.getElementById('password');
    const passwordToggle = document.getElementById('password-toggle');
    const sealButton = document.getElementById('seal');
    const discordBlock = document.getElementById('discord');
    const copyFrom = document.getElementById('copy-from');
    const copyTo = document.getElementById('copy-to');
    const copyCount = document.getElementById('copy-count');
    const copyRun = document.getElementById('copy-run');
    const copyResult = document.getElementById('copy-result');
    const clearChannel = document.getElementById('clear-channel');
    const clearCount = document.getElementById('clear-count');
    const clearRun = document.getElementById('clear-run');
    const clearResult = document.getElementById('clear-result');
    const wipeKey = document.getElementById('wipe-key');
    const wipeCode = document.getElementById('wipe-code');
    const wipeProjects = document.getElementById('wipe-projects');
    const wipeUsers = document.getElementById('wipe-users');
    const wipeFixes = document.getElementById('wipe-fixes');
    const wipeRun = document.getElementById('wipe-run');
    const wipeResult = document.getElementById('wipe-result');
    let wipeBusy = false;
    const scroll = document.scrollingElement || document.documentElement;
    const bar = document.getElementById('bar');
    const thumb = document.getElementById('thumb');
    scroll.classList.add('bf-thin');
    let seq = 0;
    let shown = '';
    let copiedTimer = 0;

    function showHash(hash) {
      shown = hash;
      window.clearTimeout(copiedTimer);
      if (!hash) {
        sealButton.hidden = true;
        sealButton.textContent = '';
        return;
      }
      sealButton.hidden = false;
      sealButton.textContent = hash;
    }

    function publish() {
      const mine = ++seq;
      const key = keyInput.value.trim();
      const password = passwordInput.value.trim();
      if (!key || !password) {
        showHash('');
        return;
      }
      vscode.postMessage({ type: 'seal', seq: mine, key: keyInput.value, password: passwordInput.value });
    }

    function updateBar() {
      const overflow = scroll.scrollHeight - scroll.clientHeight;
      if (overflow <= 1) {
        bar.hidden = true;
        return;
      }
      bar.hidden = false;
      const track = bar.clientHeight;
      const thumbHeight = Math.max(16, (scroll.clientHeight / scroll.scrollHeight) * track);
      const maxTop = Math.max(0, track - thumbHeight);
      const top = (scroll.scrollTop / overflow) * maxTop;
      thumb.style.height = thumbHeight + 'px';
      thumb.style.transform = 'translateY(' + top + 'px)';
    }

    keyInput.addEventListener('input', publish);
    passwordInput.addEventListener('input', publish);
    function bindPasswordToggle(input, button) {
      button.addEventListener('click', () => {
        const visible = input.type === 'password';
        input.type = visible ? 'text' : 'password';
        button.classList.toggle('is-shown', visible);
        button.setAttribute('aria-pressed', visible ? 'true' : 'false');
        const label = visible ? 'Скрыть пароль' : 'Показать пароль';
        button.title = label;
        button.setAttribute('aria-label', label);
        input.focus();
      });
    }
    bindPasswordToggle(passwordInput, passwordToggle);
    function messageCount(input) {
      const raw = String(input.value).trim();
      const parsed = Number(raw);
      const next = raw !== '' && Number.isInteger(parsed) ? Math.min(100, Math.max(1, parsed)) : 10;
      input.value = String(next);
      return next;
    }
    function keepCount(input) {
      input.addEventListener('wheel', (event) => event.preventDefault(), { passive: false });
    }
    keepCount(copyCount);
    keepCount(clearCount);
    function paintWipeScope() {
      const projectsOn = wipeProjects.getAttribute('aria-pressed') === 'true';
      const usersOn = wipeUsers.getAttribute('aria-pressed') === 'true';
      const fixesOn = wipeFixes.getAttribute('aria-pressed') === 'true';
      wipeProjects.disabled = wipeBusy;
      wipeUsers.disabled = wipeBusy;
      wipeFixes.disabled = wipeBusy;
      wipeRun.disabled = wipeBusy || !fixesOn;
      wipeUsers.title = projectsOn ? 'Включено вместе с проектами' : '';
      wipeFixes.title = projectsOn
        ? 'Включено вместе с проектами'
        : (usersOn ? 'Включено вместе с пользователями' : '');
    }
    function setWipePressed(button, on) {
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    function setBusy(busy) {
      wipeBusy = busy;
      copyFrom.disabled = busy;
      copyTo.disabled = busy;
      copyCount.disabled = busy;
      copyRun.disabled = busy;
      clearChannel.disabled = busy;
      clearCount.disabled = busy;
      clearRun.disabled = busy;
      wipeKey.disabled = busy;
      wipeCode.disabled = busy;
      paintWipeScope();
    }

    sealButton.addEventListener('click', () => {
      if (!shown || sealButton.hidden) return;
      vscode.postMessage({ type: 'copy', key: keyInput.value, password: passwordInput.value });
    });
    copyRun.addEventListener('click', () => {
      const limit = messageCount(copyCount);
      setBusy(true);
      vscode.postMessage({ type: 'copyMessages', from: copyFrom.value, to: copyTo.value, limit: limit });
    });
    clearRun.addEventListener('click', () => {
      const limit = messageCount(clearCount);
      setBusy(true);
      vscode.postMessage({ type: 'clearMessages', channel: clearChannel.value, limit: limit });
    });
    wipeProjects.addEventListener('click', () => {
      if (wipeBusy) return;
      const on = wipeProjects.getAttribute('aria-pressed') !== 'true';
      setWipePressed(wipeProjects, on);
      if (on) {
        setWipePressed(wipeUsers, true);
        setWipePressed(wipeFixes, true);
      }
      paintWipeScope();
    });
    wipeUsers.addEventListener('click', () => {
      if (wipeBusy) return;
      if (wipeProjects.getAttribute('aria-pressed') === 'true') return;
      const on = wipeUsers.getAttribute('aria-pressed') !== 'true';
      setWipePressed(wipeUsers, on);
      if (on) setWipePressed(wipeFixes, true);
      paintWipeScope();
    });
    wipeFixes.addEventListener('click', () => {
      if (wipeBusy) return;
      if (wipeProjects.getAttribute('aria-pressed') === 'true') return;
      if (wipeUsers.getAttribute('aria-pressed') === 'true') return;
      setWipePressed(wipeFixes, wipeFixes.getAttribute('aria-pressed') !== 'true');
      paintWipeScope();
    });
    wipeRun.addEventListener('click', () => {
      const projectsOn = wipeProjects.getAttribute('aria-pressed') === 'true';
      const usersOn = wipeUsers.getAttribute('aria-pressed') === 'true';
      const fixesOn = wipeFixes.getAttribute('aria-pressed') === 'true';
      if (!fixesOn) return;
      setBusy(true);
      vscode.postMessage({
        type: 'clearTables',
        key: wipeKey.value,
        code: wipeCode.value,
        scope: projectsOn ? 'projects' : (usersOn ? 'users' : 'fixes'),
      });
    });
    paintWipeScope();
    window.addEventListener('message', (event) => {
      const message = event.data;
      if (!message || typeof message.type !== 'string') return;
      if (message.type === 'prefill' && typeof message.key === 'string' && message.key && !keyInput.value) {
        keyInput.value = message.key;
        passwordInput.focus();
        publish();
        return;
      }
      if (message.type === 'seal' && message.seq === seq) {
        showHash(typeof message.hash === 'string' ? message.hash : '');
        updateBar();
        return;
      }
      if (message.type === 'copied' && message.hash === shown) {
        sealButton.textContent = message.ok === false ? 'Не удалось скопировать' : 'Скопировано';
        copiedTimer = window.setTimeout(() => {
          if (shown) sealButton.textContent = shown;
        }, 1200);
        return;
      }
      if (message.type === 'project') {
        discordBlock.hidden = message.ready !== true;
        updateBar();
        return;
      }
      if (message.type === 'copyResult') {
        setBusy(false);
        if (typeof message.text === 'string' && message.text) copyResult.textContent = message.text;
        updateBar();
        return;
      }
      if (message.type === 'clearResult') {
        setBusy(false);
        if (typeof message.text === 'string' && message.text) clearResult.textContent = message.text;
        updateBar();
        return;
      }
      if (message.type === 'clearTablesResult') {
        setBusy(false);
        if (message.ok === true) {
          wipeKey.value = '';
          wipeCode.value = '';
        }
        if (typeof message.text === 'string' && message.text) wipeResult.textContent = message.text;
        updateBar();
      }
    });
    scroll.addEventListener('scroll', updateBar);
    window.addEventListener('resize', updateBar);
    updateBar();
    keyInput.focus();
    vscode.postMessage({ type: 'ready' });
  </script>
</body>
</html>`;
}

function sealIcon(markup: string, mode: string): string {
  return `<span class="tool-icon" data-mode="${mode}">${markup}</span>`;
}

const EYE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const EYE_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m2 2 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function asCount(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value)) {
    return value;
  }
  if (typeof value === 'string' && /^-?\d+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isSafeInteger(parsed)) {
      return parsed;
    }
  }
  return 10;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}
