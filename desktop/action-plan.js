// Pure, shared validation. No storage, network or browser access.
function cleanText(text) {
  if (
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 16000 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/u.test(text)
  )
    throw Error('Ungültiger oder zu langer Text.');
  return text;
}

// Treat everything received from the sandbox as untrusted, including forged
// worker messages. Rebuild arguments here, never forward arbitrary tool input.
export function planActions(actions, apps) {
  if (!Array.isArray(actions) || !actions.length || actions.length > 12)
    throw Error('Pro Lauf sind 1 bis 12 Aktionen erlaubt.');
  const result = [];
  for (const item of actions) {
    if (item?.type === 'open') {
      const app = apps.find((a) => a.id === item.value);
      if (!app) throw Error('Unbekannte oder nicht installierte App.');
      result.push({ type: 'open', id: app.id, label: app.name + ' öffnen' });
    } else if (item?.type === 'word.create' || item?.type === 'word.insert') {
      const text = cleanText(item.value);
      result.push({
        type: item.type,
        id: 'wordcraft',
        text,
        label:
          item.type === 'word.create'
            ? 'WordCraft · Neues Dokument'
            : 'WordCraft · An der aktuellen Position einfügen',
      });
    } else if (item?.type === 'grid.create') {
      const rows = item.value;
      if (!Array.isArray(rows) || !rows.length || rows.length > 200)
        throw Error('Eine Tabelle braucht 1 bis 200 Zeilen.');
      const text = cleanText(
        rows
          .map((row) => {
            if (!Array.isArray(row) || !row.length || row.length > 40) throw Error('Ungültige Spaltenzahl.');
            return row
              .map((value) => {
                if (Number.isFinite(value)) return String(value);
                if (typeof value !== 'string' || /[\t\n\r]/.test(value) || /^\s*[=+@-]/.test(value))
                  throw Error('Nur Text und Zahlen ohne Formeln in Tabellen erlaubt.');
                return value;
              })
              .join('\t');
          })
          .join('\n'),
      );
      result.push({ type: item.type, id: 'gridcraft', text, label: 'GridCraft · Neue Tabelle ab A1' });
    } else throw Error('Diese Aktion ist nicht freigegeben.');
  }
  if (result.reduce((n, r) => n + (r.text?.length || 0), 0) > 24000) throw Error('Zu viel Text für einen Lauf.');
  return result;
}
