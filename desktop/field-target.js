// Where dictated text goes: a text field of the desktop or, inside the page for
// Craft apps, of the running app.
export function spacing(before, text, after = '') {
  const left = before && !/[\s(„«\[\-\/]$/u.test(before) && !/^[\s.,;:!?…)\]]/u.test(text) ? ' ' : '';
  const right = after && /^[\p{L}\p{N}]/u.test(after) && !/\s$/u.test(text) ? ' ' : '';
  return left + text + right;
}


export function fieldTarget(field) {
  if (!field?.matches || !field.getClientRects().length || field.closest('[inert]')) return null;
  if (
    field.matches('input,textarea') &&
    (field.matches('#ai-code, [readonly], [disabled]') ||
      !field.matches(
        'textarea,input[type="text"],input:not([type]),input[type="search"],input[type="tel"],input[type="url"]',
      ) ||
      /password|one-time-code|cc-/.test(field.autocomplete))
  )
    return null;
  const doc = field.ownerDocument;
  const valid = () =>
    field.isConnected &&
    !field.disabled &&
    !field.readOnly &&
    field.getClientRects().length > 0 &&
    doc.activeElement === field;
  const label = field.closest('.notes-shell') ? 'Notizen' : field.getAttribute('aria-label') || 'Textfeld';
  if (field.matches('textarea,input') && field.selectionStart != null) {
    const from = field.selectionStart,
      to = field.selectionEnd;
    return {
      label,
      valid,
      restore() {
        if (field.isConnected) this.focus();
      },
      focus() {
        field.focus({ preventScroll: true });
        field.setSelectionRange(from, to);
      },
      write(text) {
        if (!valid()) throw Error('Textfeld nicht mehr aktiv.');
        const start = field.selectionStart,
          end = field.selectionEnd;
        const phrase = spacing(field.value.slice(0, start), text, field.value.slice(end));
        if (field.maxLength >= 0 && field.value.length - (end - start) + phrase.length > field.maxLength)
          throw Error('Das Textfeld ist voll.');
        // Native insertText preserves the browser undo stack.
        if (!doc.execCommand?.('insertText', false, phrase)) {
          field.setRangeText(phrase, start, end, 'end');
          field.dispatchEvent(new Event('input', { bubbles: true }));
        }
      },
    };
  }
  if (field.isContentEditable) {
    const selection = doc.getSelection();
    if (!selection?.rangeCount || !field.contains(selection.anchorNode)) return null;
    const range = selection.getRangeAt(0).cloneRange();
    let previous = '';
    return {
      label,
      valid,
      restore() {
        if (field.isConnected) this.focus();
      },
      focus() {
        field.focus({ preventScroll: true });
        selection.removeAllRanges();
        selection.addRange(range);
      },
      write(text) {
        if (
          !valid() ||
          !field.contains(selection.anchorNode) ||
          !doc.execCommand('insertText', false, spacing(previous, text))
        )
          throw Error('Text konnte nicht eingefügt werden.');
        previous = text;
      },
    };
  }
  return null;
}
