/** Right panel: one timeline step explained in plain language. */
import { claims, entities, story, terms, sources, STATUS_LABELS } from '../data/dataProvider.js';
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

export function createStory({ panelEl, onShow, onHide, onEntity }) {
  const steps = claims.filter((c) => c.milestone && c.date).sort((a, b) => a.date.localeCompare(b.date));
  let index = -1;
  const width = () => Math.min(390, Math.max(290, window.innerWidth - 320 - window.innerHeight * 0.92));

  function show(claim) {
    index = steps.findIndex((c) => c.id === claim.id);
    const entry = story[claim.id];
    const button = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
    const nav = el('div', 'story-nav');
    const prev = button('← Earlier', () => show(steps[index - 1]), 'research-btn');
    const next = button('Later →', () => show(steps[index + 1]), 'research-btn');
    prev.disabled = index === 0;
    next.disabled = index === steps.length - 1;
    nav.append(prev, el('span', '', `${index + 1} of ${steps.length}`), next);

    panelEl.replaceChildren(
      button('×', hide, 'story-close'),
      el('time', '', claim.date), el('h2', '', claim.milestone), el('span', 'story-status', STATUS_LABELS[claim.status]),
      el('p', 'story-text', entry.text), el('h3', '', 'Who and what is involved'));
    const chips = el('div', 'story-parties');
    for (const id of entry.parties) chips.append(button(entities.find((e) => e.id === id).name, () => onEntity(id)));
    panelEl.append(chips);
    if (entry.explain.length) panelEl.append(el('h3', '', 'In plain terms'));
    for (const key of entry.explain) {
      const p = el('p');
      p.append(el('strong', '', `${terms[key][0]}. `), terms[key][1]);
      panelEl.append(p);
    }
    panelEl.append(el('h3', '', 'Sources'));
    for (const id of new Set([claim.source, ...entry.explain.map((k) => terms[k][2])])) {
      const src = sources.find((x) => x.id === id);
      const a = el('a', 'story-source', `${src.publisher}: ${src.title}`);
      a.href = src.url;
      a.target = '_blank';
      a.rel = 'noopener';
      panelEl.append(a);
    }
    panelEl.append(nav);
    panelEl.style.width = `${width()}px`;
    panelEl.hidden = false;
    panelEl.scrollTop = 0;
    onShow(claim, entry.parties);
  }
  function hide() {
    if (panelEl.hidden) return;
    panelEl.hidden = true;
    index = -1;
    onHide();
  }
  return { show, hide, width: () => (!panelEl.hidden && window.innerWidth > 900 ? width() : 0) };
}
