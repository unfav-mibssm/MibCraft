/* ==========================================================================
   MibCraft — main.js (homepage only)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const lastId = MibStorage.getLastOpened();

  // Show the character image if one has been dropped into assets/images/,
  // otherwise silently keep the glyph placeholder — no broken-image icon.
  const brandImg = document.getElementById('brandImg');
  const brandGlyph = document.getElementById('brandGlyph');
  if (brandImg) {
    if (brandImg.complete && brandImg.naturalWidth > 0) {
      brandGlyph.style.display = 'none';
      brandImg.style.display = 'block';
    } else {
      brandImg.addEventListener('load', () => {
        brandGlyph.style.display = 'none';
        brandImg.style.display = 'block';
      });
      brandImg.addEventListener('error', () => brandImg.remove());
    }
  }

  const banner = document.getElementById('continueBanner');
  if (!lastId || !banner) return;

  const checklist = MibStorage.getChecklist(lastId);
  if (!checklist) return;

  const total = checklist.items.length;
  const done = checklist.items.filter((i) => i.collected >= i.need).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  banner.style.display = 'block';
  banner.innerHTML = `
    <a href="checklist.html?id=${encodeURIComponent(checklist.id)}" class="card" style="display:flex; align-items:center; justify-content:space-between; gap:12px; text-decoration:none;">
      <span>
        <span class="eyebrow">Continue where you left off</span>
        <span style="font-weight:800; font-size:1.05rem;">${MibUtil.escapeHtml(checklist.name)}</span>
      </span>
      <span class="progress-pct" style="font-size:1.3rem;">${pct}%</span>
    </a>
  `;
});
