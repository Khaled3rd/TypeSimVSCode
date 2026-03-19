# Typing Simulator

A VS Code extension that simulates a live typing effect on an existing file. It intercepts your keyboard input and uses each keystroke as a trigger to reveal characters from the file's original content, creating the illusion that you are typing the code in real time.

## Features

- **Reveal characters** — press any key to reveal the next character from the original file content
- **Un-type characters** — press Backspace to hide the last revealed character
- **Instant restore** — press Escape or run the Stop command to restore the full original content
- **Status bar indicator** — shows whether Typing Simulator is ON or OFF

## Installation & Running Locally

1. Clone or download this repository
2. Open the folder in VS Code
3. Install dependencies:

   ```
   npm install
   ```

4. Press **F5** to launch the Extension Development Host
5. In the new VS Code window, open any file and use the Command Palette

## Usage

1. Open a file with content you want to simulate typing
2. Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
3. Run **Typing Simulator: Start**
4. The file content disappears — now press any key to reveal characters one at a time
5. Press **Backspace** to un-type (hide) the last revealed character
6. Press **Escape** or run **Typing Simulator: Stop** from the Command Palette to exit and restore the original content

You can also click the status bar item to start or stop the simulator.

## Known Limitations

- Only one file can be simulated at a time
- Switching editor tabs while the simulator is active will automatically stop the simulation and restore content
- Special keys (arrows, modifiers held alone, etc.) may or may not trigger a reveal depending on whether VS Code forwards them as a `type` command
- The file is modified in-place during simulation — if VS Code crashes mid-simulation, the file may be left in a partially revealed state (use undo to recover)
- Delete (forward-delete) is not separately intercepted; only Backspace removes revealed characters
