/* ==========================================================================
   MibCraft — storage.js
   Every read/write to localStorage lives here so the rest of the app never
   touches the browser API directly. Keeps the storage schema in one place,
   ready to swap for export/import or a backend later without touching
   any page logic.
   ========================================================================== */

const MibStorage = (() => {
  const KEYS = {
    CHECKLISTS: 'mibcraft:checklists',
    THEME: 'mibcraft:theme',
    LAST_OPENED: 'mibcraft:lastOpened',
    DRAFT: 'mibcraft:draft',
  };

  function safeParse(raw, fallback) {
    if (raw === null || raw === undefined) return fallback;
    try {
      return JSON.parse(raw);
    } catch (err) {
      console.error('MibStorage: failed to parse stored value', err);
      return fallback;
    }
  }

  function uid() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }

  // ---- Checklists ----------------------------------------------------

  function getAllChecklists() {
    return safeParse(localStorage.getItem(KEYS.CHECKLISTS), {});
  }

  function saveAllChecklists(map) {
    localStorage.setItem(KEYS.CHECKLISTS, JSON.stringify(map));
  }

  function getChecklist(id) {
    const all = getAllChecklists();
    return all[id] || null;
  }

  function createChecklist(name, items) {
    const all = getAllChecklists();
    const id = uid();
    const checklist = {
      id,
      name: name && name.trim() ? name.trim() : 'Untitled Checklist',
      dateCreated: new Date().toISOString(),
      items: items.map((it) => ({
        entryId: uid(),
        itemId: it.itemId,
        name: it.name,
        need: Math.max(1, Number(it.need) || 1),
        collected: 0,
      })),
    };
    all[id] = checklist;
    saveAllChecklists(all);
    clearDraft();
    setLastOpened(id);
    return checklist;
  }

  function updateChecklist(checklist) {
    const all = getAllChecklists();
    all[checklist.id] = checklist;
    saveAllChecklists(all);
  }

  function deleteChecklist(id) {
    const all = getAllChecklists();
    delete all[id];
    saveAllChecklists(all);
    if (getLastOpened() === id) clearLastOpened();
  }

  function duplicateChecklist(id) {
    const all = getAllChecklists();
    const src = all[id];
    if (!src) return null;
    const newId = uid();
    const copy = {
      ...src,
      id: newId,
      name: src.name + ' (Copy)',
      dateCreated: new Date().toISOString(),
      items: src.items.map((it) => ({ ...it, entryId: uid(), collected: 0 })),
    };
    all[newId] = copy;
    saveAllChecklists(all);
    return copy;
  }

  function resetProgress(id) {
    const checklist = getChecklist(id);
    if (!checklist) return null;
    checklist.items = checklist.items.map((it) => ({ ...it, collected: 0 }));
    updateChecklist(checklist);
    return checklist;
  }

  // ---- Theme ------------------------------------------------------------

  function getTheme() {
    return localStorage.getItem(KEYS.THEME) || 'dark';
  }

  function setTheme(theme) {
    localStorage.setItem(KEYS.THEME, theme);
  }

  // ---- Last opened --------------------------------------------------

  function getLastOpened() {
    return localStorage.getItem(KEYS.LAST_OPENED);
  }

  function setLastOpened(id) {
    localStorage.setItem(KEYS.LAST_OPENED, id);
  }

  function clearLastOpened() {
    localStorage.removeItem(KEYS.LAST_OPENED);
  }

  // ---- In-progress draft (Create Checklist page) ------------------------

  function getDraft() {
    return safeParse(localStorage.getItem(KEYS.DRAFT), null);
  }

  function saveDraft(draft) {
    localStorage.setItem(KEYS.DRAFT, JSON.stringify(draft));
  }

  function clearDraft() {
    localStorage.removeItem(KEYS.DRAFT);
  }

  return {
    uid,
    getAllChecklists,
    getChecklist,
    createChecklist,
    updateChecklist,
    deleteChecklist,
    duplicateChecklist,
    resetProgress,
    getTheme,
    setTheme,
    getLastOpened,
    setLastOpened,
    clearLastOpened,
    getDraft,
    saveDraft,
    clearDraft,
  };
})();
