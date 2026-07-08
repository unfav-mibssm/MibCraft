/* ==========================================================================
   MibCraft — search.js
   Instant, partial-match search over MC_ITEMS (see items-data.js) plus a
   reusable autocomplete widget wired onto a text input + results container.
   ========================================================================== */

const MibSearch = (() => {
  function query(term, limit = 8, excludeIds = new Set()) {
    const q = term.trim().toLowerCase();
    if (!q) return [];
    const starts = [];
    const contains = [];
    for (const item of MC_ITEMS) {
      if (excludeIds.has(item.id)) continue;
      const n = item.name.toLowerCase();
      if (n.startsWith(q)) starts.push(item);
      else if (n.includes(q)) contains.push(item);
      if (starts.length >= limit) break;
    }
    return starts.concat(contains).slice(0, limit);
  }

  /**
   * Wires a search input to a dropdown results panel.
   * @param {object} opts
   *  input: <input> element
   *  panel: results container element
   *  getExcluded: () => Set of item ids already selected (so they're skipped)
   *  onSelect: (item) => void
   */
  function attach({ input, panel, getExcluded, onSelect }) {
    let activeIndex = -1;
    let currentResults = [];

    function render(results) {
      currentResults = results;
      activeIndex = -1;
      if (!results.length) {
        const q = input.value.trim();
        panel.innerHTML = q
          ? `<div class="autocomplete__empty">No items match "${MibUtil.escapeHtml(q)}"</div>`
          : '';
        panel.hidden = !q;
        return;
      }
      panel.innerHTML = results
        .map(
          (item, i) => `
        <button type="button" class="autocomplete__item" data-index="${i}" data-id="${item.id}">
          <span>
            <span class="autocomplete__name">${MibUtil.escapeHtml(item.name)}</span><br>
            <span class="autocomplete__cat">${MibUtil.escapeHtml(item.category)}</span>
          </span>
          <span class="autocomplete__add">+ Add</span>
        </button>`
        )
        .join('');
      panel.hidden = false;
    }

    function runSearch() {
      const excluded = getExcluded ? getExcluded() : new Set();
      render(query(input.value, 8, excluded));
    }

    const debounced = MibUtil.debounce(runSearch, 90);
    input.addEventListener('input', debounced);
    input.addEventListener('focus', runSearch);

    panel.addEventListener('click', (e) => {
      const btn = e.target.closest('.autocomplete__item');
      if (!btn) return;
      const item = currentResults.find((r) => r.id === btn.dataset.id);
      if (item) {
        onSelect(item);
        input.value = '';
        panel.innerHTML = '';
        panel.hidden = true;
        input.focus();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (panel.hidden || !currentResults.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = Math.min(activeIndex + 1, currentResults.length - 1);
        highlight();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = Math.max(activeIndex - 1, 0);
        highlight();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = currentResults[activeIndex] || currentResults[0];
        if (item) {
          onSelect(item);
          input.value = '';
          panel.innerHTML = '';
          panel.hidden = true;
        }
      } else if (e.key === 'Escape') {
        panel.hidden = true;
      }
    });

    function highlight() {
      [...panel.children].forEach((el, i) => {
        el.style.background = i === activeIndex ? 'var(--accent-soft)' : '';
      });
    }

    document.addEventListener('click', (e) => {
      if (!panel.contains(e.target) && e.target !== input) {
        panel.hidden = true;
      }
    });
  }

  return { query, attach };
})();
