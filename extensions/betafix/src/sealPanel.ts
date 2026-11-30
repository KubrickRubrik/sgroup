import * as crypto from 'crypto';
import * as vscode from 'vscode';
import { adminSeal } from './seal';

/** Calculator for the beta_feedback_admin.key cell. Nothing typed here is stored. */
export class BetaSeal implements vscode.Disposable {
  private panel?: vscode.WebviewPanel;
  private ready = false;
  private pendingKey = '';

  constructor(private readonly extensionUri: vscode.Uri) {}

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

  private pushKey(): void {
    if (!this.panel || !this.ready) {
      return;
    }
    void this.panel.webview.postMessage({ type: 'prefill', key: this.pendingKey });
  }

  private async onMessage(message: unknown): Promise<void> {
    const row = asRecord(message);
    if (!row || typeof row.type !== 'string' || !this.panel) {
      return;
    }
    if (row.type === 'ready') {
      this.ready = true;
      this.pushKey();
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
    <input id="password" type="password" spellcheck="false" autocomplete="off" />
    <button id="seal" type="button" hidden title="Скопировать"></button>
  </main>
  <div id="bar" class="bf-overlay" hidden><div id="thumb" class="bf-overlay-thumb"></div></div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const keyInput = document.getElementById('key');
    const passwordInput = document.getElementById('password');
    const sealButton = document.getElementById('seal');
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
    sealButton.addEventListener('click', () => {
      if (!shown || sealButton.hidden) return;
      vscode.postMessage({ type: 'copy', key: keyInput.value, password: passwordInput.value });
    });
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

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}
