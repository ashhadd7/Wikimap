/**
 * Quick Entity Search Control
 *
 * Allows jumping straight to any entity and centering the map around it
 * without navigating through nested menus or hierarchy layers.
 * Press `/` from anywhere on the canvas to focus the search box.
 */

import { searchEntities } from '../data/dataProvider.js';

export function createSearch({ inputEl, resultsEl, onSelectResult }) {
  let matches = [];
  let activeIndex = -1;

  function closeResults() {
    resultsEl.hidden = true;
    resultsEl.innerHTML = '';
    inputEl.setAttribute('aria-expanded', 'false');
    matches = [];
    activeIndex = -1;
  }

  function renderResults(items) {
    matches = items;
    activeIndex = items.length > 0 ? 0 : -1;
    resultsEl.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'No matching entities found';
      resultsEl.appendChild(empty);
    } else {
      items.forEach((item, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = idx === activeIndex ? 'search-result-item is-active' : 'search-result-item';
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false');

        const dot = document.createElement('span');
        dot.className = 'type-dot';
        dot.style.background = item.typeMeta.color;

        const textWrap = document.createElement('span');
        textWrap.className = 'search-result-text';

        const title = document.createElement('span');
        title.className = 'search-result-title';
        title.textContent = item.label;

        const sub = document.createElement('span');
        sub.className = 'search-result-sub';
        sub.textContent = `${item.typeMeta.label} · ${item.subtitle}`;

        textWrap.append(title, sub);
        btn.append(dot, textWrap);

        btn.addEventListener('pointerdown', (event) => {
          event.preventDefault(); // Keep focus cleanly before selection
        });
        btn.addEventListener('click', () => {
          choose(item);
        });

        resultsEl.appendChild(btn);
      });
    }

    resultsEl.hidden = false;
    inputEl.setAttribute('aria-expanded', 'true');
  }

  function updateActiveItem() {
    const items = resultsEl.querySelectorAll('.search-result-item');
    items.forEach((el, idx) => {
      const active = idx === activeIndex;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function choose(item) {
    inputEl.value = '';
    inputEl.blur();
    closeResults();
    onSelectResult?.(item.id);
  }

  function handleInput() {
    const query = inputEl.value;
    if (!query.trim()) {
      closeResults();
      return;
    }
    renderResults(searchEntities(query));
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      closeResults();
      inputEl.blur();
      return;
    }
    if (matches.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % matches.length;
      updateActiveItem();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + matches.length) % matches.length;
      updateActiveItem();
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      choose(matches[activeIndex]);
    }
  }

  function handleGlobalKey(event) {
    if (
      event.key === '/' &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA'
    ) {
      event.preventDefault();
      inputEl.focus();
    }
  }

  function handleBlur() {
    window.setTimeout(closeResults, 120);
  }

  inputEl.addEventListener('input', handleInput);
  inputEl.addEventListener('keydown', handleKeyDown);
  inputEl.addEventListener('blur', handleBlur);
  window.addEventListener('keydown', handleGlobalKey);

  return {
    destroy() {
      inputEl.removeEventListener('input', handleInput);
      inputEl.removeEventListener('keydown', handleKeyDown);
      inputEl.removeEventListener('blur', handleBlur);
      window.removeEventListener('keydown', handleGlobalKey);
    },
  };
}
