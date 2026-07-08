/* ==========================================================================
   MibCraft — checklist.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  const els = {
    title: document.getElementById('checklistTitle'),
    viewMode: document.getElementById('viewMode'),
    editMode: document.getElementById('editMode'),
    editBottomBar: document.getElementById('editBottomBar'),
    editToggleBtn: document.getElementById('editToggleBtn'),
    progressPct: document.getElementById('progressPct'),
    progressLabel: document.getElementById('progressLabel'),
    mainSegbar: document.getElementById('mainSegbar'),
    materialsList: document.getElementById('materialsList'),
    emptyChecklist: document.getElementById('emptyChecklist'),
    copyBtn: document.getElementById('copyBtn'),
    resetBtn: document.getElementById('resetBtn'),
    editBtn: document.getElementById('editBtn'),
    deleteBtn: document.getElementById('deleteBtn'),
    editName: document.getElementById('editName'),
    editSearch: document.getElementById('editSearch'),
    editPanel: document.getElementById('editAutocompletePanel'),
    editItemsList: document.getElementById('editItemsList'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),
    saveEditBtn: document.getElementById('saveEditBtn'),
    toast: document.getElementById('toast'),
  };

  let checklist = id ? MibStorage.getChecklist(id) : null;

  if (!checklist) {
    els.title.textContent = 'Not found';
    els.viewMode.innerHTML = `
      <div class="empty-state craft-grid-bg">
        <div class="empty-state__title">Checklist not found</div>
        <p class="empty-state__desc">It may have been deleted, or the link is incorrect.</p>
        <a class="btn btn--primary" href="my-checklists.html">Back to My Checklists</a>
      </div>`;
    return;
  }

  MibStorage.setLastOpened(checklist.id);

  let editDraft = null; // working copy while editing

  function buildSegbar(el, filledCount, totalCount) {
    el.style.setProperty('--seg-count', totalCount);
    el.innerHTML = '';
    for (let i = 0; i < totalCount; i++) {
      const seg = document.createElement('div');
      seg.className = 'segbar__seg' + (i < filledCount ? ' is-filled' : '');
      el.appendChild(seg);
    }
  }

  function renderView() {
    els.title.textContent = checklist.name;
    const total = checklist.items.length;
    const done = checklist.items.filter((i) => i.collected >= i.need).length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    els.progressPct.textContent = pct + '%';
    els.progressLabel.textContent = `${done} of ${total} completed`;
    const segCount = 20;
    buildSegbar(els.mainSegbar, Math.round((pct / 100) * segCount), segCount);

    if (!total) {
      els.materialsList.innerHTML = '';
      els.emptyChecklist.style.display = 'block';
    } else {
      els.emptyChecklist.style.display = 'none';
      els.materialsList.innerHTML = checklist.items
        .map((it) => {
          const isComplete = it.collected >= it.need;
          return `
          <div class="material-card ${isComplete ? 'is-complete' : ''}" data-entry="${it.entryId}">
            <div class="material-card__top">
              <span class="material-card__name">
                <span class="txt">${MibUtil.escapeHtml(it.name)}</span>
                ${isComplete ? `<span class="check-badge">✓</span>` : ''}
              </span>
              <span class="material-card__need">Need ${it.need}</span>
            </div>
            <div class="segbar segbar--sm" data-mini></div>
            <div class="stepper">
              <button type="button" class="stepper__btn" data-action="dec" aria-label="Decrease collected">−</button>
              <div class="stepper__track">
                <input type="number" class="stepper__value" min="0" value="${it.collected}" data-action="value" aria-label="Collected amount">
              </div>
              <button type="button" class="stepper__btn" data-action="inc" aria-label="Increase collected">+</button>
            </div>
          </div>`;
        })
        .join('');

      // fill in mini segbars after insertion
      els.materialsList.querySelectorAll('.material-card').forEach((card) => {
        const entryId = card.dataset.entry;
        const it = checklist.items.find((x) => x.entryId === entryId);
        const frac = it.need ? MibUtil.clamp(it.collected / it.need, 0, 1) : 0;
        buildSegbar(card.querySelector('[data-mini]'), Math.round(frac * 12), 12);
      });
    }
  }

  function persist() {
    MibStorage.updateChecklist(checklist);
  }

  function setCollected(entryId, value) {
    const it = checklist.items.find((x) => x.entryId === entryId);
    if (!it) return;
    it.collected = Math.max(0, value);
    persist();
    renderView();
  }

  els.materialsList.addEventListener('click', (e) => {
    const btn = e.target.closest('.stepper__btn');
    if (!btn) return;
    const entryId = btn.closest('.material-card').dataset.entry;
    const it = checklist.items.find((x) => x.entryId === entryId);
    const delta = btn.dataset.action === 'inc' ? 1 : -1;
    setCollected(entryId, it.collected + delta);
  });

  els.materialsList.addEventListener('change', (e) => {
    if (e.target.dataset.action !== 'value') return;
    const entryId = e.target.closest('.material-card').dataset.entry;
    let val = parseInt(e.target.value, 10);
    if (isNaN(val) || val < 0) val = 0;
    setCollected(entryId, val);
  });

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('is-visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.remove('is-visible'), 1800);
  }

  els.copyBtn.addEventListener('click', async () => {
    const text = checklist.items.map((it) => `${it.name} ×${it.need}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast('Materials copied to clipboard');
    } catch (err) {
      showToast('Could not copy — try again');
    }
  });

  els.resetBtn.addEventListener('click', () => {
    if (!confirm('Reset all collected amounts on this checklist back to zero?')) return;
    checklist = MibStorage.resetProgress(checklist.id);
    renderView();
    showToast('Progress reset');
  });

  els.deleteBtn.addEventListener('click', () => {
    if (!confirm(`Delete "${checklist.name}"? This can't be undone.`)) return;
    MibStorage.deleteChecklist(checklist.id);
    window.location.href = 'my-checklists.html';
  });

  // ---------------- Edit mode ----------------

  function enterEdit() {
    editDraft = JSON.parse(JSON.stringify(checklist));
    els.editName.value = editDraft.name;
    renderEditList();
    els.viewMode.style.display = 'none';
    els.editMode.style.display = 'block';
    els.editBottomBar.style.display = 'flex';
    els.editToggleBtn.style.visibility = 'hidden';
    document.getElementById('pageRoot').classList.add('page--fab-space');
  }

  function exitEdit() {
    editDraft = null;
    els.viewMode.style.display = 'block';
    els.editMode.style.display = 'none';
    els.editBottomBar.style.display = 'none';
    els.editToggleBtn.style.visibility = 'visible';
    document.getElementById('pageRoot').classList.remove('page--fab-space');
  }

  function renderEditList() {
    if (!editDraft.items.length) {
      els.editItemsList.innerHTML = `<div class="empty-state craft-grid-bg"><div class="empty-state__title">No materials</div><p class="empty-state__desc">Search above to add some.</p></div>`;
      return;
    }
    els.editItemsList.innerHTML = editDraft.items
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

  els.editItemsList.addEventListener('input', (e) => {
    if (e.target.dataset.role !== 'qty') return;
    const idx = Number(e.target.closest('.selected-item').dataset.index);
    let val = parseInt(e.target.value, 10);
    if (isNaN(val) || val < 1) val = 1;
    editDraft.items[idx].need = val;
  });

  els.editItemsList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-role="remove"]');
    if (!btn) return;
    const idx = Number(btn.closest('.selected-item').dataset.index);
    editDraft.items.splice(idx, 1);
    renderEditList();
  });

  MibSearch.attach({
    input: els.editSearch,
    panel: els.editPanel,
    getExcluded: () => new Set(editDraft ? editDraft.items.map((i) => i.itemId) : []),
    onSelect: (item) => {
      editDraft.items.push({ entryId: MibStorage.uid(), itemId: item.id, name: item.name, need: 1, collected: 0 });
      renderEditList();
    },
  });

  els.editBtn.addEventListener('click', enterEdit);
  els.editToggleBtn.addEventListener('click', enterEdit);
  els.cancelEditBtn.addEventListener('click', exitEdit);

  els.saveEditBtn.addEventListener('click', () => {
    editDraft.name = els.editName.value.trim() || 'Untitled Checklist';
    checklist = editDraft;
    persist();
    exitEdit();
    renderView();
    showToast('Checklist updated');
  });

  renderView();
});
