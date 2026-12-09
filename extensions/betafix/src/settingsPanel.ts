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
  TEXT_MODEL_DEFAULT,
  type FontField,
  type PageSizeField,
  type PollField,
  type ProfilePrefs,
} from './config';
import type { JiraEpicHit } from './jira';

export interface JiraSettingsView {
  email: string;
  token: string;
  site: string;
  epics: JiraEpicHit[];
}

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
  private jira: JiraSettingsView = { email: '', token: '', site: '', epics: [] };
  private jiraError = '';
  private searchToken = '';
  private searchTokenError = '';

  constructor(
    private readonly onChange: (field: FontField, value: number) => void,
    private readonly onPoll: (field: PollField, value: number) => void,
    private readonly onOpenLinks: (value: boolean) => void,
    private readonly onPageSize: (field: PageSizeField, value: number) => void,
    private readonly onOpenTaskLinks: (value: boolean) => void,
    private readonly onTextModel: (value: string) => void,
    private readonly onTextSkillPath: (value: string) => void,
    private readonly onDownloadSkill: () => void,
    private readonly onListDir: (seq: number, rel: string) => void,
    private readonly onJiraAuth: (email: string, token: string, site: string) => void,
    private readonly onJiraForget: (url: string) => void,
    private readonly onSearchToken: (value: string) => void,
  ) {}

  open(prefs: ProfilePrefs, jira: JiraSettingsView): void {
    this.pending = prefs;
    this.jira = cloneJira(jira);
    this.jiraError = '';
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
      textModel: prefs.textModel,
      textSkillPath: prefs.textSkillPath,
      jiraEmail: this.jira.email,
      jiraToken: this.jira.token,
      jiraSite: this.jira.site,
      jiraEpics: this.jira.epics,
      jiraError: this.jiraError,
      searchToken: this.searchToken,
      searchTokenError: this.searchTokenError,
    });
  }

  setSearchToken(token: string, error = ''): void {
    this.searchToken = token;
    this.searchTokenError = error;
    if (this.pending) {
      this.push(this.pending);
    }
  }

  setJira(jira: JiraSettingsView, error = ''): void {
    this.jira = cloneJira(jira);
    this.jiraError = error;
    if (this.pending) {
      this.push(this.pending);
    }
  }

  showDir(message: {
    seq: number;
    relDir: string;
    entries: { name: string; relPath: string; isDir: boolean }[];
    error?: string;
  }): void {
    void this.panel?.webview.postMessage({ type: 'projectDir', ...message });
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
      return;
    }
    if (row.type === 'setTextModel' && typeof row.value === 'string') {
      this.onTextModel(row.value);
      return;
    }
    if (row.type === 'setTextSkillPath' && typeof row.value === 'string') {
      this.onTextSkillPath(row.value);
      return;
    }
    if (row.type === 'downloadSkill') {
      this.onDownloadSkill();
      return;
    }
    if (row.type === 'listProjectDir' && typeof row.seq === 'number') {
      this.onListDir(row.seq, typeof row.rel === 'string' ? row.rel : '');
      return;
    }
    if (
      row.type === 'setJiraAuth' &&
      typeof row.email === 'string' &&
      typeof row.token === 'string' &&
      typeof row.site === 'string'
    ) {
      this.onJiraAuth(row.email, row.token, row.site);
      return;
    }
    if (row.type === 'forgetJiraEpic' && typeof row.url === 'string') {
      this.onJiraForget(row.url);
      return;
    }
    if (row.type === 'setSearchToken' && typeof row.token === 'string') {
      this.onSearchToken(row.token);
    }
  }
}

function cloneJira(jira: JiraSettingsView): JiraSettingsView {
  return {
    email: jira.email,
    token: jira.token,
    site: jira.site,
    epics: jira.epics.map((epic) => ({ name: epic.name, url: epic.url, key: epic.key })),
  };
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
    main > section + section {
      border-top: 1px solid var(--vscode-widget-border, var(--vscode-panel-border, #444));
      margin-top: 8px;
      padding-top: 16px;
    }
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
    .jira-error {
      color: var(--vscode-errorForeground, #f48771);
      margin: -4px 0 14px;
    }
    .jira-error[hidden] { display: none; }
    .jira-epic {
      align-items: center;
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
    }
    .jira-epic-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .jira-epic-drop {
      background: var(--vscode-button-secondaryBackground, var(--vscode-button-background));
      border: none;
      border-radius: 2px;
      color: var(--vscode-button-secondaryForeground, var(--vscode-button-foreground));
      cursor: pointer;
      flex: 0 0 auto;
      font: inherit;
      padding: 4px 10px;
    }
    .jira-epic-drop:hover {
      background: var(--vscode-button-secondaryHoverBackground, var(--vscode-button-hoverBackground));
    }
    .jira-empty {
      color: var(--vscode-descriptionForeground);
      margin: 0 0 14px;
    }
    input[type="text"] {
      background: var(--vscode-input-background);
      border: 1px solid var(--vscode-input-border, transparent);
      border-radius: 2px;
      color: var(--vscode-input-foreground);
      font: inherit;
      min-width: 0;
      padding: 4px 6px;
      width: 100%;
    }
    .path-browse, .text-download {
      background: var(--vscode-button-secondaryBackground, var(--vscode-button-background));
      border: none;
      border-radius: 2px;
      color: var(--vscode-button-secondaryForeground, var(--vscode-button-foreground));
      cursor: pointer;
      font: inherit;
    }
    .path-browse {
      height: 26px;
      justify-self: start;
      width: 32px;
    }
    .text-download {
      justify-self: start;
      padding: 4px 10px;
    }
    .path-browse:hover, .text-download:hover {
      background: var(--vscode-button-secondaryHoverBackground, var(--vscode-button-hoverBackground));
    }
    .path-nav {
      align-items: flex-start;
      background: rgba(0, 0, 0, 0.35);
      box-sizing: border-box;
      display: flex;
      inset: 0;
      justify-content: center;
      padding: 48px 16px 16px;
      position: fixed;
      z-index: 60;
    }
    .path-nav[hidden] { display: none; }
    .path-nav-panel {
      background: var(--vscode-editor-background);
      border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border, #444));
      border-radius: 6px;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.4);
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      max-height: min(520px, calc(100vh - 64px));
      width: min(480px, 100%);
    }
    .path-nav-title {
      font-size: 0.95em;
      font-weight: 600;
      margin: 0;
      padding: 12px 12px 0;
    }
    .path-nav-bar {
      align-items: center;
      display: flex;
      gap: 6px;
      padding: 8px 8px 6px;
    }
    .path-nav-icon {
      align-items: center;
      background: transparent;
      border: none;
      border-radius: 3px;
      color: var(--vscode-foreground);
      cursor: pointer;
      display: flex;
      flex: 0 0 auto;
      font: inherit;
      height: 26px;
      justify-content: center;
      padding: 0;
      width: 26px;
    }
    .path-nav-icon:hover:not(:disabled) {
      background: var(--vscode-toolbar-hoverBackground, var(--vscode-list-hoverBackground));
    }
    .path-nav-icon:disabled { cursor: default; opacity: 0.35; }
    .path-nav-crumbs {
      display: flex;
      flex: 1;
      flex-wrap: wrap;
      gap: 2px;
      min-width: 0;
    }
    .path-crumb {
      background: transparent;
      border: none;
      border-radius: 3px;
      color: var(--vscode-textLink-foreground);
      cursor: pointer;
      font: inherit;
      max-width: 100%;
      overflow: hidden;
      padding: 2px 4px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .path-crumb:hover {
      background: var(--vscode-toolbar-hoverBackground, var(--vscode-list-hoverBackground));
    }
    .path-crumb-sep { color: var(--vscode-descriptionForeground); padding: 2px 0; }
    .path-nav-body { display: flex; flex: 1; min-height: 160px; position: relative; }
    .path-nav-list {
      flex: 1;
      min-height: 160px;
      outline: none;
      overflow: auto;
      padding: 0 4px 4px;
      scrollbar-width: none;
    }
    .path-nav-list::-webkit-scrollbar { display: none; }
    .path-nav-scroll {
      bottom: 0;
      pointer-events: none;
      position: absolute;
      right: 0;
      top: 0;
      width: 4px;
    }
    .path-nav-scroll[hidden] { display: none; }
    .path-nav-thumb {
      background: var(--vscode-scrollbarSlider-background);
      border-radius: 2px;
      width: 4px;
    }
    .path-nav-empty { color: var(--vscode-descriptionForeground); margin: 12px 8px; }
    .path-nav-row { align-items: center; display: flex; gap: 2px; }
    .path-nav-row:hover {
      background: color-mix(in srgb, var(--vscode-list-hoverBackground) 70%, transparent);
    }
    .path-nav-open {
      align-items: center;
      background: transparent;
      border: none;
      color: var(--vscode-foreground);
      cursor: pointer;
      display: flex;
      flex: 1;
      font: inherit;
      gap: 6px;
      min-width: 0;
      padding: 5px 8px;
      text-align: left;
    }
    .path-nav-mark { color: var(--vscode-descriptionForeground); flex: 0 0 0.8em; text-align: center; }
    .path-nav-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .path-nav-pick {
      background: transparent;
      border: none;
      border-radius: 3px;
      color: var(--vscode-foreground);
      cursor: pointer;
      flex: 0 0 auto;
      font: inherit;
      height: 24px;
      margin-right: 4px;
      padding: 0 6px;
    }
    .path-nav-pick:hover {
      background: var(--vscode-toolbar-hoverBackground, var(--vscode-list-hoverBackground));
    }
    .path-nav-foot {
      border-top: 1px solid var(--vscode-widget-border, var(--vscode-panel-border, #444));
      padding: 8px;
    }
    .path-nav-foot button {
      background: var(--vscode-button-secondaryBackground, var(--vscode-button-background));
      border: none;
      border-radius: 2px;
      color: var(--vscode-button-secondaryForeground, var(--vscode-button-foreground));
      cursor: pointer;
      font: inherit;
      padding: 4px 10px;
      width: 100%;
    }
    .path-nav-foot button:hover {
      background: var(--vscode-button-secondaryHoverBackground, var(--vscode-button-hoverBackground));
    }
  </style>
</head>
<body>
  <main>
    <section>
      <h2>Каналы Discord</h2>
      ${polls}
      ${loads}
      <div class="row">
        <label for="searchToken">Токен поиска</label>
        <input id="searchToken" type="text" spellcheck="false" autocomplete="off">
        <span></span>
      </div>
      <p class="note">Токен аккаунта Discord, не бота. Кто откроет эти настройки на этой машине, увидит его и сможет искать сообщения гильдии от этого пользователя.</p>
      <p id="search-token-error" class="jira-error" hidden></p>
    </section>
    <section>
      <h2>Шрифт</h2>
      ${rows}
    </section>
    <section>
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
    </section>
    <section>
      <h2>Текст</h2>
      <div class="row">
        <label for="textModel">Какую модель использовать</label>
        <input id="textModel" type="text" spellcheck="false" autocapitalize="none" autocomplete="off" value="${TEXT_MODEL_DEFAULT}">
        <span></span>
      </div>
      <div class="row">
        <label for="textSkillPath">Путь к скиллу</label>
        <input id="textSkillPath" type="text" spellcheck="false">
        <button type="button" id="browse-text-skill" class="path-browse" aria-label="Обзор в проекте" title="Обзор в проекте">…</button>
      </div>
      <div class="row">
        <span></span>
        <button type="button" id="download-text-skill" class="text-download">Скачать скилл</button>
        <span></span>
      </div>
      <p class="note">По умолчанию ${TEXT_MODEL_DEFAULT}. Скачивание создаёт папку betafix-text и SKILL.md и не заполняет путь.</p>
    </section>
    <section>
      <h2>Jira</h2>
      <div class="row">
        <label for="jiraEmail">Почта</label>
        <input id="jiraEmail" type="text" spellcheck="false" autocomplete="off">
        <span></span>
      </div>
      <div class="row">
        <label for="jiraToken">API-токен</label>
        <input id="jiraToken" type="text" spellcheck="false" autocomplete="off">
        <span></span>
      </div>
      <div class="row">
        <label for="jiraSite">Сайт</label>
        <input id="jiraSite" type="text" spellcheck="false" autocomplete="off" placeholder="https://….atlassian.net">
        <span></span>
      </div>
      <p class="note">Почта, токен и сайт лежат в секретах расширения. Кто откроет эти настройки на этой машине, увидит их и сможет создавать задачи в Jira от этой почты.</p>
      <p id="jira-error" class="jira-error" hidden></p>
      <div id="jira-epics"></div>
    </section>
  </main>
  <div id="path-nav" class="path-nav" hidden>
    <div class="path-nav-panel" role="dialog" aria-modal="true">
      <h3 id="path-nav-title" class="path-nav-title">Путь к скиллу</h3>
      <div class="path-nav-bar">
        <button type="button" id="path-nav-up" class="path-nav-icon" aria-label="Наверх" title="Наверх">↑</button>
        <div id="path-nav-crumbs" class="path-nav-crumbs"></div>
        <button type="button" id="path-nav-close" class="path-nav-icon" aria-label="Закрыть" title="Закрыть">×</button>
      </div>
      <div class="path-nav-body">
        <div id="path-nav-list" class="path-nav-list" tabindex="-1"></div>
        <div id="path-nav-bar" class="path-nav-scroll" hidden><div id="path-nav-thumb" class="path-nav-thumb"></div></div>
      </div>
      <div class="path-nav-foot">
        <button type="button" id="path-nav-pick-dir">Выбрать эту папку</button>
      </div>
    </div>
  </div>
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
    const textModel = document.getElementById('textModel');
    const textSkillPath = document.getElementById('textSkillPath');
    const jiraEmail = document.getElementById('jiraEmail');
    const jiraToken = document.getElementById('jiraToken');
    const jiraSite = document.getElementById('jiraSite');
    const searchToken = document.getElementById('searchToken');
    const searchTokenError = document.getElementById('search-token-error');
    const jiraError = document.getElementById('jira-error');
    const jiraEpics = document.getElementById('jira-epics');
    const pathNav = document.getElementById('path-nav');
    const pathNavList = document.getElementById('path-nav-list');
    const pathNavBar = document.getElementById('path-nav-bar');
    const pathNavThumb = document.getElementById('path-nav-thumb');
    const pathNavUp = document.getElementById('path-nav-up');
    const pathNavCrumbs = document.getElementById('path-nav-crumbs');
    const pathNavClose = document.getElementById('path-nav-close');
    const pathNavPickDir = document.getElementById('path-nav-pick-dir');
    let browseSeq = 0;
    let navRel = '';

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
      if (typeof fonts.textModel === 'string' && textModel && document.activeElement !== textModel) {
        textModel.value = fonts.textModel;
      }
      if (typeof fonts.textSkillPath === 'string' && textSkillPath && document.activeElement !== textSkillPath) {
        textSkillPath.value = fonts.textSkillPath;
      }
      if (typeof fonts.jiraEmail === 'string' && jiraEmail && document.activeElement !== jiraEmail) {
        jiraEmail.value = fonts.jiraEmail;
      }
      if (typeof fonts.jiraToken === 'string' && jiraToken && document.activeElement !== jiraToken) {
        jiraToken.value = fonts.jiraToken;
      }
      if (typeof fonts.jiraSite === 'string' && jiraSite && document.activeElement !== jiraSite) {
        jiraSite.value = fonts.jiraSite;
      }
      if (typeof fonts.searchToken === 'string' && searchToken && document.activeElement !== searchToken) {
        searchToken.value = fonts.searchToken;
      }
      if (searchTokenError) {
        const error = typeof fonts.searchTokenError === 'string' ? fonts.searchTokenError : '';
        searchTokenError.hidden = !error;
        searchTokenError.textContent = error;
      }
      if (jiraError) {
        const error = typeof fonts.jiraError === 'string' ? fonts.jiraError : '';
        jiraError.hidden = !error;
        jiraError.textContent = error;
      }
      if (Array.isArray(fonts.jiraEpics)) paintEpics(fonts.jiraEpics);
    }

    function paintEpics(epics) {
      if (!jiraEpics) return;
      jiraEpics.replaceChildren();
      if (epics.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'jira-empty';
        empty.textContent = 'Сохранённых эпиков нет';
        jiraEpics.append(empty);
        return;
      }
      for (const epic of epics) {
        if (!epic || typeof epic.url !== 'string' || typeof epic.name !== 'string') continue;
        const row = document.createElement('div');
        row.className = 'jira-epic';
        const name = document.createElement('span');
        name.className = 'jira-epic-name';
        const key = typeof epic.key === 'string' ? epic.key : '';
        name.textContent = key ? epic.name + ' ' + key : epic.name;
        name.title = epic.url;
        const drop = document.createElement('button');
        drop.type = 'button';
        drop.className = 'jira-epic-drop';
        drop.textContent = 'Убрать';
        drop.addEventListener('click', () => {
          vscode.postMessage({ type: 'forgetJiraEpic', url: epic.url });
        });
        row.append(name, drop);
        jiraEpics.append(row);
      }
    }

    function sendJira() {
      if (!jiraEmail || !jiraToken || !jiraSite) return;
      vscode.postMessage({
        type: 'setJiraAuth',
        email: jiraEmail.value,
        token: jiraToken.value,
        site: jiraSite.value,
      });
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

    function lowerModel() {
      if (!textModel) return;
      const next = textModel.value.toLowerCase();
      if (next === textModel.value) return;
      const start = textModel.selectionStart;
      const end = textModel.selectionEnd;
      textModel.value = next;
      if (start !== null && end !== null) textModel.setSelectionRange(start, end);
    }
    textModel?.addEventListener('input', lowerModel);
    textModel?.addEventListener('change', () => {
      vscode.postMessage({ type: 'setTextModel', value: textModel.value });
    });
    textSkillPath?.addEventListener('change', () => {
      vscode.postMessage({ type: 'setTextSkillPath', value: textSkillPath.value });
    });
    jiraEmail?.addEventListener('change', sendJira);
    jiraToken?.addEventListener('change', sendJira);
    jiraSite?.addEventListener('change', sendJira);
    searchToken?.addEventListener('change', () => {
      vscode.postMessage({ type: 'setSearchToken', token: searchToken.value });
    });
    document.getElementById('download-text-skill')?.addEventListener('click', () => {
      vscode.postMessage({ type: 'downloadSkill' });
    });

    function closePathNav() {
      if (pathNav) pathNav.hidden = true;
    }
    function requestDir(rel) {
      browseSeq += 1;
      navRel = rel || '';
      vscode.postMessage({ type: 'listProjectDir', seq: browseSeq, rel: navRel });
    }
    function choosePath(rel) {
      if (!textSkillPath) return;
      textSkillPath.value = rel || '.';
      closePathNav();
      textSkillPath.dispatchEvent(new Event('change'));
    }
    function updatePathBar() {
      if (!pathNavList || !pathNavBar || !pathNavThumb) return;
      const overflow = pathNavList.scrollHeight - pathNavList.clientHeight;
      if (overflow <= 1) {
        pathNavBar.hidden = true;
        return;
      }
      pathNavBar.hidden = false;
      const track = pathNavBar.clientHeight;
      const thumbHeight = Math.max(16, (pathNavList.clientHeight / pathNavList.scrollHeight) * track);
      const maxTop = Math.max(0, track - thumbHeight);
      const top = (pathNavList.scrollTop / overflow) * maxTop;
      pathNavThumb.style.height = thumbHeight + 'px';
      pathNavThumb.style.transform = 'translateY(' + top + 'px)';
    }
    function renderPathNav(payload) {
      navRel = payload && typeof payload.relDir === 'string' ? payload.relDir : '';
      if (pathNavUp) pathNavUp.disabled = !navRel;
      if (pathNavCrumbs) {
        pathNavCrumbs.replaceChildren();
        const rootBtn = document.createElement('button');
        rootBtn.type = 'button';
        rootBtn.className = 'path-crumb';
        rootBtn.textContent = 'корень проекта';
        rootBtn.addEventListener('click', () => requestDir(''));
        pathNavCrumbs.append(rootBtn);
        if (navRel) {
          let acc = '';
          for (const part of navRel.split('/')) {
            acc = acc ? acc + '/' + part : part;
            const sep = document.createElement('span');
            sep.className = 'path-crumb-sep';
            sep.textContent = '/';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'path-crumb';
            btn.textContent = part;
            const target = acc;
            btn.addEventListener('click', () => requestDir(target));
            pathNavCrumbs.append(sep, btn);
          }
        }
      }
      if (!pathNavList) return;
      pathNavList.replaceChildren();
      const entries = payload && Array.isArray(payload.entries) ? payload.entries : [];
      if (payload && payload.error) {
        const note = document.createElement('p');
        note.className = 'path-nav-empty';
        note.textContent = 'Не удалось прочитать папку';
        pathNavList.append(note);
      } else if (entries.length === 0) {
        const note = document.createElement('p');
        note.className = 'path-nav-empty';
        note.textContent = 'Папка пуста';
        pathNavList.append(note);
      }
      for (const entry of entries) {
        const row = document.createElement('div');
        row.className = 'path-nav-row';
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'path-nav-open';
        const mark = document.createElement('span');
        mark.className = 'path-nav-mark';
        mark.textContent = entry.isDir ? '▸' : '';
        const name = document.createElement('span');
        name.className = 'path-nav-name';
        name.textContent = entry.name;
        open.append(mark, name);
        if (entry.isDir) {
          open.addEventListener('click', () => requestDir(entry.relPath));
          const pick = document.createElement('button');
          pick.type = 'button';
          pick.className = 'path-nav-pick';
          pick.textContent = 'Выбрать';
          pick.addEventListener('click', () => choosePath(entry.relPath));
          row.append(open, pick);
        } else {
          open.addEventListener('click', () => choosePath(entry.relPath));
          row.append(open);
        }
        pathNavList.append(row);
      }
      updatePathBar();
      requestAnimationFrame(updatePathBar);
    }
    document.getElementById('browse-text-skill')?.addEventListener('click', () => {
      if (pathNav) pathNav.hidden = false;
      requestDir(textSkillPath ? textSkillPath.value : '');
    });
    pathNavUp?.addEventListener('click', () => {
      requestDir(navRel.includes('/') ? navRel.slice(0, navRel.lastIndexOf('/')) : '');
    });
    pathNavClose?.addEventListener('click', closePathNav);
    pathNavPickDir?.addEventListener('click', () => choosePath(navRel));
    pathNav?.addEventListener('click', (event) => {
      if (event.target === pathNav) closePathNav();
    });
    pathNavList?.addEventListener('scroll', updatePathBar);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && pathNav && !pathNav.hidden) closePathNav();
    });

    window.addEventListener('message', (event) => {
      const message = event.data;
      if (message && message.type === 'fonts') paint(message);
      if (message && message.type === 'projectDir' && message.seq === browseSeq) renderPathNav(message);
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
