import * as crypto from 'crypto';
import * as vscode from 'vscode';

/** Color picker for the release-fix bubbles. Kept off the page until the next tuning pass. */
export class CloudPalettePanel implements vscode.Disposable {
  private panel?: vscode.WebviewPanel;

  constructor(private readonly extensionUri: vscode.Uri) {}

  open(): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
      return;
    }
    const panel = vscode.window.createWebviewPanel(
      'betafix.cloudPalette',
      'Палитра облаков',
      vscode.ViewColumn.Active,
      { enableScripts: true, retainContextWhenHidden: true },
    );
    panel.iconPath = vscode.Uri.joinPath(this.extensionUri, 'media', 'icons', 'settings-6-fill.svg');
    this.panel = panel;
    panel.onDidDispose(() => {
      this.panel = undefined;
    });
    panel.webview.html = html();
  }

  dispose(): void {
    this.panel?.dispose();
    this.panel = undefined;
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
  <title>Палитра облаков</title>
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
    main { margin: 0 auto; max-width: 720px; padding: 16px 16px 32px; }
    p { margin: 0 0 12px; color: var(--vscode-descriptionForeground); }
    .cloud-palette { display: flex; flex-direction: column; gap: 8px; }
    .cloud-palette-row { align-items: center; display: flex; flex-wrap: wrap; gap: 8px 10px; }
    .cloud-palette-name { color: var(--vscode-descriptionForeground); font-size: 11px; width: 28px; }
    .cloud-field {
      align-items: center;
      color: var(--vscode-descriptionForeground);
      display: inline-flex;
      font-size: 11px;
      gap: 4px;
    }
    .cloud-field input[type='color'] {
      background: transparent;
      border: 1px solid color-mix(in srgb, var(--vscode-foreground) 28%, transparent);
      border-radius: 4px;
      cursor: pointer;
      height: 18px;
      padding: 0;
      width: 28px;
    }
    .cloud-hex {
      background: var(--vscode-input-background);
      border: 1px solid var(--vscode-input-border, transparent);
      border-radius: 2px;
      color: var(--vscode-input-foreground);
      font-family: var(--vscode-editor-font-family, ui-monospace, monospace);
      font-size: 11px;
      height: 18px;
      padding: 0 4px;
      width: 78px;
    }
    .cloud-field-mix input[type='range'] { accent-color: var(--vscode-foreground); width: 72px; }
    .cloud-field-mix span { font-variant-numeric: tabular-nums; min-width: 22px; }
    #cloud-palette-reset {
      background: transparent;
      border: 1px solid color-mix(in srgb, var(--vscode-descriptionForeground) 42%, transparent);
      border-radius: 4px;
      color: var(--vscode-foreground);
      cursor: pointer;
      font: inherit;
      font-size: 11px;
      height: 22px;
      margin-left: auto;
      padding: 0 8px;
    }
    #cloud-palette-reset:hover { background: var(--vscode-toolbar-hoverBackground, var(--vscode-list-hoverBackground)); }
    .preview { margin-top: 18px; }
    .preview-name { color: var(--vscode-descriptionForeground); font-size: 11px; margin-bottom: 6px; }
    .release-dialog, .release-reply {
      box-sizing: border-box;
      width: 300px;
      border: 1px solid transparent;
      padding: 8px 10px;
      line-height: 1.35;
    }
    .release-dialog {
      border-color: color-mix(in srgb, color-mix(in srgb, var(--thread, #8b9396) var(--cloud-dialog-border-mix, 28%), var(--cloud-dialog-border, #9aa3a6)) var(--cloud-dialog-border-alpha, 100%), transparent);
      border-radius: 6px 16px 16px 16px;
      background: color-mix(in srgb, color-mix(in srgb, var(--thread, #8b9396) var(--cloud-dialog-bg-mix, 20%), var(--cloud-dialog-bg, #2a3140)) var(--cloud-dialog-bg-alpha, 100%), transparent);
      padding: 10px 12px;
    }
    .release-reply {
      margin-top: 8px;
      margin-left: 80px;
      border-color: color-mix(in srgb, var(--cloud-reply-border, #8b9396) var(--cloud-reply-border-alpha, 100%), transparent);
      border-radius: 14px 14px 4px 14px;
      background: color-mix(in srgb, var(--cloud-reply-bg, #242a35) var(--cloud-reply-bg-alpha, 100%), transparent);
    }
  </style>
</head>
<body>
  <div id="bar" class="bf-overlay" hidden><div id="thumb" class="bf-overlay-thumb"></div></div>
  <main>
    <p>Подбор цветов облаков. На странице «Релизный фикс» сейчас стоят зафиксированные цвета, это окно их не меняет.</p>
    <div id="cloud-palette" class="cloud-palette">
      <div class="cloud-palette-row">
        <span class="cloud-palette-name">Верх</span>
        <label class="cloud-field" title="Фон верхнего облака">фон
          <input id="cloud-dialog-bg" type="color" value="#2a3140" />
          <input id="cloud-dialog-bg-hex" class="cloud-hex" type="text" spellcheck="false" autocomplete="off" value="#2a3140ff" aria-label="HEX фона верхнего облака" />
        </label>
        <label class="cloud-field cloud-field-mix" title="Прозрачность фона верхнего облака. 0 — прозрачный, 100 — плотный.">альфа
          <input id="cloud-dialog-bg-alpha" type="range" min="0" max="100" step="1" value="100" />
          <span id="cloud-dialog-bg-alpha-value">100</span>
        </label>
        <label class="cloud-field cloud-field-mix" title="Сколько цвета категории — ошибка или идея — смешивается в фон верхнего облака">оттенок
          <input id="cloud-dialog-bg-mix" type="range" min="0" max="60" step="1" value="20" />
        </label>
        <label class="cloud-field" title="Бордер верхнего облака">бордер
          <input id="cloud-dialog-border" type="color" value="#9aa3a6" />
          <input id="cloud-dialog-border-hex" class="cloud-hex" type="text" spellcheck="false" autocomplete="off" value="#9aa3a6ff" aria-label="HEX бордера верхнего облака" />
        </label>
        <label class="cloud-field cloud-field-mix" title="Прозрачность рамки верхнего облака. 0 — прозрачная, 100 — плотная.">альфа
          <input id="cloud-dialog-border-alpha" type="range" min="0" max="100" step="1" value="100" />
          <span id="cloud-dialog-border-alpha-value">100</span>
        </label>
        <label class="cloud-field cloud-field-mix" title="Сколько цвета категории смешивается в рамку верхнего облака">оттенок
          <input id="cloud-dialog-border-mix" type="range" min="0" max="80" step="1" value="28" />
        </label>
      </div>
      <div class="cloud-palette-row">
        <span class="cloud-palette-name">Низ</span>
        <label class="cloud-field" title="Фон нижнего облака">фон
          <input id="cloud-reply-bg" type="color" value="#242a35" />
          <input id="cloud-reply-bg-hex" class="cloud-hex" type="text" spellcheck="false" autocomplete="off" value="#242a35ff" aria-label="HEX фона нижнего облака" />
        </label>
        <label class="cloud-field cloud-field-mix" title="Прозрачность фона нижнего облака. 0 — прозрачный, 100 — плотный.">альфа
          <input id="cloud-reply-bg-alpha" type="range" min="0" max="100" step="1" value="100" />
          <span id="cloud-reply-bg-alpha-value">100</span>
        </label>
        <label class="cloud-field" title="Бордер нижнего облака">бордер
          <input id="cloud-reply-border" type="color" value="#8b9396" />
          <input id="cloud-reply-border-hex" class="cloud-hex" type="text" spellcheck="false" autocomplete="off" value="#8b9396ff" aria-label="HEX бордера нижнего облака" />
        </label>
        <label class="cloud-field cloud-field-mix" title="Прозрачность рамки нижнего облака. 0 — прозрачная, 100 — плотная.">альфа
          <input id="cloud-reply-border-alpha" type="range" min="0" max="100" step="1" value="100" />
          <span id="cloud-reply-border-alpha-value">100</span>
        </label>
        <button id="cloud-palette-reset" type="button">Сброс</button>
      </div>
    </div>
    <div class="preview" style="--thread:#f2554a">
      <div class="preview-name">Ошибка</div>
      <div class="release-dialog">Верхнее облако</div>
      <div class="release-reply">Нижнее облако</div>
    </div>
    <div class="preview" style="--thread:#37beb0">
      <div class="preview-name">Предложение</div>
      <div class="release-dialog">Верхнее облако</div>
      <div class="release-reply">Нижнее облако</div>
    </div>
  </main>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const scroll = document.scrollingElement || document.documentElement;
    const bar = document.getElementById('bar');
    const thumb = document.getElementById('thumb');
    scroll.classList.add('bf-thin');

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

    const CLOUD_DEFAULTS = {
      dialogBg: '#2a3140',
      dialogBgAlpha: 100,
      dialogBgMix: 20,
      dialogBorder: '#9aa3a6',
      dialogBorderAlpha: 100,
      dialogBorderMix: 28,
      replyBg: '#242a35',
      replyBgAlpha: 100,
      replyBorder: '#8b9396',
      replyBorderAlpha: 100,
    };
    const cloudInputs = {
      dialogBg: document.getElementById('cloud-dialog-bg'),
      dialogBgAlpha: document.getElementById('cloud-dialog-bg-alpha'),
      dialogBgMix: document.getElementById('cloud-dialog-bg-mix'),
      dialogBorder: document.getElementById('cloud-dialog-border'),
      dialogBorderAlpha: document.getElementById('cloud-dialog-border-alpha'),
      dialogBorderMix: document.getElementById('cloud-dialog-border-mix'),
      replyBg: document.getElementById('cloud-reply-bg'),
      replyBgAlpha: document.getElementById('cloud-reply-bg-alpha'),
      replyBorder: document.getElementById('cloud-reply-border'),
      replyBorderAlpha: document.getElementById('cloud-reply-border-alpha'),
    };
    const cloudAlphaReadout = {
      dialogBgAlpha: document.getElementById('cloud-dialog-bg-alpha-value'),
      dialogBorderAlpha: document.getElementById('cloud-dialog-border-alpha-value'),
      replyBgAlpha: document.getElementById('cloud-reply-bg-alpha-value'),
      replyBorderAlpha: document.getElementById('cloud-reply-border-alpha-value'),
    };
    const cloudHexInputs = {
      dialogBg: document.getElementById('cloud-dialog-bg-hex'),
      dialogBorder: document.getElementById('cloud-dialog-border-hex'),
      replyBg: document.getElementById('cloud-reply-bg-hex'),
      replyBorder: document.getElementById('cloud-reply-border-hex'),
    };
    const cloudReset = document.getElementById('cloud-palette-reset');

    function cloudHex(value, fallback) {
      return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : fallback;
    }

    function formatCloudHex(rgb, alpha) {
      const byte = Math.round(Math.min(100, Math.max(0, alpha)) / 100 * 255);
      return rgb + byte.toString(16).padStart(2, '0');
    }

    function parseCloudHex(raw) {
      const text = String(raw || '').trim().replace(/^#/, '');
      if (/^[0-9a-fA-F]{3}$/.test(text)) {
        return { hex: '#' + text.split('').map((ch) => ch + ch).join('').toLowerCase(), alpha: null };
      }
      if (/^[0-9a-fA-F]{6}$/.test(text)) {
        return { hex: '#' + text.toLowerCase(), alpha: null };
      }
      if (/^[0-9a-fA-F]{8}$/.test(text)) {
        return {
          hex: '#' + text.slice(0, 6).toLowerCase(),
          alpha: Math.round(parseInt(text.slice(6, 8), 16) / 255 * 100),
        };
      }
      return null;
    }

    function cloudMix(value, fallback, max) {
      const number = Number(value);
      if (!Number.isFinite(number)) {
        return fallback;
      }
      return Math.min(max, Math.max(0, Math.round(number)));
    }

    function readCloudPalette() {
      const state = vscode.getState() || {};
      const saved = state.cloudPalette || {};
      return {
        dialogBg: cloudHex(saved.dialogBg, CLOUD_DEFAULTS.dialogBg),
        dialogBgAlpha: cloudMix(saved.dialogBgAlpha, CLOUD_DEFAULTS.dialogBgAlpha, 100),
        dialogBgMix: cloudMix(saved.dialogBgMix, CLOUD_DEFAULTS.dialogBgMix, 60),
        dialogBorder: cloudHex(saved.dialogBorder, CLOUD_DEFAULTS.dialogBorder),
        dialogBorderAlpha: cloudMix(saved.dialogBorderAlpha, CLOUD_DEFAULTS.dialogBorderAlpha, 100),
        dialogBorderMix: cloudMix(saved.dialogBorderMix, CLOUD_DEFAULTS.dialogBorderMix, 80),
        replyBg: cloudHex(saved.replyBg, CLOUD_DEFAULTS.replyBg),
        replyBgAlpha: cloudMix(saved.replyBgAlpha, CLOUD_DEFAULTS.replyBgAlpha, 100),
        replyBorder: cloudHex(saved.replyBorder, CLOUD_DEFAULTS.replyBorder),
        replyBorderAlpha: cloudMix(saved.replyBorderAlpha, CLOUD_DEFAULTS.replyBorderAlpha, 100),
      };
    }

    function paletteFromInputs() {
      return {
        dialogBg: cloudHex(cloudInputs.dialogBg.value, CLOUD_DEFAULTS.dialogBg),
        dialogBgAlpha: cloudMix(cloudInputs.dialogBgAlpha.value, CLOUD_DEFAULTS.dialogBgAlpha, 100),
        dialogBgMix: cloudMix(cloudInputs.dialogBgMix.value, CLOUD_DEFAULTS.dialogBgMix, 60),
        dialogBorder: cloudHex(cloudInputs.dialogBorder.value, CLOUD_DEFAULTS.dialogBorder),
        dialogBorderAlpha: cloudMix(cloudInputs.dialogBorderAlpha.value, CLOUD_DEFAULTS.dialogBorderAlpha, 100),
        dialogBorderMix: cloudMix(cloudInputs.dialogBorderMix.value, CLOUD_DEFAULTS.dialogBorderMix, 80),
        replyBg: cloudHex(cloudInputs.replyBg.value, CLOUD_DEFAULTS.replyBg),
        replyBgAlpha: cloudMix(cloudInputs.replyBgAlpha.value, CLOUD_DEFAULTS.replyBgAlpha, 100),
        replyBorder: cloudHex(cloudInputs.replyBorder.value, CLOUD_DEFAULTS.replyBorder),
        replyBorderAlpha: cloudMix(cloudInputs.replyBorderAlpha.value, CLOUD_DEFAULTS.replyBorderAlpha, 100),
      };
    }

    function applyCloudPalette(palette, persist) {
      const root = document.documentElement;
      root.style.setProperty('--cloud-dialog-bg', palette.dialogBg);
      root.style.setProperty('--cloud-dialog-bg-alpha', palette.dialogBgAlpha + '%');
      root.style.setProperty('--cloud-dialog-bg-mix', palette.dialogBgMix + '%');
      root.style.setProperty('--cloud-dialog-border', palette.dialogBorder);
      root.style.setProperty('--cloud-dialog-border-alpha', palette.dialogBorderAlpha + '%');
      root.style.setProperty('--cloud-dialog-border-mix', palette.dialogBorderMix + '%');
      root.style.setProperty('--cloud-reply-bg', palette.replyBg);
      root.style.setProperty('--cloud-reply-bg-alpha', palette.replyBgAlpha + '%');
      root.style.setProperty('--cloud-reply-border', palette.replyBorder);
      root.style.setProperty('--cloud-reply-border-alpha', palette.replyBorderAlpha + '%');
      cloudInputs.dialogBg.value = palette.dialogBg;
      cloudInputs.dialogBgAlpha.value = String(palette.dialogBgAlpha);
      cloudInputs.dialogBgMix.value = String(palette.dialogBgMix);
      cloudInputs.dialogBorder.value = palette.dialogBorder;
      cloudInputs.dialogBorderAlpha.value = String(palette.dialogBorderAlpha);
      cloudInputs.dialogBorderMix.value = String(palette.dialogBorderMix);
      cloudInputs.replyBg.value = palette.replyBg;
      cloudInputs.replyBgAlpha.value = String(palette.replyBgAlpha);
      cloudInputs.replyBorder.value = palette.replyBorder;
      cloudInputs.replyBorderAlpha.value = String(palette.replyBorderAlpha);
      Object.keys(cloudAlphaReadout).forEach((key) => {
        cloudAlphaReadout[key].textContent = String(palette[key]);
      });
      Object.keys(cloudHexInputs).forEach((key) => {
        const field = cloudHexInputs[key];
        if (document.activeElement === field) {
          return;
        }
        field.value = formatCloudHex(palette[key], palette[key + 'Alpha']);
      });
      if (persist) {
        const state = vscode.getState() || {};
        vscode.setState(Object.assign({}, state, { cloudPalette: palette }));
      }
      updateBar();
    }

    Object.keys(cloudInputs).forEach((key) => {
      cloudInputs[key].addEventListener('input', () => {
        applyCloudPalette(paletteFromInputs(), true);
      });
    });
    Object.keys(cloudHexInputs).forEach((key) => {
      const field = cloudHexInputs[key];
      field.addEventListener('input', () => {
        const parsed = parseCloudHex(field.value);
        if (!parsed) {
          return;
        }
        cloudInputs[key].value = parsed.hex;
        if (parsed.alpha !== null) {
          cloudInputs[key + 'Alpha'].value = String(parsed.alpha);
        }
        applyCloudPalette(paletteFromInputs(), true);
      });
      field.addEventListener('blur', () => {
        const palette = paletteFromInputs();
        field.value = formatCloudHex(palette[key], palette[key + 'Alpha']);
      });
    });
    cloudReset.addEventListener('click', () => {
      applyCloudPalette(CLOUD_DEFAULTS, true);
    });
    applyCloudPalette(readCloudPalette(), false);
    scroll.addEventListener('scroll', updateBar);
    window.addEventListener('resize', updateBar);
  </script>
</body>
</html>`;
}
