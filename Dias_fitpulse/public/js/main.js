// Small browser-side helpers. All real validation happens on the server.
document.addEventListener('DOMContentLoaded', () => {
  // --- Mobile navigation toggle ---
  const toggle = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-nav]');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  // --- Close flash messages ---
  document.querySelectorAll('[data-flash-close]').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('[data-flash]').remove());
  });

  // --- Workout form: add / remove exercise rows ---
  const list = document.querySelector('[data-entries]');
  const template = document.querySelector('[data-entry-template]');
  const addBtn = document.querySelector('[data-add-entry]');

  if (list && template && addBtn) {
    // Use a growing counter so new rows never reuse the index of an existing row.
    let nextIndex = list.querySelectorAll('[data-entry-row]').length;

    addBtn.addEventListener('click', () => {
      const html = template.innerHTML.replace(/__INDEX__/g, String(nextIndex));
      nextIndex += 1;
      list.insertAdjacentHTML('beforeend', html);
      list.lastElementChild.querySelector('select').focus();
    });

    list.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-remove-entry]');
      if (!btn) return;
      const rows = list.querySelectorAll('[data-entry-row]');
      if (rows.length > 1) {
        btn.closest('[data-entry-row]').remove();
      } else {
        // Keep at least one row: just clear it.
        rows[0].querySelectorAll('input, select').forEach((el) => { el.value = ''; });
      }
    });
  }

  // --- Character counters for textareas with a maxlength ---
  document.querySelectorAll('textarea[data-counter][maxlength]').forEach((area) => {
    const counter = document.createElement('div');
    counter.className = 'counter';
    area.after(counter);
    const update = () => { counter.textContent = `${area.value.length} / ${area.maxLength}`; };
    area.addEventListener('input', update);
    update();
  });
});
