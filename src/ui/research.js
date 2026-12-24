/** Left panel: overview, timeline and filters. */
import { issue, claims, ENTITY_TYPES, STATUS_LABELS } from '../data/dataProvider.js';
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
export const RESEARCH_WIDTH = 320;

export function createResearch({ panelEl, toggleEl, onPick, onFilter, onToggle, onShowAll }) {
  let open = window.innerWidth > 1000;
  const filters = { types: new Set(Object.keys(ENTITY_TYPES)), statuses: new Set(Object.keys(STATUS_LABELS)), from: '', to: '' };
  const tabs = el('nav', 'research-tabs');
  const pages = {};
  for (const name of ['Overview', 'Timeline', 'Filters']) {
    const b = el('button', '', name);
    pages[name] = el('section');
    b.onclick = () => { for (const [k, p] of Object.entries(pages)) p.hidden = k !== name; [...tabs.children].forEach((t) => t.classList.toggle('is-active', t === b)); };
    tabs.append(b);
  }
  panelEl.append(el('h2', '', issue.title), tabs, ...Object.values(pages));

  for (const text of issue.overview) pages.Overview.append(el('p', '', text));
  const all = el('button', 'research-btn', 'Show every entity');
  all.onclick = () => { all.textContent = onShowAll() ? 'Show key entities only' : 'Show every entity'; };
  pages.Overview.append(all, el('p', 'research-note', `Sources reviewed ${issue.reviewed}. Click a star to reveal its connections and evidence.`));

  for (const c of claims.filter((x) => x.milestone && x.date).sort((a, b) => a.date.localeCompare(b.date))) {
    const b = el('button', 'timeline-item');
    b.append(el('time', '', c.date), el('span', '', c.milestone), el('small', `status-${c.status}`, STATUS_LABELS[c.status]));
    b.onclick = () => onPick(c);
    pages.Timeline.append(b);
  }

  const group = (title, options, set) => {
    pages.Filters.append(el('h3', '', title));
    for (const [key, label] of options) {
      const row = el('label'), box = el('input');
      box.type = 'checkbox';
      box.checked = true;
      box.onchange = () => { box.checked ? set.add(key) : set.delete(key); onFilter(filters); };
      row.append(box, ` ${label}`);
      pages.Filters.append(row);
    }
  };
  group('Claim status', Object.entries(STATUS_LABELS), filters.statuses);
  group('Entity type', Object.entries(ENTITY_TYPES).map(([k, v]) => [k, v.label]), filters.types);
  pages.Filters.append(el('h3', '', 'Event year (undated claims always show)'));
  for (const key of ['from', 'to']) {
    const input = el('input', 'year');
    input.type = 'number';
    input.placeholder = key === 'from' ? 'From' : 'To';
    input.oninput = () => { filters[key] = input.value.length === 4 ? input.value : ''; onFilter(filters); };
    pages.Filters.append(input);
  }
  tabs.firstChild.click();

  const apply = () => { panelEl.hidden = !open; toggleEl.setAttribute('aria-pressed', String(open)); onToggle(); };
  toggleEl.onclick = () => { open = !open; apply(); };
  return { start: apply, width: () => (open && window.innerWidth > 900 ? RESEARCH_WIDTH : 0) };
}
