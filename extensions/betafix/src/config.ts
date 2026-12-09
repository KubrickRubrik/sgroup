import * as vscode from 'vscode';
import type { DiscordFace, DiscordHook } from './discord';
import { storedEpic, type JiraEpicRef } from './jira';
import type { AdminProfile, ProjectRow, RuleRow } from './supabase';

const FONT_MIN = 0.6;
const FONT_MAX = 2;
const FONT_STEP = 0.05;
const SCALE_MIN = 1;
const SCALE_MAX = 5;
const SCALE_STEP = 0.1;
export const POLL_MIN = 10;
export const POLL_MAX = 60;
export const POLL_STEP = 5;
export const PAGE_SIZE_MIN = 1;
export const PAGE_SIZE_MAX = 100;
export const PAGE_SIZE_STEP = 1;
const PAGE_SIZE_DEFAULT = 10;
/** Model name shown in BetaFix settings when none is saved. */
export const TEXT_MODEL_DEFAULT = 'composer-2.5-fast';

export interface ProfilePrefs {
  activeProjectId: number | null;
  fontPage: number;
  fontChip: number;
  fontQuote: number;
  fontScale: number;
  /** How often to read the Bugs Discord channel, seconds. */
  bagsPollSec: number;
  /** How often to read the release-fix Discord channel, seconds. */
  fixesPollSec: number;
  /** How many Bugs-channel messages one load requests. */
  bagsPageSize: number;
  /** How many release-fix messages one load requests. */
  fixesPageSize: number;
  /** Bugs page: show a thread when its message loads. Off still fetches the thread and leaves it collapsed. */
  bagsShowThread: boolean;
  /** Open profile links in the IDE browser. Off asks, then opens the system browser. */
  openLinksInCursor: boolean;
  /** Open Bugs-page task chips in the IDE browser. Off opens the system browser. */
  openTaskLinksInIde: boolean;
  /** Agent model for field rewrites. Stored lowercase. */
  textModel: string;
  /** Skill path for field rewrites. Relative paths are inside the workspace. */
  textSkillPath: string;
  locks: string[];
  /** Discord display name and avatar for id_discord_profile. Null until the first lookup. */
  discord: DiscordFace | null;
}

export interface BetaConfig {
  admin: AdminProfile;
  rules: RuleRow[];
  projects: ProjectRow[];
  activeProjectId: number | null;
  profiles: Record<string, ProfilePrefs>;
  /** Incoming webhooks keyed by the parent channel id. */
  hooks: Record<string, DiscordHook>;
  /** Epics chosen from Jira search. Name and browse link, one list for the folder. */
  jiraEpics: JiraEpicRef[];
}

export interface StoredSession {
  /** Legacy publishable key. Empty once it has been moved into SecretStorage. */
  key: string;
  activeProjectId: number | null;
  /** Title of the project the last session would open. Empty when none is saved. */
  projectTitle: string;
  profiles: Record<string, ProfilePrefs>;
  hooks: Record<string, DiscordHook>;
  jiraEpics: JiraEpicRef[];
}

export type FontField = 'fontPage' | 'fontChip' | 'fontQuote' | 'fontScale';
export type PollField = 'bagsPollSec' | 'fixesPollSec';
export type PageSizeField = 'bagsPageSize' | 'fixesPageSize';

export function defaultPrefs(activeProjectId: number | null = null): ProfilePrefs {
  return {
    activeProjectId,
    fontPage: 1,
    fontChip: 1,
    fontQuote: 1,
    fontScale: 1,
    bagsPollSec: 15,
    fixesPollSec: 30,
    bagsPageSize: PAGE_SIZE_DEFAULT,
    fixesPageSize: PAGE_SIZE_DEFAULT,
    bagsShowThread: false,
    openLinksInCursor: true,
    openTaskLinksInIde: false,
    textModel: TEXT_MODEL_DEFAULT,
    textSkillPath: '',
    locks: [],
    discord: null,
  };
}

export function clonePrefs(prefs: ProfilePrefs): ProfilePrefs {
  return {
    activeProjectId: prefs.activeProjectId,
    fontPage: prefs.fontPage,
    fontChip: prefs.fontChip,
    fontQuote: prefs.fontQuote,
    fontScale: prefs.fontScale,
    bagsPollSec: prefs.bagsPollSec,
    fixesPollSec: prefs.fixesPollSec,
    bagsPageSize: prefs.bagsPageSize,
    fixesPageSize: prefs.fixesPageSize,
    bagsShowThread: prefs.bagsShowThread,
    openLinksInCursor: prefs.openLinksInCursor,
    openTaskLinksInIde: prefs.openTaskLinksInIde,
    textModel: prefs.textModel,
    textSkillPath: prefs.textSkillPath,
    locks: [...prefs.locks],
    discord: prefs.discord ? { ...prefs.discord } : null,
  };
}

export function isFontField(value: string): value is FontField {
  return value === 'fontPage' || value === 'fontChip' || value === 'fontQuote' || value === 'fontScale';
}

export function isPollField(value: string): value is PollField {
  return value === 'bagsPollSec' || value === 'fixesPollSec';
}

export function isPageSizeField(value: string): value is PageSizeField {
  return value === 'bagsPageSize' || value === 'fixesPageSize';
}

/** Discord channel poll interval, seconds. */
export function snapPollSec(value: number): number {
  if (!Number.isFinite(value)) {
    return POLL_MIN;
  }
  const clamped = Math.min(POLL_MAX, Math.max(POLL_MIN, value));
  const snapped = Math.round(clamped / POLL_STEP) * POLL_STEP;
  return Math.min(POLL_MAX, Math.max(POLL_MIN, snapped));
}

/** Messages requested from Discord in one load. */
export function snapPageSize(value: number): number {
  if (!Number.isFinite(value)) {
    return PAGE_SIZE_DEFAULT;
  }
  const clamped = Math.min(PAGE_SIZE_MAX, Math.max(PAGE_SIZE_MIN, value));
  const snapped = Math.round(clamped / PAGE_SIZE_STEP) * PAGE_SIZE_STEP;
  return Math.min(PAGE_SIZE_MAX, Math.max(PAGE_SIZE_MIN, snapped));
}

export function applyFont(prefs: ProfilePrefs, field: FontField, value: number): ProfilePrefs {
  const next = clonePrefs(prefs);
  if (field === 'fontScale') {
    next.fontScale = snap(value, SCALE_MIN, SCALE_MAX, SCALE_STEP);
  } else {
    next[field] = snap(value, FONT_MIN, FONT_MAX, FONT_STEP);
  }
  return next;
}

export function prefsFor(
  profiles: Record<string, ProfilePrefs>,
  idProfile: number,
  legacyProjectId: number | null,
): ProfilePrefs {
  const found = profiles[String(idProfile)];
  if (found) {
    return clonePrefs(found);
  }
  return defaultPrefs(legacyProjectId);
}

export function pickProject(projects: ProjectRow[], activeProjectId: number | null): ProjectRow | undefined {
  if (projects.length === 0) {
    return undefined;
  }
  if (activeProjectId !== null) {
    const saved = projects.find((project) => project.id === activeProjectId);
    if (saved) {
      return saved;
    }
  }
  return projects.reduce((best, project) => (project.id < best.id ? project : best));
}

export async function readConfig(folder: vscode.Uri): Promise<StoredSession | undefined> {
  try {
    const raw = await vscode.workspace.fs.readFile(configUri(folder));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(raw));
    const row = asRecord(parsed);
    if (!row) {
      return undefined;
    }
    const key = typeof row.key === 'string' ? row.key.trim() : '';
    return {
      key,
      activeProjectId: asInt(row.activeProjectId),
      projectTitle: readActiveProjectTitle(row),
      profiles: readProfiles(row.profiles),
      hooks: readHooks(row.hooks),
      jiraEpics: readJiraEpics(row.jiraEpics),
    };
  } catch {
    return undefined;
  }
}

export async function writeConfig(folder: vscode.Uri, config: BetaConfig): Promise<void> {
  const dir = vscode.Uri.joinPath(folder, '.beta');
  await vscode.workspace.fs.createDirectory(dir);
  const body = `${JSON.stringify(config, null, 2)}\n`;
  await vscode.workspace.fs.writeFile(configUri(folder), new TextEncoder().encode(body));
}

/** Drops the saved session file. Secrets and the admin hash live outside it. */
export async function deleteConfig(folder: vscode.Uri): Promise<void> {
  try {
    await vscode.workspace.fs.delete(configUri(folder));
  } catch {
    // The file is already gone.
  }
}

/** Removes a publishable key left in the workspace file. Other fields stay. */
export async function dropStoredKey(folder: vscode.Uri): Promise<void> {
  try {
    const raw = await vscode.workspace.fs.readFile(configUri(folder));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(raw));
    const row = asRecord(parsed);
    if (!row || !('key' in row)) {
      return;
    }
    delete row.key;
    const body = `${JSON.stringify(row, null, 2)}\n`;
    await vscode.workspace.fs.writeFile(configUri(folder), new TextEncoder().encode(body));
  } catch {
    // The file is absent or unreadable. Nothing to strip.
  }
}

/** Title the restored session would show. Same project choice as pickProject. */
function readActiveProjectTitle(row: Record<string, unknown>): string {
  const projects = Array.isArray(row.projects) ? row.projects : [];
  const titled: { id: number; title: string }[] = [];
  for (const item of projects) {
    const project = asRecord(item);
    if (!project) {
      continue;
    }
    const id = asInt(project.id);
    const title = typeof project.title === 'string' ? project.title.trim() : '';
    if (id === null || !title) {
      continue;
    }
    titled.push({ id, title });
  }
  if (titled.length === 0) {
    return '';
  }
  const admin = asRecord(row.admin);
  const profileId = admin ? asInt(admin.id_profile) : null;
  const profiles = asRecord(row.profiles);
  const profile = profileId !== null && profiles ? asRecord(profiles[String(profileId)]) : undefined;
  const active = profile ? asInt(profile.activeProjectId) : asInt(row.activeProjectId);
  if (active !== null) {
    const saved = titled.find((project) => project.id === active);
    if (saved) {
      return saved.title;
    }
  }
  return titled.reduce((best, project) => (project.id < best.id ? project : best)).title;
}

function readProfiles(value: unknown): Record<string, ProfilePrefs> {
  const row = asRecord(value);
  if (!row) {
    return {};
  }
  const profiles: Record<string, ProfilePrefs> = {};
  for (const [key, item] of Object.entries(row)) {
    if (!/^\d+$/.test(key)) {
      continue;
    }
    profiles[key] = normalizePrefs(item);
  }
  return profiles;
}

function normalizePrefs(value: unknown): ProfilePrefs {
  const row = asRecord(value);
  const base = defaultPrefs(null);
  if (!row) {
    return base;
  }
  return {
    activeProjectId: asInt(row.activeProjectId),
    fontPage: snap(asNum(row.fontPage, base.fontPage), FONT_MIN, FONT_MAX, FONT_STEP),
    fontChip: snap(asNum(row.fontChip, base.fontChip), FONT_MIN, FONT_MAX, FONT_STEP),
    fontQuote: snap(asNum(row.fontQuote, base.fontQuote), FONT_MIN, FONT_MAX, FONT_STEP),
    fontScale: snap(asNum(row.fontScale, base.fontScale), SCALE_MIN, SCALE_MAX, SCALE_STEP),
    bagsPollSec: snapPollSec(asNum(row.bagsPollSec, base.bagsPollSec)),
    fixesPollSec: snapPollSec(asNum(row.fixesPollSec, base.fixesPollSec)),
    bagsPageSize: snapPageSize(asNum(row.bagsPageSize, base.bagsPageSize)),
    fixesPageSize: snapPageSize(asNum(row.fixesPageSize, base.fixesPageSize)),
    bagsShowThread: asBool(row.bagsShowThread, base.bagsShowThread),
    openLinksInCursor: asBool(row.openLinksInCursor, base.openLinksInCursor),
    openTaskLinksInIde: asBool(row.openTaskLinksInIde, base.openTaskLinksInIde),
    textModel: asText(row.textModel).toLowerCase() || base.textModel,
    textSkillPath: asText(row.textSkillPath),
    locks: asLocks(row.locks),
    discord: readFace(row.discord),
  };
}

function readFace(value: unknown): DiscordFace | null {
  const row = asRecord(value);
  if (!row || typeof row.id !== 'string' || typeof row.name !== 'string' || typeof row.avatar !== 'string') {
    return null;
  }
  const id = row.id.trim();
  const name = row.name.trim();
  const avatar = row.avatar.trim();
  if (!/^\d{5,}$/.test(id) || !name || name.length > 80 || !/^https:\/\/\S+$/.test(avatar)) {
    return null;
  }
  return { id, name, avatar };
}

function readJiraEpics(value: unknown): JiraEpicRef[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const epics: JiraEpicRef[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const row = asRecord(item);
    if (!row || typeof row.name !== 'string' || typeof row.url !== 'string') {
      continue;
    }
    const epic = storedEpic(row.name, row.url);
    if (!epic || seen.has(epic.url)) {
      continue;
    }
    seen.add(epic.url);
    epics.push(epic);
    if (epics.length >= 40) {
      break;
    }
  }
  return epics;
}

function readHooks(value: unknown): Record<string, DiscordHook> {
  const row = asRecord(value);
  if (!row) {
    return {};
  }
  const hooks: Record<string, DiscordHook> = {};
  for (const [key, item] of Object.entries(row)) {
    if (!/^\d{5,}$/.test(key)) {
      continue;
    }
    const hook = asRecord(item);
    const id = hook && typeof hook.id === 'string' ? hook.id.trim() : '';
    const token = hook && typeof hook.token === 'string' ? hook.token.trim() : '';
    if (!/^\d{5,}$/.test(id) || !token || /[\r\n\s]/.test(token)) {
      continue;
    }
    hooks[key] = { id, token };
  }
  return hooks;
}

function snap(value: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(value)) {
    return min <= 1 && max >= 1 ? 1 : min;
  }
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = Math.round(clamped / step) * step;
  return Number(snapped.toFixed(2));
}

function configUri(folder: vscode.Uri): vscode.Uri {
  return vscode.Uri.joinPath(folder, '.beta', 'config.json');
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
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

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asNum(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

function asLocks(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  const locks: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      continue;
    }
    const id = item.trim();
    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    locks.push(id);
  }
  return locks;
}
