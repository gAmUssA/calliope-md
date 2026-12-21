import * as vscode from 'vscode';

export interface DecorationTypes {
  // Headers
  h1Content: vscode.TextEditorDecorationType;
  h2Content: vscode.TextEditorDecorationType;
  h3Content: vscode.TextEditorDecorationType;
  h4Content: vscode.TextEditorDecorationType;
  h5Content: vscode.TextEditorDecorationType;
  h6Content: vscode.TextEditorDecorationType;
  syntaxHidden: vscode.TextEditorDecorationType;
  syntaxGhost: vscode.TextEditorDecorationType;

  // Emphasis
  bold: vscode.TextEditorDecorationType;
  italic: vscode.TextEditorDecorationType;
  boldItalic: vscode.TextEditorDecorationType;
  strikethrough: vscode.TextEditorDecorationType;

  // Task lists
  taskCheckbox: vscode.TextEditorDecorationType;
  taskCompletedLine: vscode.TextEditorDecorationType;

  // Inline code
  inlineCode: vscode.TextEditorDecorationType;
  inlineCodeKeyword: vscode.TextEditorDecorationType;
  inlineCodeString: vscode.TextEditorDecorationType;
  inlineCodeNumber: vscode.TextEditorDecorationType;
  inlineCodeComment: vscode.TextEditorDecorationType;
  inlineCodeLanguagePrefix: vscode.TextEditorDecorationType;

  // Links
  linkText: vscode.TextEditorDecorationType;

  // Phase 2: Blockquotes
  blockquoteBorder: vscode.TextEditorDecorationType;
  blockquoteMarkerDim: vscode.TextEditorDecorationType;
  blockquoteIndent: vscode.TextEditorDecorationType;
  blockquoteItalic: vscode.TextEditorDecorationType;
  calloutTitle: vscode.TextEditorDecorationType;
  calloutNote: vscode.TextEditorDecorationType;
  calloutTip: vscode.TextEditorDecorationType;
  calloutImportant: vscode.TextEditorDecorationType;
  calloutWarning: vscode.TextEditorDecorationType;
  calloutCaution: vscode.TextEditorDecorationType;

  // Phase 2: Horizontal rules
  horizontalRule: vscode.TextEditorDecorationType;

  // Phase 2: Fenced code blocks
  codeFenceDim: vscode.TextEditorDecorationType;

  // Phase 2: Images
  imagePreview: vscode.TextEditorDecorationType;

  // Phase 2: Lists
  listBullet: vscode.TextEditorDecorationType;
  listNumber: vscode.TextEditorDecorationType;

  // Mermaid diagrams
  mermaidDiagramRendered: vscode.TextEditorDecorationType;
  mermaidDiagramGhost: vscode.TextEditorDecorationType;
  mermaidDiagramError: vscode.TextEditorDecorationType;

  // Metadata/frontmatter
  metadataDim: vscode.TextEditorDecorationType;

  // Tables
  tableHeaderCell: vscode.TextEditorDecorationType;
  tableBodyCell: vscode.TextEditorDecorationType;
  tableSeparatorLine: vscode.TextEditorDecorationType;
  tableRowLine: vscode.TextEditorDecorationType;
  tableHeaderBorder: vscode.TextEditorDecorationType;
  tableLabel: vscode.TextEditorDecorationType;
  tableLastRowBorder: vscode.TextEditorDecorationType;
  tablePipeHidden: vscode.TextEditorDecorationType;
}

export function createDecorationTypes(ghostOpacity: number): DecorationTypes {
  return {
    calloutTitle: vscode.window.createTextEditorDecorationType({ fontWeight: 'bold' }),
    calloutNote: vscode.window.createTextEditorDecorationType({
      isWholeLine: true,
      fontStyle: 'normal',
      borderWidth: '0 0 0 3px',
      borderStyle: 'solid',
      borderColor: new vscode.ThemeColor('editorInfo.foreground'),
      backgroundColor: new vscode.ThemeColor('textBlockQuote.background'),
    }),
    calloutTip: vscode.window.createTextEditorDecorationType({
      isWholeLine: true,
      fontStyle: 'normal',
      borderWidth: '0 0 0 3px',
      borderStyle: 'solid',
      borderColor: new vscode.ThemeColor('testing.iconPassed'),
      backgroundColor: new vscode.ThemeColor('textBlockQuote.background'),
    }),
    calloutImportant: vscode.window.createTextEditorDecorationType({
      isWholeLine: true,
      fontStyle: 'normal',
      borderWidth: '0 0 0 3px',
      borderStyle: 'solid',
      borderColor: new vscode.ThemeColor('symbolIcon.keywordForeground'),
      backgroundColor: new vscode.ThemeColor('textBlockQuote.background'),
    }),
    calloutWarning: vscode.window.createTextEditorDecorationType({
      isWholeLine: true,
      fontStyle: 'normal',
      borderWidth: '0 0 0 3px',
      borderStyle: 'solid',
      borderColor: new vscode.ThemeColor('editorWarning.foreground'),
      backgroundColor: new vscode.ThemeColor('textBlockQuote.background'),
    }),
    calloutCaution: vscode.window.createTextEditorDecorationType({
      isWholeLine: true,
      fontStyle: 'normal',
      borderWidth: '0 0 0 3px',
      borderStyle: 'solid',
      borderColor: new vscode.ThemeColor('editorError.foreground'),
      backgroundColor: new vscode.ThemeColor('textBlockQuote.background'),
    }),
    // Headers - clear size progression for readable hierarchy
    h1Content: vscode.window.createTextEditorDecorationType({
      fontWeight: 'bold',
      textDecoration: 'none; font-size: 1.5em;',
    }),
    h2Content: vscode.window.createTextEditorDecorationType({
      fontWeight: 'bold',
      textDecoration: 'none; font-size: 1.35em;',
    }),
    h3Content: vscode.window.createTextEditorDecorationType({
      fontWeight: 'bold',
      textDecoration: 'none; font-size: 1.2em;',
    }),
    h4Content: vscode.window.createTextEditorDecorationType({
      fontWeight: 'bold',
      textDecoration: 'none; font-size: 1.1em;',
    }),
    h5Content: vscode.window.createTextEditorDecorationType({
      fontWeight: '600',
      // Slightly lighter bold
    }),
    h6Content: vscode.window.createTextEditorDecorationType({
      fontWeight: '600',
      opacity: '0.85',
      // Subtle dimming for lowest level
    }),

    // Syntax hiding: makes text invisible and collapses width
    syntaxHidden: vscode.window.createTextEditorDecorationType({
      opacity: '0',
      letterSpacing: '-1000px',
      rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
    }),

    // Syntax ghost: subtle hint that markup exists
    syntaxGhost: vscode.window.createTextEditorDecorationType({
      opacity: ghostOpacity.toString(),
    }),

    // Emphasis styles
    bold: vscode.window.createTextEditorDecorationType({
      fontWeight: 'bold',
    }),
    italic: vscode.window.createTextEditorDecorationType({
      fontStyle: 'italic',
    }),
    boldItalic: vscode.window.createTextEditorDecorationType({
      fontWeight: 'bold',
      fontStyle: 'italic',
    }),
    strikethrough: vscode.window.createTextEditorDecorationType({
      textDecoration: 'line-through',
    }),

    // Task list styles
    taskCheckbox: vscode.window.createTextEditorDecorationType({
      // Checkbox replacement handled via before pseudo-element in decoration options
    }),
    taskCompletedLine: vscode.window.createTextEditorDecorationType({
      textDecoration: 'line-through',
      opacity: '0.6',
    }),

    // Inline code style
    inlineCode: vscode.window.createTextEditorDecorationType({
      backgroundColor: new vscode.ThemeColor('textCodeBlock.background'),
      borderRadius: '3px',
    }),
    inlineCodeKeyword: vscode.window.createTextEditorDecorationType({ color: new vscode.ThemeColor('symbolIcon.keywordForeground') }),
    inlineCodeString: vscode.window.createTextEditorDecorationType({ color: new vscode.ThemeColor('symbolIcon.stringForeground') }),
    inlineCodeNumber: vscode.window.createTextEditorDecorationType({ color: new vscode.ThemeColor('symbolIcon.numberForeground') }),
    inlineCodeComment: vscode.window.createTextEditorDecorationType({ color: new vscode.ThemeColor('descriptionForeground'), fontStyle: 'italic' }),
    inlineCodeLanguagePrefix: vscode.window.createTextEditorDecorationType({
      backgroundColor: new vscode.ThemeColor('textCodeBlock.background'),
      opacity: '0.5',
      fontStyle: 'italic',
      borderRadius: '3px',
    }),

    // Link text style
    linkText: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor('textLink.foreground'),
      textDecoration: 'underline',
    }),

    // Phase 2: Blockquotes
    blockquoteBorder: vscode.window.createTextEditorDecorationType({
      // VS Code has no borderLeft property — it builds CSS from a fixed set
      // (border/borderWidth/borderStyle/borderColor/...), so shorthand sides
      // are silently dropped. Express the left bar via borderWidth instead.
      borderWidth: '0 0 0 4px',
      borderStyle: 'solid',
      borderColor: new vscode.ThemeColor('textBlockQuote.border'),
      backgroundColor: new vscode.ThemeColor('textBlockQuote.background'),
      isWholeLine: true,
    }),
    blockquoteMarkerDim: vscode.window.createTextEditorDecorationType({
      opacity: '0.4',
    }),
    // Stands in for the hidden marker run: a gap between the quote bar and the
    // text, so hiding "> " does not shove the prose into the bar. The gap grows
    // with nesting depth, so it is set per decoration in before render options.
    blockquoteIndent: vscode.window.createTextEditorDecorationType({}),

    // Quoted prose reads as someone else's voice; italics say so without
    // touching the theme's colours.
    blockquoteItalic: vscode.window.createTextEditorDecorationType({
      fontStyle: 'italic',
    }),

    // Phase 2: Horizontal rules
    horizontalRule: vscode.window.createTextEditorDecorationType({
      // Same as blockquoteBorder: borderBottom is not a supported property.
      borderWidth: '0 0 1px 0',
      borderStyle: 'solid',
      borderColor: new vscode.ThemeColor('editorLineNumber.foreground'),
      isWholeLine: true,
    }),

    // Phase 2: Fenced code blocks
    codeFenceDim: vscode.window.createTextEditorDecorationType({
      opacity: ghostOpacity.toString(),
    }),

    // Phase 2: Images
    imagePreview: vscode.window.createTextEditorDecorationType({
      // Image preview handled via before/after pseudo-elements
    }),

    // Phase 2: Lists
    listBullet: vscode.window.createTextEditorDecorationType({
      // Bullet replacement handled via before pseudo-element
    }),
    listNumber: vscode.window.createTextEditorDecorationType({
      fontWeight: '600',
    }),

    // Mermaid diagrams
    mermaidDiagramRendered: vscode.window.createTextEditorDecorationType({
      opacity: '0',
      letterSpacing: '-1000px',
    }),
    mermaidDiagramGhost: vscode.window.createTextEditorDecorationType({
      opacity: ghostOpacity.toString(),
    }),
    mermaidDiagramError: vscode.window.createTextEditorDecorationType({
      color: new vscode.ThemeColor('errorForeground'),
    }),

    // Metadata/frontmatter - dim to distinguish from content
    metadataDim: vscode.window.createTextEditorDecorationType({
      opacity: '0.6',
      isWholeLine: true,
    }),

    // Tables — Ulysses-style: pipes hidden, clean row borders, label badge
    tableHeaderCell: vscode.window.createTextEditorDecorationType({
      fontWeight: 'bold',
    }),
    tableBodyCell: vscode.window.createTextEditorDecorationType({
      // Intentionally empty — body cells inherit normal styling
      // so inline code, bold, etc. render naturally inside tables
    }),
    tableSeparatorLine: vscode.window.createTextEditorDecorationType({
      // Kept for clearing; separator now uses syntaxHidden
      opacity: '0',
    }),
    tableRowLine: vscode.window.createTextEditorDecorationType({
      textDecoration: 'none; border-bottom: 1px solid var(--vscode-editorWidget-border);',
      isWholeLine: true,
    }),
    tableHeaderBorder: vscode.window.createTextEditorDecorationType({
      textDecoration: 'none; border-bottom: 2px solid var(--vscode-foreground);',
      isWholeLine: true,
    }),
    tableLabel: vscode.window.createTextEditorDecorationType({
      // Label line — subtle text, Ulysses style
      isWholeLine: true,
    }),
    tableLastRowBorder: vscode.window.createTextEditorDecorationType({
      // Thick bottom border on the last row — table bottom frame
      textDecoration: 'none; border-bottom: 2px solid var(--vscode-foreground);',
      isWholeLine: true,
    }),
    tablePipeHidden: vscode.window.createTextEditorDecorationType({
      // Hide pipe characters — Ulysses uses horizontal-only grid lines
      opacity: '0',
    }),
  };
}

export function disposeDecorationTypes(types: DecorationTypes): void {
  Object.values(types).forEach(type => type.dispose());
}
