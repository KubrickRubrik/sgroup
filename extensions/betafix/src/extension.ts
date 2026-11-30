import * as vscode from 'vscode';
import { BetaColumn } from './column';

export function activate(context: vscode.ExtensionContext): void {
  const column = new BetaColumn(context.extensionUri, context.secrets);
  context.subscriptions.push(
    vscode.window.registerWebviewPanelSerializer(BetaColumn.viewType, column),
    vscode.commands.registerCommand('betafix.init', () => {
      void column.open();
    }),
    column,
  );
  // Старый пакет easybusy.beta-fixes тоже регистрирует beta.panel.
  // Повторная регистрация бросает исключение и гасит весь activate, панель остаётся старой.
  try {
    context.subscriptions.push(vscode.window.registerWebviewPanelSerializer('beta.panel', column));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`BetaFix: beta.panel уже занят (${message}). Сними easybusy.beta-fixes и перезагрузи окно.`);
  }
}

export function deactivate(): void {}
