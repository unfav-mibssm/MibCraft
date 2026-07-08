/* ==========================================================================
   MibCraft — create.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const nameInput = document.getElementById('checklistName');
  const searchInput = document.getElementById('itemSearch');
  const panel = document.getElementById('autocompletePanel');
  const listEl = document.getElementById('selectedList');
  const emptyEl = document.getElementById('emptySelected');
  const createBtn = document.getElementById('createBtn');

  // Restore any in-progress draft so users don't lose work navigating away.
  let draft = MibStorage.getDraft() || { name: '', items: [] };
  nameInput.value = draft.name || '';

  function persistDraft() {
    draft.name = nameInput.value;
    MibStorage.saveDraft(draft);
  }

  function render() {
    if (!draft.items.length) {
      listEl.innerHTML = '';
      emptyEl.style.display = 'block';
      createBtn.disabled = true;
      return;
    }
    emptyEl.style.display = 'none';
    createBtn.disabled = false;
    listEl.innerHTML = draft.items
      .map(
        (it, i) => `
      <div class="selected-item" data-index="${i}">
        <span class="selected-item__name">${MibUtil.escapeHtml(it.name)}</span>
        <input type="number" min="1" max="99999" class="selected-item__qty" value="${it.need}" data-role="qty" aria-label="Quantity for ${MibUtil.escapeHtml(it.name)}">
        <button type="button" class="selected-item__remove" data-role="remove" aria-label="Remove ${MibUtil.escapeHtml(it.name)}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>`
      )
      .join('');
  }

  render();

  nameInput.addEventListener('input', persistDraft);

  MibSearch.attach({
    input: searchInput,
    panel,
    getExcluded: () => new Set(draft.items.map((i) => i.itemId)),
    onSelect: (item) => {
      draft.items.push({ itemId: item.id, name: item.name, need: 1 });
      persistDraft();
      render();
      // scroll new row into view on small screens
      requestAnimationFrame(() => {
        const last = listEl.lastElementChild;
        if (last) last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    },
  });

  listEl.addEventListener('input', (e) => {
    if (e.target.dataset.role !== 'qty') return;
    const row = e.target.closest('.selected-item');
    const idx = Number(row.dataset.index);
    let val = parseInt(e.target.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    draft.items[idx].need = val;
    persistDraft();
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-role="remove"]');
    if (!btn) return;
    const row = btn.closest('.selected-item');
    const idx = Number(row.dataset.index);
    draft.items.splice(idx, 1);
    persistDraft();
    render();
  });

  createBtn.addEventListener('click', () => {
    if (!draft.items.length) return;
    const checklist = MibStorage.createChecklist(nameInput.value, draft.items);
    window.location.href = `checklist.html?id=${encodeURIComponent(checklist.id)}`;
  });
});
