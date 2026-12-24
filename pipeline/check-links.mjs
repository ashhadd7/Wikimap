// Retrieval check (needs internet): every page loads and contains its excerpts.
const data = await import(`./issues/${process.argv[2] || 'dieselgate'}/issue.mjs`);
const flat = (t) => t.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&rsquo;|&#8217;|’/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').toLowerCase();
let bad = 0;
for (const s of data.sources) {
  try {
    const res = await fetch(s.url, { headers: { 'user-agent': 'Mozilla/5.0 WikiMap link check' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = flat(await res.text());
    const missing = data.claims.filter((c) => c.source === s.id && c.excerpt && !text.includes(flat(c.excerpt)));
    bad += missing.length;
    console.log(missing.length ? 'CHECK' : 'ok   ', s.url, missing.map((c) => c.id).join(' '));
  } catch (error) { bad++; console.log('FAIL ', s.url, error.message); }
}
process.exit(bad ? 1 : 0);
