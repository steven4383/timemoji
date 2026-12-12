const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

const DESIGN_VERSION = 8;
const DEFAULTS = {
  designVersion: DESIGN_VERSION,
  showDate: true,
  hourly: true,
  skyTint: true,
  hourTrail: true,
  progress: true,
  feed: true,
  tossBounce: true,
  knockOver: true,
  size: 'large',
  emoji: 'smile',
  alignment: 'top-right',
  opacity: 7
};
const SIZES = ['emoji', 'small', 'medium', 'large'];
const EMOJI_SETS = ['auto', 'smile', 'cool', 'party', 'love', 'coffee', 'rocket', 'clock', 'sleepy'];
const ALIGNMENTS = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right', 'custom'
];

function formatTime(date) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric', minute: '2-digit', hour12: true
  }).format(date);
}

function normalizePosition(value) {
  if (!value || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return null;
  return { x: Math.max(0, Math.min(1, value.x)), y: Math.max(0, Math.min(1, value.y)) };
}

function normalizeSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  const version = Number(source.designVersion) || 1;
  return {
    designVersion: DESIGN_VERSION,
    showDate: Boolean(source.showDate ?? DEFAULTS.showDate),
    hourly: Boolean(source.hourly ?? DEFAULTS.hourly),
    skyTint: Boolean(source.skyTint ?? DEFAULTS.skyTint),
    hourTrail: Boolean(source.hourTrail ?? DEFAULTS.hourTrail),
    progress: Boolean(source.progress ?? DEFAULTS.progress),
    feed: Boolean(source.feed ?? DEFAULTS.feed),
    tossBounce: Boolean(source.tossBounce ?? DEFAULTS.tossBounce),
    knockOver: Boolean(source.knockOver ?? DEFAULTS.knockOver),
    // Where the card was dragged inside the pane, as fractions of the free space.
    position: normalizePosition(source.position),
    size: SIZES.includes(source.size) ? source.size : DEFAULTS.size,
    // Older versions stored a single emoji character; they move to the default set.
    emoji: EMOJI_SETS.includes(source.emoji) ? source.emoji : DEFAULTS.emoji,
    alignment: version < 2 ? DEFAULTS.alignment :
      ALIGNMENTS.includes(source.alignment) ? source.alignment : DEFAULTS.alignment,
    opacity: version < 2 ? DEFAULTS.opacity :
      Math.max(0, Math.min(100, Number(source.opacity ?? DEFAULTS.opacity) || 0))
  };
}

function getClockHtml(webview, extensionUri, settings, funState = {}, mode = 'explorer') {
  const media = vscode.Uri.joinPath(extensionUri, 'media');
  const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(media, 'clock.css'));
  const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(media, 'clock.js'));
  const funUri = webview.asWebviewUri(vscode.Uri.joinPath(media, 'fun.js'));
  const emojiBase = webview.asWebviewUri(vscode.Uri.joinPath(media, 'emoji'));
  const csp = [
    "default-src 'none'",
    // fun.js injects its own <style> block.
    'style-src ' + webview.cspSource + " 'unsafe-inline'",
    'font-src ' + webview.cspSource,
    'img-src ' + webview.cspSource,
    'script-src ' + webview.cspSource
  ].join('; ');
  const template = fs.readFileSync(path.join(extensionUri.fsPath, 'media', 'clock.html'), 'utf8');
  return template
    .replace('__CSP__', csp)
    .replace('__STYLE_URI__', String(styleUri))
    .replace('__SCRIPT_URI__', String(scriptUri))
    .replace('__EMOJI_BASE__', String(emojiBase))
    .replace('__FUN_URI__', String(funUri))
    .replace('__VIEW_CLASS__', mode + '-view')
    .replace('__SETTINGS_JSON__', JSON.stringify(settings).replace(/</g, '\\u003c'))
    .replace('__FUN_STATE_JSON__', JSON.stringify(funState).replace(/</g, '\\u003c'));
}

function activate(context) {
  const stored = context.globalState.get('retroClock.settings', {});
  let settings = normalizeSettings(stored);
  let explorerView;

  const statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 1000);
  statusItem.command = 'retroClock.openClock';
  statusItem.tooltip = 'Show the clock below Explorer';

  function updateStatusBar() {
    statusItem.text = '$(clock) ' + formatTime(new Date());
    statusItem.show();
  }

  let floatingPanel;
  const media = vscode.Uri.joinPath(context.extensionUri, 'media');

  // Every open clock (Explorer pane and floating window) gets settings and activity updates.
  function openWebviews() {
    return [explorerView?.visible && explorerView.webview, floatingPanel?.webview].filter(Boolean);
  }

  function saveSettings(next) {
    settings = normalizeSettings(next);
    void context.globalState.update('retroClock.settings', settings);
    updateStatusBar();
    openWebviews().forEach(webview => void webview.postMessage({ type: 'settings', settings }));
  }

  function setUpWebview(webview, mode) {
    webview.options = { enableScripts: true, localResourceRoots: [media] };
    webview.html = getClockHtml(webview, context.extensionUri, settings,
      context.globalState.get('retroClock.funState', {}), mode);
    webview.onDidReceiveMessage(message => {
      if (message.type === 'settings') saveSettings(message.settings);
      if (message.type === 'popOut') void popOut();
      // Feeding state (when the emojis last ate) survives reloads.
      if (message.type === 'funState' && message.state && typeof message.state === 'object') {
        void context.globalState.update('retroClock.funState', message.state);
      }
    }, undefined, context.subscriptions);
  }

  const clockProvider = {
    resolveWebviewView(view) {
      explorerView = view;
      setUpWebview(view.webview, 'explorer');
      view.onDidDispose(() => { explorerView = undefined; }, undefined, context.subscriptions);
    }
  };

  // VS Code cannot draw over the editor, so "anywhere on screen" means a separate floating
  // window: open the clock as an editor tab, move it to its own window, then make that
  // window compact and always on top where this VS Code version supports it.
  async function popOut() {
    if (floatingPanel) {
      floatingPanel.reveal();
      return;
    }
    floatingPanel = vscode.window.createWebviewPanel('retroClock.floating', 'Clock',
      { viewColumn: vscode.ViewColumn.Active, preserveFocus: false },
      { enableScripts: true, localResourceRoots: [media], retainContextWhenHidden: true });
    floatingPanel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'icon.png');
    setUpWebview(floatingPanel.webview, 'floating');
    floatingPanel.onDidDispose(() => { floatingPanel = undefined; }, undefined, context.subscriptions);
    for (const command of [
      'workbench.action.moveEditorToNewWindow',
      'workbench.action.enableCompactAuxiliaryWindow',
      'workbench.action.enableWindowAlwaysOnTop'
    ]) {
      try {
        await vscode.commands.executeCommand(command);
      } catch (error) {
        // Older VS Code: the clock still opens, just as a normal tab or window.
      }
    }
  }

  async function showClockInExplorer() {
    await vscode.commands.executeCommand('workbench.view.explorer');
    await vscode.commands.executeCommand('retroClock.explorerClock.focus');
    explorerView?.show(true);
  }

  context.subscriptions.push(
    statusItem,
    vscode.window.registerWebviewViewProvider('retroClock.explorerClock', clockProvider),
    vscode.commands.registerCommand('retroClock.openClock', showClockInExplorer),
    vscode.commands.registerCommand('retroClock.popOut', popOut)
  );
  // The webview only sees input inside its own pane, so editor activity is forwarded
  // to keep the idle (sleepy) emojis awake while you work.
  let lastActivityPost = 0;
  function reportActivity() {
    const now = Date.now();
    const webviews = openWebviews();
    if (now - lastActivityPost < 5000 || !webviews.length) return;
    lastActivityPost = now;
    webviews.forEach(webview => void webview.postMessage({ type: 'activity' }));
  }
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument(reportActivity),
    vscode.window.onDidChangeTextEditorSelection(reportActivity),
    vscode.window.onDidChangeActiveTextEditor(reportActivity),
    vscode.window.onDidChangeWindowState(state => { if (state.focused) reportActivity(); })
  );

  updateStatusBar();
  const timer = setInterval(updateStatusBar, 1000);
  context.subscriptions.push({ dispose: () => clearInterval(timer) });

}

function deactivate() {}

module.exports = { activate, deactivate, normalizeSettings, getClockHtml };
