// Suggests Wikidata matches (needs internet). A person confirms each one before adding it to entities.mjs.
import { entities } from './issues/dieselgate/entities.mjs';
for (const e of entities.filter((x) => !x.wikidata)) {
  const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=3&search=${encodeURIComponent(e.name)}`;
  const { search = [] } = await (await fetch(url, { headers: { 'user-agent': 'WikiMap research' } })).json();
  console.log(e.id, search.map((r) => `${r.id} (${r.label}: ${r.description ?? ''})`).join(' | ') || 'no match');
}
