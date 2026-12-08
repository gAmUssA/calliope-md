import * as vscode from 'vscode';
import { getParsedDocument } from '../parser/parseCache';
import { getConfig } from '../config';
import { isDecorationEnabled } from '../decorations/decorationManager';
import { getLogger } from '../log';

let changes: vscode.EventEmitter<void> | undefined;

export function refreshCalloutFolding(): void {
  changes?.fire();
}

function enabled(): boolean {
  const config = getConfig();
  return config.enabled && config.renderBlockquotes && config.renderCallouts && isDecorationEnabled();
}

export class CalloutFoldingProvider implements vscode.FoldingRangeProvider {
  readonly onDidChangeFoldingRanges = changes?.event;

  provideFoldingRanges(document: vscode.TextDocument): vscode.FoldingRange[] {
    if (!enabled()) return [];
    return getParsedDocument(document).blockquotes
      .filter(block => block.callout && block.range.end.line > block.range.start.line)
      .map(block => new vscode.FoldingRange(block.range.start.line - 1, block.range.end.line - 1));
  }
}

export function registerCalloutFolding(context: vscode.ExtensionContext): void {
  const initialized = new Set<string>();
  const pending = new Set<string>();
  changes = new vscode.EventEmitter<void>();
  context.subscriptions.push(
    changes,
    { dispose: () => { changes = undefined; } },
    vscode.workspace.onDidChangeConfiguration(() => refreshCalloutFolding()),
    vscode.languages.registerFoldingRangeProvider({ language: 'markdown' }, new CalloutFoldingProvider())
  );

  const initialize = async (editor: vscode.TextEditor | undefined) => {
    if (!editor || editor.document.languageId !== 'markdown') return;
    const document = editor.document;
    const key = document.uri.toString();
    const editorConfig = vscode.workspace.getConfiguration('editor', document.uri);
    if (initialized.has(key) || pending.has(key) || !enabled() ||
      !editorConfig.get('folding', true) || editorConfig.get('foldingStrategy') === 'indentation') return;
    pending.add(key);
    try {
      const version = document.version;
      const ranges = await vscode.commands.executeCommand<vscode.FoldingRange[]>('vscode.executeFoldingRangeProvider', document.uri);
      if (vscode.window.activeTextEditor !== editor || document.version !== version || !enabled()) return;
      const selectionLines = getParsedDocument(document).blockquotes.filter(block => {
        const start = block.range.start.line - 1;
        const end = block.range.end.line - 1;
        // Folding a selected body would move the caret; leave that callout open.
        const selectedBody = editor.selections.some(selection => selection.start.line <= end && selection.end.line > start);
        return block.callout?.collapsed && !selectedBody && ranges?.some(range => range.start === start && range.end === end);
      }).map(block => block.range.start.line - 1);
      if (selectionLines.length) await vscode.commands.executeCommand('editor.fold', { levels: 1, selectionLines });
      initialized.add(key);
    } finally {
      pending.delete(key);
    }
  };

  const schedule = (editor: vscode.TextEditor | undefined) => {
    // outer-boundary-process-contract: VS Code ignores promises from event callbacks.
    // Log command rejection in Output; propagation would leave an unobserved promise.
    void initialize(editor).catch((error: unknown) => getLogger().error(
      `Callout folding failed for ${editor?.document.uri.toString()}: ${String(error)}. Reopen the editor to retry.`
    ));
  };
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(schedule));
  schedule(vscode.window.activeTextEditor);
}
