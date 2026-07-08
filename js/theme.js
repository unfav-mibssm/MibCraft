/* ==========================================================================
   MibCraft — theme.js
   Applies the saved theme before paint, and wires up any dark-mode toggle
   present on the page. Included on every page.
   ========================================================================== */

(function applyThemeEarly() {
  const theme = MibStorage.getTheme();
  document.documentElement.setAttribute('data-theme', theme);
})();

document.addEventListener('DOMContentLoaded', () => {
  const toggles = document.querySelectorAll('[data-theme-toggle]');
  const sync = () => {
    const theme = document.documentElement.getAttribute('data-theme');
    toggles.forEach((t) => {
      t.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    });
  };
  sync();

  toggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      MibStorage.setTheme(next);
      sync();
    });
  });
});

/* Small shared helpers used by multiple pages */
const MibUtil = {
  formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  },
  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },
  clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  },
  debounce(fn, wait) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  },
};
