const assert = require('node:assert/strict');
const path = require('node:path');
const manifest = require('../themes/calliope-paper/package.json');
const theme = require(path.join('../themes/calliope-paper', manifest.contributes.themes[0].path));
const syntax = [...theme.tokenColors.map(token => token.settings.foreground),
  ...Object.values(theme.semanticTokenColors).map(token => typeof token === 'string' ? token : token.foreground)];

function luminance(hex) {
  return hex.slice(1).match(/../g).map(value => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
}

function readable(foreground, background, label) {
  assert.ok(foreground && background, `missing color pair: ${label}`);
  const a = luminance(foreground), b = luminance(background);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  assert.ok(ratio >= 4.5, `${label}: ${ratio.toFixed(2)}:1 is below AA`);
}

describe('Calliope Paper', () => {
  it('registers a standalone light color theme without executable code', () => {
    assert.equal(manifest.contributes.themes[0].label, 'Calliope Paper');
    assert.equal(manifest.contributes.themes[0].uiTheme, 'vs');
    assert.equal(theme.type, 'light');
    for (const key of ['main', 'browser', 'dependencies', 'activationEvents']) assert.equal(manifest[key], undefined);
  });

  it('uses valid colors for the workbench, syntax and semantic tokens', () => {
    for (const color of [...Object.values(theme.colors), ...syntax]) assert.match(color, /^#[0-9a-f]{6}([0-9a-f]{2})?$/i);
  });

  it('keeps syntax and terminal text readable on paper and selections', () => {
    for (const color of syntax) {
      for (const background of ['editor.background', 'editor.lineHighlightBackground', 'editor.selectionBackground']) {
        readable(color, theme.colors[background], `${color} on ${background}`);
      }
    }
    for (const [key, color] of Object.entries(theme.colors).filter(([key]) => key.startsWith('terminal.ansi'))) {
      readable(color, theme.colors['terminal.background'], key);
    }
  });

  it('keeps primary controls and workbench surfaces readable', () => {
    for (const prefix of ['editor.', 'sideBar.', 'button.', 'button.secondary', 'badge.', 'activityBar.', 'activityBarBadge.',
      'titleBar.active', 'titleBar.inactive', 'commandCenter.', 'tab.active', 'tab.inactive', 'editorWidget.',
      'editorHoverWidget.', 'editorSuggestWidget.', 'editorSuggestWidget.selected', 'input.', 'inputOption.active',
      'dropdown.', 'list.activeSelection', 'list.inactiveSelection', 'list.hover', 'list.focus', 'quickInput.',
      'quickInputList.focus', 'menu.', 'menu.selection', 'statusBar.', 'statusBar.debugging', 'notifications.',
      'notificationCenterHeader.', 'terminal.']) {
      const foreground = `${prefix}${prefix.endsWith('.') ? 'foreground' : 'Foreground'}`;
      const background = `${prefix}${prefix.endsWith('.') ? 'background' : 'Background'}`;
      readable(theme.colors[foreground], theme.colors[background], prefix);
    }
    readable(theme.colors.descriptionForeground, theme.colors['sideBar.background'], 'description');
    readable(theme.colors['input.placeholderForeground'], theme.colors['input.background'], 'placeholder');
  });
});
