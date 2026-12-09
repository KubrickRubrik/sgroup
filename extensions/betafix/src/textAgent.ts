import { spawn, type ChildProcess } from 'child_process';
import * as vscode from 'vscode';

export type TextAction = 'summarize' | 'proofread' | 'suggest' | 'improve';
export type TextTone = 'pragmatic' | 'business' | 'casual';

export type TextAskResult =
  | {
      ok: true;
      answer: string;
      report: (line: string, close: boolean) => void;
    }
  | { ok: false; message: string };

const ACTION_LABEL: Record<TextAction, string> = {
  summarize: 'Обобщить текст',
  proofread: 'Поправить текст',
  suggest: 'Предложить вариант',
  improve: 'Улучшить текст',
};

const TONE_LABEL: Record<TextTone, string> = {
  pragmatic: 'Прагматичный',
  business: 'Деловой',
  casual: 'Лёгкий разговорный',
};

export function isTextAction(value: string): value is TextAction {
  return value === 'summarize' || value === 'proofread' || value === 'suggest' || value === 'improve';
}

export function isTextTone(value: string): value is TextTone {
  return value === 'pragmatic' || value === 'business' || value === 'casual';
}

export function buildTextPrompt(opts: {
  skillPath: string;
  action: TextAction;
  tone?: TextTone;
  text: string;
  reply?: boolean;
  variant?: number;
  previous?: string;
}): string {
  const lines = [
    `Follow the skill at: ${opts.skillPath}`,
    'Поле — готовый текст для пользователей релизного продукта, не реплика в чате. Не пиши «Камрад», «Сначала проКамрад, текст для поля BetaFix:», «текст для поля BetaFix:» и ход работы. Первая строка — уже сам текст.',
    `Действие: ${ACTION_LABEL[opts.action]}`,
  ];
  if (opts.reply) {
    lines.push('Режим: ответ');
  }
  if (opts.action === 'suggest' && opts.tone) {
    lines.push(`Тон: ${TONE_LABEL[opts.tone]}`);
  }
  if (opts.reply && opts.variant && opts.variant > 0) {
    lines.push(`Вариант: ${opts.variant}`);
  }
  const previous = opts.previous?.trim() ?? '';
  if (opts.reply && previous) {
    lines.push('', 'Текущий ответ, его не повторять:', previous);
  }
  lines.push('', opts.reply ? 'Отзывы:' : 'Текст:', opts.text);
  return lines.join('\n');
}

/**
 * Run `agent --print --mode ask` in a visible terminal and return the answer text.
 * Same flags as syn3 `runScenarioAsk`. Closing the terminal kills the process.
 */
export async function runTextAsk(opts: {
  cwd: string;
  prompt: string;
  model?: string;
}): Promise<TextAskResult> {
  const resolved = await resolveAgentBin();
  if (!resolved) {
    return { ok: false, message: 'Не найден Cursor Agent CLI (agent / cursor agent)' };
  }
  const prompt = opts.prompt;
  const args = [
    ...resolved.prefix,
    '--print',
    '--trust',
    '--force',
    '--mode',
    'ask',
    '--output-format',
    'stream-json',
    '--stream-partial-output',
    '--workspace',
    opts.cwd,
  ];
  if (opts.model && opts.model.trim()) {
    args.push('--model', opts.model.trim());
  }
  args.push(prompt);

  const writeEmitter = new vscode.EventEmitter<string>();
  let closed = false;
  let child: ChildProcess | undefined;
  const started = Date.now();
  const pty: vscode.Pseudoterminal = {
    onDidWrite: writeEmitter.event,
    open: () => {
      writeEmitter.fire(
        `$ ${resolved.bin} ${args.filter((arg) => arg !== prompt).join(' ')} «prompt»\r\n\r\n`,
      );
      writeEmitter.fire('агент запущен, шаги появятся ниже\r\n');
    },
    close: () => {
      closed = true;
      child?.kill();
    },
  };
  const term = vscode.window.createTerminal({ name: 'BetaFix Text', pty });
  term.show(true);

  return new Promise((resolve) => {
    const stream: AgentStream = {
      buf: '',
      deltas: '',
      plain: '',
      resultText: '',
      finalFlush: '',
      sawDelta: false,
      thinkingOpen: false,
      resultError: false,
    };
    let stderr = '';
    let settled = false;
    let lastEmit = Date.now();
    const emit = (text: string) => {
      lastEmit = Date.now();
      if (!closed) {
        writeEmitter.fire(text);
      }
    };
    const timer = setInterval(() => {
      if (closed || Date.now() - lastEmit < 20_000) {
        return;
      }
      emit(`… ждём модель, ${Math.round((Date.now() - started) / 1000)} с\r\n`);
    }, 5_000);
    child = spawn(resolved.bin, args, {
      cwd: opts.cwd,
      env: { ...process.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout?.on('data', (chunk: Buffer) => {
      takeStreamLines(stream, chunk.toString('utf8'), emit);
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      stderr += text;
      emit(text.replace(/\n/g, '\r\n'));
    });
    const report = (line: string, closeTerminal: boolean) => {
      emit(`\r\n${line}\r\n`);
      if (closeTerminal) {
        setTimeout(() => term.dispose(), 1200);
      }
    };
    const finish = (result: TextAskResult) => {
      if (settled) {
        return;
      }
      settled = true;
      clearInterval(timer);
      resolve(result);
    };
    child.on('error', (error) => {
      emit(`\r\n${error.message}\r\n`);
      finish({ ok: false, message: error.message });
    });
    child.on('close', (code) => {
      if (stream.buf.trim()) {
        emitStreamLine(stream, stream.buf, emit);
      }
      emit(`\r\n[exit ${code ?? '?'}]\r\n`);
      const answer = (stream.resultText || stream.finalFlush || stream.deltas || stream.plain).trim();
      if (answer && !stream.resultError && !closed && code === 0) {
        finish({ ok: true, answer, report });
        return;
      }
      const message = closed
        ? 'Правка отменена'
        : (stream.resultText || stderr || `agent exited with ${code}`).trim().slice(0, 400);
      emit(`\r\n${message}\r\n`);
      finish({ ok: false, message });
    });
  });
}

function probeBin(bin: string, args: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(bin, args, { stdio: 'ignore' });
    child.on('error', () => resolve(false));
    child.on('exit', () => resolve(true));
  });
}

async function resolveAgentBin(): Promise<{ bin: string; prefix: string[] } | undefined> {
  if (await probeBin('agent', ['--help'])) {
    return { bin: 'agent', prefix: [] };
  }
  if (await probeBin('cursor', ['agent', '--help'])) {
    return { bin: 'cursor', prefix: ['agent'] };
  }
  return undefined;
}

type AgentStream = {
  buf: string;
  deltas: string;
  plain: string;
  resultText: string;
  finalFlush: string;
  sawDelta: boolean;
  thinkingOpen: boolean;
  resultError: boolean;
};

const STOCK_REPLY = 'проверьте, пожалуйста, актуальную версию приложения.';

const FIELD_PREAMBLE =
  /(?:^|\n)[ \t]*(?:сначала\s+про\s*)?камрад\s*,?\s*текст\s+для\s+поля(?:\s+betafix)?\s*:[ \t]*/gi;

/** Drop agent narration and a stock closer the model adds on its own. */
export function cleanFieldAnswer(answer: string, source: string): string {
  let text = answer.replace(FIELD_PREAMBLE, '\n');
  if (!/^\s*камрад(?:\s|,|:|$)/i.test(source)) {
    text = text.replace(/^[ \t]*(?:сначала\s+про\s*)?камрад\s*,\s*/i, '');
  }
  if (!/текст\s+для\s+поля/i.test(source)) {
    text = text.replace(/^[ \t]*текст\s+для\s+поля(?:\s+betafix)?\s*:[ \t]*/i, '');
  }
  text = text.replace(/читаю\s+(?:skill|скилл)[^.!\n]*[.!]?\s*/gi, '');
  text = text.replace(/^(?:сначала\s+)?проверяю\s+в\s+коде[^.!\n]*[.!]?\s*/i, '');
  if (!source.toLowerCase().includes(STOCK_REPLY)) {
    text = text.replace(/проверьте,\s+пожалуйста,\s+актуальную\s+версию\s+приложения\s*[.!]?\s*/gi, '');
  }
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function assistantText(message: unknown): string {
  if (!message || typeof message !== 'object') {
    return '';
  }
  const content = (message as { content?: unknown }).content;
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .map((part) => {
      if (part && typeof part === 'object' && (part as { type?: string }).type === 'text') {
        return String((part as { text?: string }).text ?? '');
      }
      return '';
    })
    .join('');
}

function toolLabel(toolCall: Record<string, unknown>): string {
  const key = Object.keys(toolCall)[0];
  if (!key) {
    return 'шаг';
  }
  const raw = toolCall[key];
  const args =
    raw && typeof raw === 'object' ? ((raw as { args?: Record<string, unknown> }).args ?? {}) : {};
  const detail = ['command', 'cmd', 'path', 'pattern', 'glob_pattern', 'query']
    .map((name) => args[name])
    .find((value) => typeof value === 'string' && value.trim());
  const name = key.replace(/ToolCall$/, '');
  const short = typeof detail === 'string' ? detail.replace(/\s+/g, ' ').trim().slice(0, 140) : '';
  return short ? `${name}: ${short}` : name;
}

function takeStreamLines(state: AgentStream, chunk: string, emit: (text: string) => void): void {
  state.buf += chunk;
  let nl = state.buf.indexOf('\n');
  while (nl >= 0) {
    const line = state.buf.slice(0, nl).replace(/\r$/, '');
    state.buf = state.buf.slice(nl + 1);
    if (line.trim()) {
      emitStreamLine(state, line, emit);
    }
    nl = state.buf.indexOf('\n');
  }
}

function closeThinking(state: AgentStream, emit: (text: string) => void): void {
  if (!state.thinkingOpen) {
    return;
  }
  state.thinkingOpen = false;
  emit('\r\n');
}

function emitStreamLine(state: AgentStream, line: string, emit: (text: string) => void): void {
  let event: Record<string, unknown>;
  try {
    event = JSON.parse(line) as Record<string, unknown>;
  } catch {
    state.plain += `${line}\n`;
    emit(`${line}\r\n`);
    return;
  }
  if (typeof event.type !== 'string') {
    state.plain += `${line}\n`;
    emit(`${line}\r\n`);
    return;
  }
  if (event.type === 'system' && event.subtype === 'init') {
    closeThinking(state, emit);
    const model = typeof event.model === 'string' ? event.model : '';
    emit(model ? `модель: ${model}\r\n` : 'сессия начата\r\n');
    return;
  }
  if (event.type === 'thinking') {
    return;
  }
  if (event.type === 'tool_call' && event.tool_call && typeof event.tool_call === 'object') {
    closeThinking(state, emit);
    const label = toolLabel(event.tool_call as Record<string, unknown>);
    if (event.subtype === 'started') {
      emit(`→ ${label}\r\n`);
    } else if (event.subtype === 'completed') {
      emit(`← ${label}\r\n`);
    }
    return;
  }
  if (event.type === 'assistant') {
    closeThinking(state, emit);
    const hasTs = event.timestamp_ms != null;
    const hasModel = event.model_call_id != null;
    const text = assistantText(event.message);
    if (hasTs && !hasModel) {
      state.sawDelta = true;
      state.deltas += text;
      if (text) {
        emit(text.replace(/\n/g, '\r\n'));
      }
    } else if (!hasTs && !hasModel && text.trim()) {
      state.finalFlush = text;
      if (!state.sawDelta) {
        state.deltas += `${state.deltas ? '\n' : ''}${text}`;
        emit(`\r\n${text.replace(/\n/g, '\r\n')}\r\n`);
      }
    }
    return;
  }
  if (event.type === 'result') {
    closeThinking(state, emit);
    if (typeof event.result === 'string') {
      state.resultText = event.result;
    }
    if (event.is_error === true) {
      state.resultError = true;
      if (typeof event.result === 'string' && event.result.trim()) {
        emit(`\r\n${event.result.replace(/\n/g, '\r\n')}\r\n`);
      }
    }
  }
}
