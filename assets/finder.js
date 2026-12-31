// Search only the tools already rendered on this page. No requests or history.
(() => {
  const finder = document.querySelector('.finder');
  const input = finder.querySelector('input');
  const matches = finder.querySelector('.matches');
  const results = matches.querySelector('nav');
  const status = matches.querySelector('[role=status]');
  const shortcuts = document.querySelector('.tasks');
  const aliases = {
    Wake: 'chatgpt dot webhook inbox mcp feedback classification events plugin',
    GhostKey: 'privacy hide credentials calls screen share api key secrets password',
    Usual: 'performance monitor ram memory usage slow computer processes',
    UmbraMail: 'chrome extension gmail email outlook dark mode',
  };
  const tools = [...document.querySelectorAll('#products h2 a, #free .kit > a')].map(link => {
    const title = (link.querySelector('h3') || link).textContent.trim();
    const description = (link.closest('article') || link).querySelector('p').textContent;
    const url = new URL(link.href);
    const text = [title, description, aliases[title], url.pathname.replace(/[-/]/g, ' ')].join(' ').toLowerCase();
    return { title, text, href: link.href };
  });

  function update() {
    const query = input.value.toLowerCase().trim();
    matches.hidden = !query;
    shortcuts.hidden = !!query;
    results.replaceChildren();
    if (!query) return;
    const words = query.split(/\s+/);
    const hits = tools.filter(t => words.every(word => t.text.includes(word)));
    hits.sort((a,b) => Number(b.title.toLowerCase().includes(query)) - Number(a.title.toLowerCase().includes(query)));
    status.textContent = hits.length ? hits.length + (hits.length === 1 ? ' tool' : ' tools') : 'No matches. Try “logo”, “CPU” or “API”.';
    for (const hit of hits) {
      const link = document.createElement('a');
      link.textContent = hit.title;
      link.href = hit.href;
      results.append(link);
    }
  }
  input.addEventListener('input', update);
  finder.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      input.value = '';
      update();
      input.focus();
    } else if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      results.firstElementChild?.click();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const links = [input, ...results.children];
      if (links.length < 2) return;
      e.preventDefault();
      const next = links.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      links[(next + links.length) % links.length].focus();
    }
  });
  finder.hidden = false;
  window.addEventListener('pageshow', update);
  update();
})();
