/* ==========================================================================
   MibCraft — my-checklists.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('listGrid');
  const emptyState = document.getElementById('emptyState');
  const toast = document.getElementById('toast');

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  function render() {
    const all = MibStorage.getAllChecklists();
    const list = Object.values(all).sort((a, b) => new Date(b.dateCreated) - new Date(a.dateCreated));

    if (!list.length) {
      grid.innerHTML = '';
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';

    grid.innerHTML = list
      .map((c) => {
        const total = c.items.length;
        const done = c.items.filter((i) => i.collected >= i.need).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        return `
        <div class="card list-card" data-id="${c.id}">
          <div class="list-card__head">
            <span>
              <span class="list-card__name">${MibUtil.escapeHtml(c.name)}</span>
              <div class="list-card__date">${MibUtil.formatDate(c.dateCreated)} · ${total} item${total === 1 ? '' : 's'}</div>
            </span>
            <span class="list-card__pct">${pct}%</span>
          </div>
          <div class="segbar segbar--sm" data-mini></div>
          <div class="list-card__actions">
            <a class="btn btn--primary btn--sm" href="checklist.html?id=${encodeURIComponent(c.id)}">Continue</a>
            <button class="btn btn--secondary btn--sm" data-action="duplicate">Duplicate</button>
            <button class="btn btn--danger btn--sm" data-action="delete">Delete</button>
          </div>
        </div>`;
      })
      .join('');

    grid.querySelectorAll('.list-card').forEach((card) => {
      const id = card.dataset.id;
      const c = all[id];
      const total = c.items.length;
      const done = c.items.filter((i) => i.collected >= i.need).length;
      const frac = total ? done / total : 0;
      const el = card.querySelector('[data-mini]');
      el.style.setProperty('--seg-count', 16);
      el.innerHTML = '';
      const filled = Math.round(frac * 16);
      for (let i = 0; i < 16; i++) {
        const seg = document.createElement('div');
        seg.className = 'segbar__seg' + (i < filled ? ' is-filled' : '');
        el.appendChild(seg);
      }
    });
  }

  grid.addEventListener('click', (e) => {
    const dupBtn = e.target.closest('[data-action="duplicate"]');
    const delBtn = e.target.closest('[data-action="delete"]');
    if (dupBtn) {
      const id = dupBtn.closest('.list-card').dataset.id;
      MibStorage.duplicateChecklist(id);
      showToast('Checklist duplicated');
      render();
    } else if (delBtn) {
      const card = delBtn.closest('.list-card');
      const id = card.dataset.id;
      const checklist = MibStorage.getChecklist(id);
      if (!confirm(`Delete "${checklist.name}"? This can't be undone.`)) return;
      MibStorage.deleteChecklist(id);
      render();
    }
  });

  render();
});
