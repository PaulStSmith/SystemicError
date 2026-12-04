/* Google site search, loaded only when the reader opens the search dialog. */
(() => {
  if (window.systemicSearchInitialized) return;
  const trigger = document.querySelector('.header-action');
  if (!trigger) return;
  window.systemicSearchInitialized = true;
  const base = new URL('.', document.currentScript.src);
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('site-search.css?v=2', base).href;
  document.head.append(style);
  const dialog = document.createElement('dialog');
  dialog.id = 'site-search-dialog';
  dialog.setAttribute('aria-labelledby', 'site-search-title');
  dialog.innerHTML = '<div class="site-search-heading"><h2 id="site-search-title">Search Systemic Error</h2><button class="site-search-close" type="button" aria-label="Close search" autofocus>×</button></div><p class="site-search-note">Search article text with Google, or <a class="site-search-archive">browse the archive by date</a>.</p><p class="site-search-status" role="status">Loading search…</p><div id="site-search-widget"></div>';
  dialog.querySelector('.site-search-archive').href = new URL('archive.html#search', base).href;
  document.body.append(dialog);
  dialog.querySelector('.site-search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  let opener = trigger;
  dialog.addEventListener('close', () => { document.documentElement.classList.remove('site-search-open'); opener.focus(); });
  const status = dialog.querySelector('.site-search-status');
  let started = false;
  let ready = false, pendingQuery = '';
  function executeQuery() {
    if (!ready || !pendingQuery) return;
    window.google.search.cse.element.getElement('systemic-site-search').execute(pendingQuery);
    pendingQuery = '';
  }
  function fail() {
    status.hidden = false;
    status.textContent = 'Google search could not load. Please refresh to try again, or use the archive link above.';
  }
  async function load() {
    if (started) return;
    started = true;
    try {
      const response = await fetch(new URL('site-search.json', base));
      if (!response.ok) throw new Error('Search configuration unavailable');
      const config = await response.json();
      if (!/^[a-zA-Z0-9:_-]+$/.test(config.engineId || '')) throw new Error('Missing search engine');
      const timeout = setTimeout(fail, 15000);
      window.__gcse = {
        parsetags: 'explicit',
        initializationCallback() {
          try {
            window.google.search.cse.element.render({
              div: 'site-search-widget', tag: 'search', gname: 'systemic-site-search',
              attributes: {autoSearchOnLoad: false, enableHistory: false, linkTarget: '_self', ivt: true}
            });
            clearTimeout(timeout);
            status.hidden = true;
            ready = true;
            executeQuery();
            if (dialog.open) dialog.querySelector('input.gsc-input')?.focus();
          } catch { clearTimeout(timeout); fail(); }
        }
      };
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://cse.google.com/cse.js?cx=' + encodeURIComponent(config.engineId);
      script.onerror = () => { clearTimeout(timeout); fail(); };
      document.head.append(script);
    } catch { fail(); }
  }
  trigger.textContent = 'Search the site ↗';
  trigger.href = new URL('archive.html#search', base).href;
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', dialog.id);
  function openSearch(query='', source=trigger) {
    opener = source;
    pendingQuery = query.trim();
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('site-search-open');
    load();
    executeQuery();
    dialog.querySelector('input.gsc-input')?.focus();
  }
  trigger.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openSearch();
  });
  for (const form of document.querySelectorAll('form[data-site-search]')) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      openSearch(form.querySelector('[name="q"]').value, form.querySelector('[name="q"]'));
    });
  }
})();
