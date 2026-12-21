import * as vscode from 'vscode';
import { getParsedDocument } from '../parser/parseCache';
import { getConfig } from '../config';
import {
  DecorationTypes,
  createDecorationTypes,
  disposeDecorationTypes,
} from './decorationTypes';
import { createHeaderDecorations, applyHeaderDecorations } from './elements/headers';
import { createEmphasisDecorations, applyEmphasisDecorations } from './elements/emphasis';
import { createTaskListDecorations, applyTaskListDecorations } from './elements/taskLists';
import { createCodeDecorations, applyCodeDecorations } from './elements/code';
import { createLinkDecorations, applyLinkDecorations } from './elements/links';
import { createBlockquoteDecorations, applyBlockquoteDecorations } from './elements/blockquotes';
import { createHorizontalRuleDecorations, applyHorizontalRuleDecorations } from './elements/horizontalRules';
import { createCodeBlockDecorations, applyCodeBlockDecorations } from './elements/codeBlocks';
import { createImageDecorations, applyImageDecorations } from './elements/images';
import { createListDecorations, applyListDecorations } from './elements/lists';
import { createMetadataDecorations, applyMetadataDecorations } from './elements/metadata';
import { createTableDecorations, applyTableDecorations, clearTableDecorations } from './elements/tables';

let decorationTypes: DecorationTypes | undefined;

const updateTimeouts = new Map<string, { timer: NodeJS.Timeout; started: number }>();
const viewportTimeouts = new Map<vscode.TextEditor, NodeJS.Timeout>();
const DEBOUNCE_MS = 150;
const MAX_WAIT_MS = 600;
const VIEWPORT_DELAY_MS = 12;
const BUFFER_LINES = 200;
const PREFETCH_LINES = 50;
let isEnabled = true;
let bufferedEditors = new WeakMap<vscode.TextEditor, {
  document: vscode.TextDocument;
  version: number;
  ranges: vscode.Range[];
}>();

export function initializeDecorations(): DecorationTypes {
  const config = getConfig();
  decorationTypes = createDecorationTypes(config.ghostOpacity);
  isEnabled = config.enabled;
  return decorationTypes;
}

export function getDecorationTypes(): DecorationTypes | undefined {
  return decorationTypes;
}

export function disposeDecorations(): void {
  if (decorationTypes) {
    disposeDecorationTypes(decorationTypes);
    decorationTypes = undefined;
  }
  for (const { timer } of updateTimeouts.values()) {
    clearTimeout(timer);
  }
  updateTimeouts.clear();
  for (const timer of viewportTimeouts.values()) clearTimeout(timer);
  viewportTimeouts.clear();
  bufferedEditors = new WeakMap();
}

export function toggleEnabled(): boolean {
  isEnabled = !isEnabled;
  return isEnabled;
}

export function setEnabled(enabled: boolean): void {
  isEnabled = enabled;
}

export function isDecorationEnabled(): boolean {
  return isEnabled;
}

/**
 * Triggers a debounced decoration update.
 */
export function triggerUpdateDecorations(editor: vscode.TextEditor): void {
  scheduleUpdate(editor.document.uri.toString(), editor);
}

export function triggerUpdateDecorationsForDocument(document: vscode.TextDocument): void {
  scheduleUpdate(document.uri.toString());
}

function scheduleUpdate(uri: string, fallback?: vscode.TextEditor): void {
  const pending = updateTimeouts.get(uri);
  if (pending) clearTimeout(pending.timer);
  // Continuous typing must still refresh hidden markers in every split.
  const now = performance.now();
  const started = pending?.started ?? now;
  const delay = Math.min(DEBOUNCE_MS, Math.max(0, MAX_WAIT_MS - (now - started)));
  const timer = setTimeout(() => {
    updateTimeouts.delete(uri);
    updateEditorsForDocument(uri, fallback);
  }, delay);
  updateTimeouts.set(uri, { timer, started });
}

/**
 * Applies decorations to every visible editor showing `uri`. `fallback` covers
 * the case where the editor is not in `visibleTextEditors` yet, which happens
 * on the very first update after activation.
 */
function updateEditorsForDocument(uri: string, fallback?: vscode.TextEditor): void {
  let updated = false;

  for (const editor of vscode.window.visibleTextEditors) {
    if (editor.document.uri.toString() === uri) {
      updateDecorations(editor);
      updated = true;
    }
  }

  if (!updated && fallback) {
    updateDecorations(fallback);
  }
}

/**
 * Cancels any pending update for a document and forgets its timer. Called when
 * a document closes so timers do not fire against editors that are gone.
 */
export function cancelUpdatesForDocument(uri: string): void {
  const pending = updateTimeouts.get(uri);
  if (pending) clearTimeout(pending.timer);
  updateTimeouts.delete(uri);
  for (const editor of viewportTimeouts.keys()) {
    if (editor.document.uri.toString() === uri) cancelViewportUpdate(editor);
  }
}

function cancelViewportUpdate(editor: vscode.TextEditor): void {
  const timer = viewportTimeouts.get(editor);
  if (timer) clearTimeout(timer);
  viewportTimeouts.delete(editor);
}

export function updateDecorationsForSelection(editor: vscode.TextEditor): void {
  const buffered = bufferedEditors.get(editor);
  // Typing also moves the selection. Let the pending edit refresh every pane.
  if (updateTimeouts.has(editor.document.uri.toString()) &&
      buffered?.document === editor.document && buffered.version !== editor.document.version) return;
  updateDecorationsImmediate(editor);
}

export function triggerUpdateDecorationsIfViewportChanged(editor: vscode.TextEditor): void {
  if (!editor.visibleRanges.length || viewportTimeouts.has(editor)) return;
  const document = editor.document;
  const buffered = bufferedEditors.get(editor);
  if (buffered?.document === document) {
    const pending = updateTimeouts.has(document.uri.toString());
    if ((buffered.version === document.version || pending) && editor.visibleRanges.every(visible => {
      const range = firstIntersecting(buffered.ranges, visible.start.line);
      if (!range) return false;
      const start = range.start.line === 0 ? 0 : range.start.line + PREFETCH_LINES;
      const end = range.end.line === document.lineCount - 1 ? range.end.line : range.end.line - PREFETCH_LINES;
      return visible.start.line >= start && visible.end.line <= end;
    })) return;
  }

  // Sample the latest viewport at a fixed deadline, even during continuous motion.
  viewportTimeouts.set(editor, setTimeout(() => {
    viewportTimeouts.delete(editor);
    if (editor.document === document && editor.visibleRanges.length &&
        vscode.window.visibleTextEditors.includes(editor)) updateDecorations(editor);
  }, VIEWPORT_DELAY_MS));
}

export function updateDecorationsImmediate(editor: vscode.TextEditor): void {
  updateDecorations(editor);
}

/**
 * Main decoration update function.
 */
function updateDecorations(editor: vscode.TextEditor): void {
  cancelViewportUpdate(editor);
  if (!decorationTypes) {
    return;
  }

  if (!isEnabled || editor.document.languageId !== 'markdown') {
    clearAllDecorations(editor);
    bufferedEditors.delete(editor);
    return;
  }

  const config = getConfig();
  const ranges = bufferedRanges(editor);

  // Get parsed document (from cache if available)
  const parsed = getParsedDocument(editor.document);

  // Collect all syntax decorations to combine them
  const allSyntaxHidden: vscode.DecorationOptions[] = [];
  const allSyntaxGhost: vscode.DecorationOptions[] = [];

  // Headers
  if (config.renderHeaders) {
    const headerDecos = createHeaderDecorations(
      filterByVisibleRange(parsed.headers, ranges),
      editor
    );
    applyHeaderDecorations(editor, decorationTypes, headerDecos);
    allSyntaxHidden.push(...headerDecos.syntaxHidden);
    allSyntaxGhost.push(...headerDecos.syntaxGhost);
  } else {
    clearHeaderDecorations(editor);
  }

  // Emphasis
  if (config.renderEmphasis) {
    const emphasisDecos = createEmphasisDecorations(
      filterByVisibleRange(parsed.emphasis, ranges),
      editor
    );
    applyEmphasisDecorations(editor, decorationTypes, emphasisDecos);
    allSyntaxHidden.push(...emphasisDecos.syntaxHidden);
    allSyntaxGhost.push(...emphasisDecos.syntaxGhost);
  } else {
    clearEmphasisDecorations(editor);
  }

  // Task Lists
  if (config.renderTaskLists) {
    const taskDecos = createTaskListDecorations(
      filterByVisibleRange(parsed.taskLists, ranges),
      editor
    );
    applyTaskListDecorations(editor, decorationTypes, taskDecos);
    allSyntaxHidden.push(...taskDecos.syntaxHidden);
    allSyntaxGhost.push(...taskDecos.syntaxGhost);
  } else {
    clearTaskListDecorations(editor);
  }

  // Inline Code
  if (config.renderInlineCode) {
    const codeDecos = createCodeDecorations(
      filterByVisibleRange(parsed.inlineCodes, ranges),
      editor
    );
    applyCodeDecorations(editor, decorationTypes, codeDecos);
    allSyntaxHidden.push(...codeDecos.syntaxHidden);
    allSyntaxGhost.push(...codeDecos.syntaxGhost);
  } else {
    clearCodeDecorations(editor);
  }

  // Links
  if (config.renderLinks) {
    const linkDecos = createLinkDecorations(
      filterByVisibleRange(parsed.links, ranges),
      editor
    );
    applyLinkDecorations(editor, decorationTypes, linkDecos);
    allSyntaxHidden.push(...linkDecos.syntaxHidden);
    allSyntaxGhost.push(...linkDecos.syntaxGhost);
  } else {
    clearLinkDecorations(editor);
  }

  // Blockquotes
  if (config.renderBlockquotes) {
    const blockquoteDecos = createBlockquoteDecorations(
      filterByVisibleRange(parsed.blockquotes, ranges),
      editor,
      config.italicBlockquotes,
      config.renderCallouts
    );
    applyBlockquoteDecorations(editor, decorationTypes, blockquoteDecos);
    allSyntaxHidden.push(...blockquoteDecos.syntaxHidden);
    allSyntaxGhost.push(...blockquoteDecos.syntaxGhost);
  } else {
    clearBlockquoteDecorations(editor);
  }

  // Horizontal Rules
  if (config.renderHorizontalRules) {
    const hrDecos = createHorizontalRuleDecorations(
      filterByVisibleRange(parsed.horizontalRules, ranges),
      editor
    );
    applyHorizontalRuleDecorations(editor, decorationTypes, hrDecos);
    allSyntaxHidden.push(...hrDecos.syntaxHidden);
    allSyntaxGhost.push(...hrDecos.syntaxGhost);
  } else {
    clearHorizontalRuleDecorations(editor);
  }

  // Fenced Code Blocks
  if (config.renderCodeBlocks) {
    const codeBlockDecos = createCodeBlockDecorations(
      filterByVisibleRange(parsed.fencedCodes, ranges),
      editor
    );
    applyCodeBlockDecorations(editor, decorationTypes, codeBlockDecos);
    allSyntaxGhost.push(...codeBlockDecos.syntaxGhost);
  } else {
    clearCodeBlockDecorations(editor);
  }

  // Images
  if (config.renderImages) {
    const imageDecos = createImageDecorations(
      filterByVisibleRange(parsed.images, ranges),
      editor
    );
    applyImageDecorations(editor, decorationTypes, imageDecos);
    allSyntaxHidden.push(...imageDecos.syntaxHidden);
    allSyntaxGhost.push(...imageDecos.syntaxGhost);
  } else {
    clearImageDecorations(editor);
  }

  // Lists
  if (config.renderLists) {
    const listDecos = createListDecorations(
      filterByVisibleRange(parsed.listItems, ranges),
      editor
    );
    applyListDecorations(editor, decorationTypes, listDecos);
    allSyntaxHidden.push(...listDecos.syntaxHidden);
    allSyntaxGhost.push(...listDecos.syntaxGhost);
  } else {
    clearListDecorations(editor);
  }

  // Tables
  if (config.renderTables && parsed.tables.length > 0) {
    try {
      const tableDecos = createTableDecorations(
        filterByVisibleRange(parsed.tables, ranges),
        editor,
        ranges
      );
      applyTableDecorations(editor, decorationTypes, tableDecos);
      // Tables use syntaxHidden for pipes/separator and syntaxGhost for dimmed hints
      allSyntaxHidden.push(...tableDecos.syntaxHidden);
      allSyntaxGhost.push(...tableDecos.syntaxGhost);
    } catch {
      // Safety: never let table errors crash the decoration pipeline
      clearTableDecorations(editor, decorationTypes);
    }
  } else {
    clearTableDecorations(editor, decorationTypes);
  }

  if (config.renderMetadata) {
    const metadataDecos = createMetadataDecorations(
      filterByVisibleRange(parsed.metadata, ranges),
      editor
    );
    applyMetadataDecorations(metadataDecos, editor, decorationTypes);
  } else {
    clearMetadataDecorations(editor);
  }

  // Apply combined syntax decorations
  editor.setDecorations(decorationTypes.syntaxHidden, allSyntaxHidden);
  editor.setDecorations(decorationTypes.syntaxGhost, allSyntaxGhost);

  // Record what we just decorated so scroll events can skip redundant rebuilds.
  bufferedEditors.set(editor, {
    document: editor.document,
    version: editor.document.version,
    ranges,
  });
}

function bufferedRanges(editor: vscode.TextEditor): vscode.Range[] {
  const last = editor.document.lineCount - 1;
  const ranges: vscode.Range[] = [];
  for (const visible of editor.visibleRanges) {
    let start = Math.max(0, visible.start.line - BUFFER_LINES);
    let end = Math.min(last, visible.end.line + BUFFER_LINES);
    const previous = ranges.at(-1);
    if (previous && start <= previous.end.line + 1) {
      start = previous.start.line;
      end = Math.max(previous.end.line, end);
      ranges.pop();
    }
    ranges.push(new vscode.Range(start, 0, end, Number.MAX_SAFE_INTEGER));
  }
  return ranges;
}

// Find the first buffer ending at or after the element starts, even across large folds.
function firstIntersecting(ranges: vscode.Range[], line: number): vscode.Range | undefined {
  let low = 0;
  let high = ranges.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (ranges[mid].end.line < line) low = mid + 1;
    else high = mid;
  }
  return ranges[low];
}

function filterByVisibleRange<T extends { range: { start: { line: number }; end: { line: number } } }>(
  elements: T[],
  ranges: vscode.Range[]
): T[] {
  return elements.filter(el => {
    const buffer = firstIntersecting(ranges, el.range.start.line - 1);
    return buffer && buffer.start.line <= el.range.end.line - 1;
  });
}

function clearAllDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;

  const emptyArray: vscode.DecorationOptions[] = [];

  // Phase 1 elements
  editor.setDecorations(decorationTypes.h1Content, emptyArray);
  editor.setDecorations(decorationTypes.h2Content, emptyArray);
  editor.setDecorations(decorationTypes.h3Content, emptyArray);
  editor.setDecorations(decorationTypes.h4Content, emptyArray);
  editor.setDecorations(decorationTypes.h5Content, emptyArray);
  editor.setDecorations(decorationTypes.h6Content, emptyArray);
  editor.setDecorations(decorationTypes.bold, emptyArray);
  editor.setDecorations(decorationTypes.italic, emptyArray);
  editor.setDecorations(decorationTypes.boldItalic, emptyArray);
  editor.setDecorations(decorationTypes.strikethrough, emptyArray);
  editor.setDecorations(decorationTypes.taskCheckbox, emptyArray);
  editor.setDecorations(decorationTypes.taskCompletedLine, emptyArray);
  clearCodeDecorations(editor);
  editor.setDecorations(decorationTypes.linkText, emptyArray);

  // Phase 2 elements
  editor.setDecorations(decorationTypes.blockquoteBorder, emptyArray);
  editor.setDecorations(decorationTypes.blockquoteMarkerDim, emptyArray);
  editor.setDecorations(decorationTypes.blockquoteIndent, emptyArray);
  for (const kind of ['calloutTitle', 'calloutNote', 'calloutTip', 'calloutImportant', 'calloutWarning', 'calloutCaution'] as const) editor.setDecorations(decorationTypes[kind], []);
  editor.setDecorations(decorationTypes.blockquoteItalic, emptyArray);
  editor.setDecorations(decorationTypes.horizontalRule, emptyArray);
  editor.setDecorations(decorationTypes.codeFenceDim, emptyArray);
  editor.setDecorations(decorationTypes.imagePreview, emptyArray);
  editor.setDecorations(decorationTypes.listBullet, emptyArray);
  editor.setDecorations(decorationTypes.listNumber, emptyArray);
  editor.setDecorations(decorationTypes.metadataDim, emptyArray);

  // Tables
  editor.setDecorations(decorationTypes.tableHeaderCell, emptyArray);
  editor.setDecorations(decorationTypes.tableBodyCell, emptyArray);
  editor.setDecorations(decorationTypes.tableSeparatorLine, emptyArray);
  editor.setDecorations(decorationTypes.tableRowLine, emptyArray);
  editor.setDecorations(decorationTypes.tableHeaderBorder, emptyArray);
  editor.setDecorations(decorationTypes.tableLabel, emptyArray);
  editor.setDecorations(decorationTypes.tableLastRowBorder, emptyArray);
  editor.setDecorations(decorationTypes.tablePipeHidden, emptyArray);

  // Shared syntax decorations
  editor.setDecorations(decorationTypes.syntaxHidden, emptyArray);
  editor.setDecorations(decorationTypes.syntaxGhost, emptyArray);
}

function clearHeaderDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  const emptyArray: vscode.DecorationOptions[] = [];
  editor.setDecorations(decorationTypes.h1Content, emptyArray);
  editor.setDecorations(decorationTypes.h2Content, emptyArray);
  editor.setDecorations(decorationTypes.h3Content, emptyArray);
  editor.setDecorations(decorationTypes.h4Content, emptyArray);
  editor.setDecorations(decorationTypes.h5Content, emptyArray);
  editor.setDecorations(decorationTypes.h6Content, emptyArray);
}

function clearEmphasisDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  const emptyArray: vscode.DecorationOptions[] = [];
  editor.setDecorations(decorationTypes.bold, emptyArray);
  editor.setDecorations(decorationTypes.italic, emptyArray);
  editor.setDecorations(decorationTypes.boldItalic, emptyArray);
  editor.setDecorations(decorationTypes.strikethrough, emptyArray);
}

function clearTaskListDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  const emptyArray: vscode.DecorationOptions[] = [];
  editor.setDecorations(decorationTypes.taskCheckbox, emptyArray);
  editor.setDecorations(decorationTypes.taskCompletedLine, emptyArray);
}

function clearCodeDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.inlineCode, []);
  for (const key of ['inlineCodeKeyword', 'inlineCodeString', 'inlineCodeNumber', 'inlineCodeComment', 'inlineCodeLanguagePrefix'] as const) editor.setDecorations(decorationTypes[key], []);
}

function clearLinkDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.linkText, []);
}

function clearBlockquoteDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.blockquoteBorder, []);
  editor.setDecorations(decorationTypes.blockquoteMarkerDim, []);
  editor.setDecorations(decorationTypes.blockquoteIndent, []);
  for (const kind of ['calloutTitle', 'calloutNote', 'calloutTip', 'calloutImportant', 'calloutWarning', 'calloutCaution'] as const) editor.setDecorations(decorationTypes[kind], []);
  editor.setDecorations(decorationTypes.blockquoteItalic, []);
}

function clearHorizontalRuleDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.horizontalRule, []);
}

function clearCodeBlockDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.codeFenceDim, []);
}

function clearImageDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.imagePreview, []);
}

function clearListDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.listBullet, []);
  editor.setDecorations(decorationTypes.listNumber, []);
}

function clearMetadataDecorations(editor: vscode.TextEditor): void {
  if (!decorationTypes) return;
  editor.setDecorations(decorationTypes.metadataDim, []);
}
