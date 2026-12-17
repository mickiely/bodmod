// OI ME journal-core.mjs, revision 31db3a6
export function safeLink(value) {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}

export const dayOf = (date) => {
  const d = new Date(date);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

export function findEntries(entries, { query = '', lookBack = false, now = new Date() } = {}) {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/);
  return entries.filter((entry) => {
    const day = (entry.localDay || dayOf(entry.date)).slice(5);
    if (lookBack && (day !== dayOf(now).slice(5) || new Date(entry.date) >= now || (entry.localDay || dayOf(entry.date)) >= dayOf(now))) return false;
    const haystack = [entry.title, entry.text, entry.journal, ...(entry.tags || []),
      ...(entry.links || []), ...(entry.messages || []).map((message) => message.text)].join(' ').toLocaleLowerCase();
    return terms.every((term) => haystack.includes(term));
  }).sort((first, second) => Date.parse(second.date) - Date.parse(first.date));
}
