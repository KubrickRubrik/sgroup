import * as crypto from 'crypto';
import * as vscode from 'vscode';
import {
  isFontField,
  isPageSizeField,
  isPollField,
  PAGE_SIZE_MAX,
  PAGE_SIZE_MIN,
  PAGE_SIZE_STEP,
  POLL_MAX,
  POLL_MIN,
  POLL_STEP,
  type FontField,
  type PageSizeField,
  type PollField,
  type ProfilePrefs,
} from './config';

const FIELDS: { field: FontField; label: string; min: string; max: string; step: string }[] = [
  { field: 'fontPage', label: 'Текст вкладок', min: '0.6', max: '2', step: '0.05' },
  { field: 'fontChip', label: 'Текст чипа', min: '0.6', max: '2', step: '0.05' },
  { field: 'fontQuote', label: 'Текст пользователя', min: '0.6', max: '2', step: '0.05' },
  { field: 'fontScale', label: 'Множитель', min: '1', max: '5', step: '0.1' },
];

const LOADS: { field: PageSizeField; label: string; note: string }[] = [
  {
    field: 'bagsPageSize',
    label: 'Грузить за запрос, Баги',
    note: 'Сколько сообщений канала Баги запрашивать за один раз (1–100).',
  },
  {
    field: 'fixesPageSize',
    label: 'Грузить за запрос, Релизный фикс',
    note: 'Сколько сообщений канала Релизный фикс запрашивать за один раз (1–100).',
  },
];

const POLLS: { field: PollField; label: string; note: string }[] = [
  {
    field: 'bagsPollSec',
    label: 'Интервал канала Баги',
    note: 'Как часто запрашивать канал Discord экрана Баги (10–60 с, шаг 5).',
  },
  {
    field: 'fixesPollSec',
    label: 'Интервал канала Релизный фикс',
    note: 'Как часто запрашивать канал Discord экрана Релизный фикс (10–60 с, шаг 5).',
  },
];

export class BetaSettings implements vscode.Disposable {
  private panel?: vscode.WebviewPanel;
  private ready = false;
  private pending?: ProfilePrefs;

  constructor(
    private readonly onChange: (field: FontField, value: number) => void,
    private readonly onPoll: (field: PollField, value: number) => void,
    private readonly onOpenLinks: (value: boolean) => void,
    private readonly onPageSize: (field: PageSizeField, value: number) => void,
    private readonly onOpenTaskLinks: (value: boolean) => void,
  ) {}

  open(prefs: ProfilePrefs): void {
    this.pending = prefs;
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
      this.push(prefs);
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      'betafix.settings',
      'BetaFix',
      vscode.ViewColumn.Active,
      { enableScripts: true, retainContextWhenHidden: true },
    );
    this.panel = panel;
    panel.webview.onDidReceiveMessage((message: unknown) => {
      this.onMessage(message);
    });
    panel.onDidDispose(() => {
      this.panel = undefined;
      this.ready = false;
    });
    panel.webview.html = html();
    this.push(prefs);
  }

  push(prefs: ProfilePrefs): void {
    this.pending = prefs;
    if (!this.panel || !this.ready) {
      return;
    }
    void this.panel.webview.postMessage({
      type: 'fonts',
      fontPage: prefs.fontPage,
      fontChip: prefs.fontChip,
      fontQuote: prefs.fontQuote,
      fontScale: prefs.fontScale,
      bagsPollSec: prefs.bagsPollSec,
      fixesPollSec: prefs.fixesPollSec,
      bagsPageSize: prefs.bagsPageSize,
      fixesPageSize: prefs.fixesPageSize,
      openLinksInCursor: prefs.openLinksInCursor,
      openTaskLinksInIde: prefs.openTaskLinksInIde,
    });
  }

  dispose(): void {
    this.panel?.dispose();
    this.panel = undefined;
    this.ready = false;
  }

  private onMessage(message: unknown): void {
    const row = asRecord(message);
    if (!row || typeof row.type !== 'string') {
      return;
    }
    if (row.type === 'ready') {
      this.ready = true;
      if (this.pending) {
        this.push(this.pending);
      }
      return;
    }
    if (row.type === 'setFont' && typeof row.field === 'string' && isFontField(row.field) && typeof row.value === 'number') {
      this.onChange(row.field, row.value);
      return;
    }
    if (row.type === 'setPoll' && typeof row.field === 'string' && isPollField(row.field) && typeof row.value === 'number') {
      this.onPoll(row.field, row.value);
      return;
    }
    if (
      row.type === 'setPageSize' &&
      typeof row.field === 'string' &&
      isPageSizeField(row.field) &&
      typeof row.value === 'number'
    ) {
      this.onPageSize(row.field, row.value);
      return;
    }
    if (row.type === 'setOpenLinksInCursor' && typeof row.value === 'boolean') {
      this.onOpenLinks(row.value);
      return;
    }
    if (row.type === 'setOpenTaskLinksInIde' && typeof row.value === 'boolean') {
      this.onOpenTaskLinks(row.value);
    }
  }
}

function html(): string {
  const nonce = crypto.randomBytes(16).toString('base64');
  const rows = FIELDS.map(
    (field) => `<div class="row">
        <label for="${field.field}">${field.label}</label>
        <input id="${field.field}" type="range" min="${field.min}" max="${field.max}" step="${field.step}">
        <span class="value" data-for="${field.field}"></span>
      </div>`,
  ).join('');
  const polls = POLLS.map(
    (field) => `<div class="row">
        <label for="${field.field}">${field.label}</label>
        <input id="${field.field}" type="range" min="${POLL_MIN}" max="${POLL_MAX}" step="${POLL_STEP}">
        <span class="value" data-for="${field.field}"></span>
      </div>
      <p class="note">${field.note}</p>`,
  ).join('');
  const loads = LOADS.map(
    (field) => `<div class="row">
        <label for="${field.field}">${field.label}</label>
        <input id="${field.field}" type="range" min="${PAGE_SIZE_MIN}" max="${PAGE_SIZE_MAX}" step="${PAGE_SIZE_STEP}">
        <span class="value" data-for="${field.field}"></span>
      </div>
      <p class="note">${field.note}</p>`,
  ).join('');
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BetaFix</title>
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
    html.bf-thin, body.bf-thin {
      overflow: auto;
      scrollbar-width: none;
    }
    html.bf-thin::-webkit-scrollbar, body.bf-thin::-webkit-scrollbar { display: none; }
    .bf-overlay {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 4px;
      pointer-events: none;
      z-index: 2;
    }
    .bf-overlay[hidden] { display: none; }
    .bf-overlay-thumb {
      width: 4px;
      border-radius: 2px;
      background: var(--vscode-scrollbarSlider-background);
    }
    main { margin: 0 auto; max-width: 560px; padding: 20px 24px 40px; }
    h2 { font-size: 1em; font-weight: 600; margin: 0 0 12px; }
    .row {
      align-items: center;
      display: grid;
      gap: 10px 14px;
      grid-template-columns: minmax(120px, 1.1fr) minmax(140px, 2fr) 52px;
      margin-bottom: 12px;
    }
    label { color: var(--vscode-foreground); }
    input[type="range"] { width: 100%; accent-color: var(--vscode-focusBorder, #4daafc); }
    input[type="checkbox"] {
      accent-color: var(--vscode-focusBorder, #4daafc);
      height: 16px;
      justify-self: start;
      width: 16px;
    }
    .value {
      color: var(--vscode-descriptionForeground);
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    .note {
      color: var(--vscode-descriptionForeground);
      font-size: 0.9em;
      margin: -4px 0 14px;
    }
  </style>
</head>
<body>
  <main>
    <section>
      <h2>Каналы Discord</h2>
      ${polls}
      ${loads}
    </section>
    <section>
      <h2>Шрифт</h2>
      ${rows}
    </section>
    <div class="row">
      <label for="openLinksInCursor">Открывать ссылку в IDE</label>
      <input id="openLinksInCursor" type="checkbox" checked>
      <span class="value" data-for="openLinksInCursor">вкл</span>
    </div>
    <div class="row">
      <label for="openTaskLinksInIde">Открывать ссылки задач в IDE</label>
      <input id="openTaskLinksInIde" type="checkbox">
      <span class="value" data-for="openTaskLinksInIde">выкл</span>
    </div>
  </main>
  <div id="bar" class="bf-overlay" hidden><div id="thumb" class="bf-overlay-thumb"></div></div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const fields = ['fontPage', 'fontChip', 'fontQuote', 'fontScale'];
    const polls = ['bagsPollSec', 'fixesPollSec'];
    const loads = ['bagsPageSize', 'fixesPageSize'];
    const scroll = document.scrollingElement || document.documentElement;
    const bar = document.getElementById('bar');
    const thumb = document.getElementById('thumb');
    scroll.classList.add('bf-thin');

    function label(field, value) {
      if (polls.indexOf(field) >= 0) return Math.round(Number(value)) + ' с';
      if (loads.indexOf(field) >= 0) return String(Math.round(Number(value)));
      if (field === 'fontScale') return Number(value).toFixed(1) + '×';
      return Number(value).toFixed(2);
    }

    const openLinks = document.getElementById('openLinksInCursor');
    const openLinksLabel = document.querySelector('[data-for="openLinksInCursor"]');
    const openTaskLinks = document.getElementById('openTaskLinksInIde');
    const openTaskLinksLabel = document.querySelector('[data-for="openTaskLinksInIde"]');

    function paint(fonts) {
      fields.concat(polls, loads).forEach((field) => {
        const input = document.getElementById(field);
        const value = document.querySelector('[data-for="' + field + '"]');
        const next = fonts[field];
        if (typeof next !== 'number' || !input) return;
        if (document.activeElement !== input) input.value = String(next);
        if (value) value.textContent = label(field, next);
      });
      if (typeof fonts.openLinksInCursor === 'boolean' && openLinks) {
        openLinks.checked = fonts.openLinksInCursor;
        if (openLinksLabel) openLinksLabel.textContent = fonts.openLinksInCursor ? 'вкл' : 'выкл';
      }
      if (typeof fonts.openTaskLinksInIde === 'boolean' && openTaskLinks) {
        openTaskLinks.checked = fonts.openTaskLinksInIde;
        if (openTaskLinksLabel) openTaskLinksLabel.textContent = fonts.openTaskLinksInIde ? 'вкл' : 'выкл';
      }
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

    fields.forEach((field) => {
      const input = document.getElementById(field);
      input.addEventListener('input', () => {
        const value = document.querySelector('[data-for="' + field + '"]');
        if (value) value.textContent = label(field, Number(input.value));
        vscode.postMessage({ type: 'setFont', field: field, value: Number(input.value) });
      });
    });

    polls.forEach((field) => {
      const input = document.getElementById(field);
      input.addEventListener('input', () => {
        const value = document.querySelector('[data-for="' + field + '"]');
        if (value) value.textContent = label(field, Number(input.value));
        vscode.postMessage({ type: 'setPoll', field: field, value: Number(input.value) });
      });
    });

    loads.forEach((field) => {
      const input = document.getElementById(field);
      input.addEventListener('input', () => {
        const value = document.querySelector('[data-for="' + field + '"]');
        if (value) value.textContent = label(field, Number(input.value));
        vscode.postMessage({ type: 'setPageSize', field: field, value: Number(input.value) });
      });
    });

    openLinks.addEventListener('change', () => {
      if (openLinksLabel) openLinksLabel.textContent = openLinks.checked ? 'вкл' : 'выкл';
      vscode.postMessage({ type: 'setOpenLinksInCursor', value: openLinks.checked });
    });

    openTaskLinks.addEventListener('change', () => {
      if (openTaskLinksLabel) openTaskLinksLabel.textContent = openTaskLinks.checked ? 'вкл' : 'выкл';
      vscode.postMessage({ type: 'setOpenTaskLinksInIde', value: openTaskLinks.checked });
    });

    window.addEventListener('message', (event) => {
      const message = event.data;
      if (message && message.type === 'fonts') paint(message);
    });
    scroll.addEventListener('scroll', updateBar);
    window.addEventListener('resize', updateBar);
    updateBar();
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
