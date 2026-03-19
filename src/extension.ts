import * as vscode from 'vscode';

let isActive = false;
let originalContent = '';
let revealIndex = 0;
let targetEditor: vscode.TextEditor | undefined;
let typeCommandDisposable: vscode.Disposable | undefined;
let deleteCommandDisposable: vscode.Disposable | undefined;
let editorChangeDisposable: vscode.Disposable | undefined;
let statusBarItem: vscode.StatusBarItem;

export function activate(context: vscode.ExtensionContext): void {
    statusBarItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Left,
        100
    );
    updateStatusBar();
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    const startCommand = vscode.commands.registerCommand(
        'typingSimulator.start',
        startSimulator
    );

    const stopCommand = vscode.commands.registerCommand(
        'typingSimulator.stop',
        stopSimulator
    );

    context.subscriptions.push(startCommand, stopCommand);
}

export function deactivate(): void {
    if (isActive) {
        restoreContentAndCleanup();
    }
}

async function startSimulator(): Promise<void> {
    if (isActive) {
        vscode.window.showInformationMessage(
            'Typing Simulator is already running.'
        );
        return;
    }

    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showErrorMessage(
            'No active text editor. Open a file first.'
        );
        return;
    }

    const content = editor.document.getText();
    if (content.length === 0) {
        vscode.window.showWarningMessage(
            'No content to simulate. Open a non-empty file.'
        );
        return;
    }

    originalContent = content;
    revealIndex = 0;
    targetEditor = editor;
    isActive = true;

    await vscode.commands.executeCommand(
        'setContext',
        'typingSimulatorActive',
        true
    );

    // Clear the editor content
    await replaceEditorContent(editor, '');

    // Intercept the `type` command to capture all keystrokes
    typeCommandDisposable = vscode.commands.registerCommand(
        'type',
        onType
    );

    // Intercept backspace / delete
    deleteCommandDisposable = vscode.commands.registerCommand(
        'editor.action.deleteLeft',
        onDelete
    );

    // Watch for editor tab switches
    editorChangeDisposable = vscode.window.onDidChangeActiveTextEditor(
        onEditorChange
    );

    updateStatusBar();
}

async function stopSimulator(): Promise<void> {
    if (!isActive) {
        return;
    }
    await restoreContentAndCleanup();
}

async function restoreContentAndCleanup(): Promise<void> {
    const wasActive = isActive;
    isActive = false;

    // Dispose interceptors first so edits go through normally
    typeCommandDisposable?.dispose();
    typeCommandDisposable = undefined;

    deleteCommandDisposable?.dispose();
    deleteCommandDisposable = undefined;

    editorChangeDisposable?.dispose();
    editorChangeDisposable = undefined;

    await vscode.commands.executeCommand(
        'setContext',
        'typingSimulatorActive',
        false
    );

    // Restore original content if we had an active editor
    if (wasActive && targetEditor) {
        try {
            await replaceEditorContent(targetEditor, originalContent);
        } catch {
            // Editor may have been closed — ignore
        }
    }

    originalContent = '';
    revealIndex = 0;
    targetEditor = undefined;

    updateStatusBar();
}

async function onType(args: { text: string }): Promise<void> {
    if (!isActive || !targetEditor) {
        return;
    }

    // If we've revealed everything, do nothing
    if (revealIndex >= originalContent.length) {
        return;
    }

    const nextChar = originalContent[revealIndex];
    revealIndex++;

    // Build the text that should be visible: originalContent[0..revealIndex)
    const visibleText = originalContent.substring(0, revealIndex);
    await replaceEditorContent(targetEditor, visibleText);

    // Move cursor to end
    moveCursorToEnd(targetEditor);
}

async function onDelete(): Promise<void> {
    if (!isActive || !targetEditor) {
        return;
    }

    if (revealIndex <= 0) {
        return;
    }

    revealIndex--;

    const visibleText = originalContent.substring(0, revealIndex);
    await replaceEditorContent(targetEditor, visibleText);

    // Move cursor to end
    moveCursorToEnd(targetEditor);
}

function onEditorChange(editor: vscode.TextEditor | undefined): void {
    if (!isActive) {
        return;
    }

    // If the user switched away from the target editor, stop simulation
    if (editor !== targetEditor) {
        restoreContentAndCleanup();
    }
}

async function replaceEditorContent(
    editor: vscode.TextEditor,
    newContent: string
): Promise<void> {
    const document = editor.document;
    const fullRange = new vscode.Range(
        document.positionAt(0),
        document.positionAt(document.getText().length)
    );

    const edit = new vscode.WorkspaceEdit();
    edit.replace(document.uri, fullRange, newContent);
    await vscode.workspace.applyEdit(edit);
}

function moveCursorToEnd(editor: vscode.TextEditor): void {
    const document = editor.document;
    const endPos = document.positionAt(document.getText().length);
    editor.selection = new vscode.Selection(endPos, endPos);
    editor.revealRange(new vscode.Range(endPos, endPos));
}

function updateStatusBar(): void {
    if (isActive) {
        statusBarItem.text = '$(keyboard) Typing Simulator: ON';
        statusBarItem.command = 'typingSimulator.stop';
        statusBarItem.tooltip = 'Click to stop Typing Simulator';
    } else {
        statusBarItem.text = '$(circle-slash) Typing Simulator: OFF';
        statusBarItem.command = 'typingSimulator.start';
        statusBarItem.tooltip = 'Click to start Typing Simulator';
    }
}
