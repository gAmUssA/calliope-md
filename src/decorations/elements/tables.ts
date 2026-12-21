import * as vscode from 'vscode';
import type { TableElement, TableRowElement } from '../../parser/types';
import type { DecorationTypes } from '../decorationTypes';
import { getCursorPositions } from '../visibilityState';

// Subtle alignment indicator characters shown on header cells
const ALIGN_INDICATORS: Record<string, string> = {
  left: ' ◁',
  center: ' ◇',
  right: ' ▷',
};

export interface TableDecorations {
  tableHeaderCell: vscode.DecorationOptions[];
  tableBodyCell: vscode.DecorationOptions[];
  tableSeparatorLine: vscode.DecorationOptions[];
  tableRowLine: vscode.DecorationOptions[];
  tableHeaderBorder: vscode.DecorationOptions[];
  tableLabel: vscode.DecorationOptions[];
  tableLastRowBorder: vscode.DecorationOptions[];
  tablePipeHidden: vscode.DecorationOptions[];
  syntaxHidden: vscode.DecorationOptions[];
  syntaxGhost: vscode.DecorationOptions[];
}

// Rows are in source order, with the separator stored separately.
function* bufferedRows(rows: TableRowElement[], ranges: vscode.Range[]): Iterable<TableRowElement> {
  for (const range of ranges) {
    let low = 0;
    let high = rows.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (rows[mid].range.start.line - 1 < range.start.line) low = mid + 1;
      else high = mid;
    }
    for (let i = low; i < rows.length && rows[i].range.start.line - 1 <= range.end.line; i++) {
      yield rows[i];
    }
  }
}

export function createTableDecorations(
  tables: TableElement[],
  editor: vscode.TextEditor,
  ranges: vscode.Range[]
): TableDecorations {
  const result: TableDecorations = {
    tableHeaderCell: [],
    tableBodyCell: [],
    tableSeparatorLine: [],
    tableRowLine: [],
    tableHeaderBorder: [],
    tableLabel: [],
    tableLastRowBorder: [],
    tablePipeHidden: [],
    syntaxHidden: [],
    syntaxGhost: [],
  };

  const cursorPositions = getCursorPositions(editor);

  for (const table of tables) {
    const tableStartLine = table.range.start.line - 1;
    const tableEndLine = table.range.end.line - 1;
    const cursorInTable = cursorPositions.some(
      c => c.line >= tableStartLine && c.line <= tableEndLine
    );

    const includesLine = (line: number) => ranges.some(r => r.start.line <= line && line <= r.end.line);
    const labelLine = Math.max(0, tableStartLine - 1);
    if (!cursorInTable && includesLine(labelLine)) {
      const numCols = table.align.length;
      const labelRange = new vscode.Range(labelLine, 0, labelLine, 0);
      const tableWidth = editor.document.lineAt(tableStartLine).text.length;
      const leftText = 'Table';
      const rightText = `${numCols} × ${table.rows.length}`;
      // Fill middle with spaces so dimensions appear right-aligned
      const middleSpaces = Math.max(2, tableWidth - leftText.length - rightText.length);
      const labelText = leftText + ' '.repeat(middleSpaces) + rightText;

      result.tableLabel.push({
        range: labelRange,
        renderOptions: {
          after: {
            contentText: labelText,
            color: new vscode.ThemeColor('editorLineNumber.foreground'),
            fontStyle: 'italic',
            fontWeight: 'normal',
            // Attachment render options have no fontSize property, so it is
            // dropped. Smuggle it through textDecoration, the same idiom the
            // header decorations use in decorationTypes.ts.
            textDecoration: 'none; font-size: 0.85em;',
          },
        },
      });
    }

    // Separator row
    const sepLine = table.separatorRange.start.line - 1;
    const cursorOnSep = cursorPositions.some(c => c.line === sepLine);

    if (!cursorOnSep && includesLine(sepLine)) {
      const sepRange = new vscode.Range(
        table.separatorRange.start.line - 1,
        table.separatorRange.start.column - 1,
        table.separatorRange.end.line - 1,
        table.separatorRange.end.column - 1
      );
      if (cursorInTable) {
        // Dimmed hint when cursor is in the table but not on separator
        result.syntaxGhost.push({ range: sepRange });
      } else {
        // Completely hidden when cursor is outside the table
        result.syntaxHidden.push({ range: sepRange });
      }
    }

    const lastRow = table.rows.at(-1);
    for (const row of bufferedRows(table.rows, ranges)) {
      const rowLine = row.range.start.line - 1;
      if (cursorPositions.some(c => c.line === rowLine)) continue;

      const lineRange = new vscode.Range(rowLine, 0, rowLine, 0);
      if (row.isHeader) {
        result.tableHeaderBorder.push({ range: lineRange });
      } else if (row === lastRow) {
        result.tableLastRowBorder.push({ range: lineRange });
      } else {
        result.tableRowLine.push({ range: lineRange });
      }

      for (let cellIdx = 0; cellIdx < row.cells.length; cellIdx++) {
        const cell = row.cells[cellIdx];
        const cellAlign = table.align[cellIdx] || null;

        const contentRange = new vscode.Range(
          cell.contentRange.start.line - 1,
          cell.contentRange.start.column - 1,
          cell.contentRange.end.line - 1,
          cell.contentRange.end.column - 1
        );

        if (row.isHeader) {
          const decoration: vscode.DecorationOptions = {
            range: contentRange,
          };

          // Add alignment indicator on header cells (only for non-default alignment)
          if (cellAlign && ALIGN_INDICATORS[cellAlign]) {
            decoration.renderOptions = {
              after: {
                contentText: ALIGN_INDICATORS[cellAlign],
                color: new vscode.ThemeColor('editorLineNumber.foreground'),
                fontStyle: 'normal',
                fontWeight: 'normal',
              },
            };
          }

          result.tableHeaderCell.push(decoration);
        } else {
          result.tableBodyCell.push({ range: contentRange });
        }

        // Pipe delimiter visibility
        const pipeRange = new vscode.Range(
          cell.pipeRange.start.line - 1,
          cell.pipeRange.start.column - 1,
          cell.pipeRange.end.line - 1,
          cell.pipeRange.end.column - 1
        );

        // Preserve pipe width for column alignment.
        result.tablePipeHidden.push({ range: pipeRange });
      }

      // Trailing pipe
      if (rowLine < editor.document.lineCount) {
        const lineText = editor.document.lineAt(rowLine).text;
        const trimmed = lineText.trimEnd();
        if (trimmed.endsWith('|')) {
          const pipeCol = trimmed.length - 1;
          const trailingRange = new vscode.Range(rowLine, pipeCol, rowLine, pipeCol + 1);

          result.tablePipeHidden.push({ range: trailingRange });
        }
      }
    }
  }

  return result;
}

export function applyTableDecorations(
  editor: vscode.TextEditor,
  types: DecorationTypes,
  decorations: TableDecorations
): void {
  editor.setDecorations(types.tableHeaderCell, decorations.tableHeaderCell);
  editor.setDecorations(types.tableBodyCell, decorations.tableBodyCell);
  editor.setDecorations(types.tableSeparatorLine, decorations.tableSeparatorLine);
  editor.setDecorations(types.tableRowLine, decorations.tableRowLine);
  editor.setDecorations(types.tableHeaderBorder, decorations.tableHeaderBorder);
  editor.setDecorations(types.tableLabel, decorations.tableLabel);
  editor.setDecorations(types.tableLastRowBorder, decorations.tableLastRowBorder);
  editor.setDecorations(types.tablePipeHidden, decorations.tablePipeHidden);
}

export function clearTableDecorations(
  editor: vscode.TextEditor,
  types: DecorationTypes
): void {
  editor.setDecorations(types.tableHeaderCell, []);
  editor.setDecorations(types.tableBodyCell, []);
  editor.setDecorations(types.tableSeparatorLine, []);
  editor.setDecorations(types.tableRowLine, []);
  editor.setDecorations(types.tableHeaderBorder, []);
  editor.setDecorations(types.tableLabel, []);
  editor.setDecorations(types.tableLastRowBorder, []);
  editor.setDecorations(types.tablePipeHidden, []);
}
