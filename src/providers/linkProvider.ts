import * as vscode from 'vscode';
import { getParsedDocument } from '../parser/parseCache';

function isMissingFile(error: unknown): boolean {
  return error instanceof vscode.FileSystemError &&
    (error.code === 'FileNotFound' || error.code === 'FileNotADirectory');
}

async function isFile(uri: vscode.Uri): Promise<boolean> {
  try {
    return ((await vscode.workspace.fs.stat(uri)).type & vscode.FileType.File) !== 0;
  } catch (error) {
    if (isMissingFile(error)) return false;
    throw error;
  }
}

type DirectoryCache = Map<string, [string, vscode.FileType][]>;

async function findCaseInsensitive(
  base: vscode.Uri,
  target: string,
  directories: DirectoryCache,
  token: vscode.CancellationToken
): Promise<vscode.Uri | undefined> {
  let current = base;
  for (const segment of target.split('/')) {
    if (token.isCancellationRequested) return undefined;
    if (!segment || segment === '.' || segment === '..') {
      current = vscode.Uri.joinPath(current, segment);
      continue;
    }
    const key = current.toString();
    let entries = directories.get(key);
    if (!entries) {
      try {
        entries = await vscode.workspace.fs.readDirectory(current);
      } catch (error) {
        if (!isMissingFile(error)) throw error;
        entries = [];
      }
      directories.set(key, entries);
    }
    const exact = entries.find(([name]) => name === segment);
    const matches = exact ? [exact] : entries.filter(([name]) => name.toLowerCase() === segment.toLowerCase());
    if (matches.length !== 1) return undefined;
    current = vscode.Uri.joinPath(current, matches[0][0]);
  }
  if (token.isCancellationRequested) return undefined;
  return await isFile(current) ? current : undefined;
}

async function resolveWikiLink(
  document: vscode.TextDocument,
  target: string,
  directories: DirectoryCache,
  token: vscode.CancellationToken
): Promise<vscode.Uri | undefined> {
  if (document.uri.scheme === 'untitled') return undefined;
  const parent = vscode.Uri.joinPath(document.uri, '..');
  const root = vscode.workspace.getWorkspaceFolder(document.uri)?.uri;
  const bases = root && root.toString() !== parent.toString() ? [parent, root] : [parent];
  for (const base of bases) {
    if (token.isCancellationRequested) return undefined;
    const exact = vscode.Uri.joinPath(base, target);
    if (await isFile(exact)) return exact;
    const matched = await findCaseInsensitive(base, target, directories, token);
    if (matched) return matched;
  }
  return vscode.Uri.joinPath(parent, target);
}

export class MarkdownLinkProvider implements vscode.DocumentLinkProvider {
  async provideDocumentLinks(
    document: vscode.TextDocument,
    token: vscode.CancellationToken
  ): Promise<vscode.DocumentLink[]> {
    if (token.isCancellationRequested) return [];
    const parsed = getParsedDocument(document);
    const directories: DirectoryCache = new Map();
    const targets = new Map<string, vscode.Uri | undefined>();
    const links: vscode.DocumentLink[] = [];

    for (const link of parsed.links) {
      if (token.isCancellationRequested) return links;
      const range = new vscode.Range(
        link.textRange.start.line - 1,
        link.textRange.start.column - 1,
        link.textRange.end.line - 1,
        link.textRange.end.column - 1
      );

      let uri: vscode.Uri | undefined;
      if (link.syntax === 'wiki') {
        if (!targets.has(link.url)) {
          const target = await resolveWikiLink(document, link.url, directories, token);
          if (token.isCancellationRequested) return links;
          targets.set(link.url, target);
        }
        uri = targets.get(link.url);
      } else {
        try {
          uri = vscode.Uri.parse(link.url);
        } catch (error) {
          if (error instanceof Error && error.message.startsWith('[UriError]')) continue;
          throw error;
        }
      }
      if (!uri) continue;
      const docLink = new vscode.DocumentLink(range, uri);
      docLink.tooltip = link.url;
      links.push(docLink);
    }

    return links;
  }
}
