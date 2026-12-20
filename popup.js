const button = document.getElementById('insert');
const status = document.getElementById('status');
button.addEventListener('click', async () => {
  const text = document.getElementById('code').value;
  if (!text) { status.textContent = 'Enter some text first.'; return; }
  button.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    const results = await chrome.scripting.executeScript({
      target: {tabId: tab.id}, world: 'MAIN', args: [text],
      func: (text) => {
        let el = document.activeElement;
        while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
        while (el?.tagName === 'IFRAME') {
          try { el = el.contentDocument?.activeElement; }
          catch { return 'Cross-origin frame: this version cannot access that editor.'; }
          if (!el) return 'Could not access the editor frame.';
        }
        if (!el || el === el.ownerDocument.body) return 'Click inside the destination editor, then reopen the extension.';
        const win = el.ownerDocument.defaultView;
        const monacoHost = el.closest('.monaco-editor');
        if (monacoHost) {
          const editors = win.monaco?.editor?.getEditors?.() || [];
          const editor = editors.find(e => e.getDomNode?.() === monacoHost);
          if (!editor) return 'Monaco detected, but its public editor API is unavailable.';
          if (editor.getOption(win.monaco.editor.EditorOption.readOnly)) return 'This editor is read-only.';
          const range = editor.getSelection();
          if (!range) return 'Select a cursor position first.';
          editor.pushUndoStop();
          editor.executeEdits('code-inserter', [{range, text, forceMoveMarkers: true}]);
          editor.pushUndoStop(); editor.focus();
          return 'Inserted into Monaco. Check the result; Ctrl+Z can undo.';
        }
        const cmHost = el.closest('.CodeMirror');
        if (cmHost) {
          const editor = cmHost.CodeMirror;
          if (!editor) return 'CodeMirror detected, but its public editor API is unavailable.';
          if (editor.getOption('readOnly')) return 'This editor is read-only.';
          editor.replaceSelection(text, 'end', '+input'); editor.focus();
          return 'Inserted into CodeMirror 5. Check the result; Ctrl+Z can undo.';
        }
        const cm6Host = el.closest('.cm-editor');
        if (cm6Host) {
          const content = el.closest('.cm-content') || cm6Host.querySelector('.cm-content');
          const view = content?.cmView?.view || cm6Host.cmView?.view;
          if (view && typeof view.dispatch === 'function' && view.state?.selection?.main) {
            if (view.state.readOnly) return 'This editor is read-only.';
            const {from, to} = view.state.selection.main;
            view.dispatch({
              changes: {from, to, insert: text},
              selection: {anchor: from + text.length},
              scrollIntoView: true,
              userEvent: 'input.type'
            });
            view.focus();
            return 'Inserted into CodeMirror 6. Check the result; Ctrl+Z can undo.';
          }
          if (el.isContentEditable) {
            el.focus();
            if (el.ownerDocument.execCommand('insertText', false, text)) return 'Inserted into CodeMirror 6 via DOM. Check the result.';
          }
          return 'CodeMirror 6 detected, but its view API is unavailable and direct insertion failed.';
        }
        if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && ['text','search','url','tel'].includes(el.type))) {
          if (el.disabled || el.readOnly) return 'This field is disabled or read-only.';
          const before = el.value;
          const start = el.selectionStart, end = el.selectionEnd;
          el.focus();
          if (el.ownerDocument.execCommand('insertText', false, text) && el.value !== before) return 'Inserted into the field. Check the result.';
          const proto = el.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
          Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, before.slice(0,start) + text + before.slice(end));
          el.setSelectionRange(start + text.length, start + text.length);
          el.dispatchEvent(new win.InputEvent('input', {bubbles:true, inputType:'insertText', data:text}));
          return 'Updated the field. Check that the page accepted it; undo may be unavailable.';
        }
        if (el.isContentEditable) {
          el.focus();
          if (el.ownerDocument.execCommand('insertText', false, text)) return 'Inserted into editable text. Check the result.';
          return 'This editable area did not accept insertion.';
        }
        return 'Unsupported editor. No changes made.';
      }
    });
    status.textContent = results[0]?.result || 'No result returned.';
  } catch (error) {
    status.textContent = 'Unable to access this page: ' + error.message;
  } finally { button.disabled = false; }
});
