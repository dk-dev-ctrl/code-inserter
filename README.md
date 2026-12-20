# Code Inserter

## Installation

1. Extract `Code_Inserter.zip`.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.

## Usage

Click inside the destination editor, position the cursor or select text to replace, then open the **Code Inserter** extension. Enter your text and click **Insert at cursor**. Always check the resulting content before submitting or saving.

## Compatibility

Best-effort support:
- Standard `<textarea>` and text `<input>` fields
- Ordinary `contenteditable` fields
- **CodeMirror 5** (with its exposed API)
- **CodeMirror 6** (via its `EditorView` API, with DOM fallback)
- **Monaco** (with its exposed `getEditors` API)

Not supported: custom editors without standard APIs, cross-origin frames, and restricted Chrome pages (`chrome://`, Web Store, etc.). Framework-controlled fields may reject updates.

This extension does not simulate trusted keystrokes or guarantee bypassing paste restrictions. Closing the popup or navigating clears its text. No automatic insertion, network requests, or tracking. Use only where you have permission to insert outside text.

## License

This project is licensed under the [MIT License](LICENSE).
