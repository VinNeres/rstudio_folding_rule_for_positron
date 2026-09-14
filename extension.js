const vscode = require('vscode');
const { computeFoldingRanges } = require('./folding-engine');

const LANGUAGE_IDS = ['r', 'rmd', 'rmarkdown', 'quarto'];

function toVscodeKind(kind) {
  return kind === 'comment'
    ? vscode.FoldingRangeKind.Comment
    : vscode.FoldingRangeKind.Region;
}

async function configureAdjustedAir(context) {
  if (process.platform !== 'win32' || process.arch !== 'x64') {
    void vscode.window.showErrorMessage(
      'The bundled adjusted Air binary currently supports Windows x64 only.',
    );
    return;
  }

  const executable = vscode.Uri.joinPath(
    context.extensionUri,
    'air-adjusted',
    'bin',
    'windows-x64',
    'air-adjusted.exe',
  );
  const installedExecutable = vscode.Uri.joinPath(
    context.globalStorageUri,
    'air-adjusted.exe',
  );

  try {
    await vscode.workspace.fs.stat(executable);
    await vscode.workspace.fs.createDirectory(context.globalStorageUri);
    await vscode.workspace.fs.copy(executable, installedExecutable, { overwrite: true });
    const air = vscode.workspace.getConfiguration('air');
    await air.update('executableStrategy', 'path', vscode.ConfigurationTarget.Global);
    await air.update(
      'executablePath',
      installedExecutable.fsPath,
      vscode.ConfigurationTarget.Global,
    );
    void vscode.window.showInformationMessage(
      'Adjusted Air configured. Run “Air: Restart Server” or reload the window.',
    );
  } catch (error) {
    void vscode.window.showErrorMessage(`Could not configure adjusted Air: ${error.message}`);
  }
}

async function initializeAdjustedAirWorkspace() {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders?.length) {
    void vscode.window.showErrorMessage('Open a workspace folder before creating air.toml.');
    return;
  }

  const target = vscode.Uri.joinPath(folders[0].uri, 'air.toml');
  try {
    await vscode.workspace.fs.stat(target);
    void vscode.window.showWarningMessage('air.toml already exists; it was not overwritten.');
    return;
  } catch (error) {
    if (error.code !== 'FileNotFound') {
      void vscode.window.showErrorMessage(`Could not inspect air.toml: ${error.message}`);
      return;
    }
  }

  const preset = [
    '[format]',
    'line-width = 120',
    'persistent-line-breaks = false',
    'table = ["c"]',
    '',
  ].join('\n');

  await vscode.workspace.fs.writeFile(target, Buffer.from(preset, 'utf8'));
  const document = await vscode.workspace.openTextDocument(target);
  await vscode.window.showTextDocument(document);
}

function activate(context) {
  const provider = {
    provideFoldingRanges(document, _context, token) {
      if (token.isCancellationRequested) {
        return [];
      }

      try {
        const lines = Array.from(
          { length: document.lineCount },
          (_, index) => document.lineAt(index).text,
        );

        return computeFoldingRanges(lines, document.languageId).map(
          ({ start, end, kind }) =>
            new vscode.FoldingRange(start, end, toVscodeKind(kind)),
        );
      } catch (error) {
        console.error('[rstudio-folding] Failed to provide folding ranges.', error);
        return [];
      }
    },
  };

  const selector = LANGUAGE_IDS.map((language) => ({ language }));
  context.subscriptions.push(
    vscode.languages.registerFoldingRangeProvider(selector, provider),
    vscode.commands.registerCommand('rstudioFolding.configureAdjustedAir', () =>
      configureAdjustedAir(context),
    ),
    vscode.commands.registerCommand(
      'rstudioFolding.initializeAdjustedAirWorkspace',
      initializeAdjustedAirWorkspace,
    ),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
