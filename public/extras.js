// Prompts, hook templates, sharing, feedback and cookie consent. Card text is never read for sending.
(function () {
  const SITE = 'https://cards.agakash.com';
  const GA = 'G-6NCCQH7WKZ', CLARITY = 'zol5y7e0bf';
  const HOOKS = [
    'I was wrong about [topic]. Here is what changed my mind.',
    '[Number] months of [work] taught me one thing about [topic].',
    'Most teams check [obvious thing]. Few check [thing that matters].',
    '[Company or person] did [surprising action]. The lesson is bigger than it looks.',
    'Before you [common decision], ask these [number] questions.',
    'The cheapest way to [goal] is one most people skip.',
    'This [small detail] decides whether [outcome] works.',
    'You do not need [popular thing] to [goal]. You need [simpler thing].',
    'Here is the [checklist, rule or test] I use before every [task].',
    '[Number] looked like good news. Then I read the line under it.',
  ];
  const $ = (id) => document.getElementById(id);
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  // Build elements without innerHTML.
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter(Boolean));
    return n;
  }
  const slot = () => $('prompt');
  const show = (...kids) => slot().replaceChildren(el('div', { class: 'box' },
    el('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: () => { set('pcm:quiet', String(Date.now() + 30 * 864e5)); slot().replaceChildren(); } }, '\u00d7'), ...kids));

  async function post(path, body) {
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  // ---------- share ----------
  function shareRow() {
    const text = 'Turn a post into a card or carousel, free: ';
    const link = (label, href) => el('a', { class: 'btn ghost small', href, target: '_blank', rel: 'noopener' }, label);
    return el('div', { class: 'share' },
      link('WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(text + SITE)),
      link('LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(SITE)),
      link('X', 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SITE)),
      el('button', { class: 'btn ghost small', type: 'button', onclick: (e) => { navigator.clipboard.writeText(SITE).then(() => { e.target.textContent = 'Copied'; }); } }, 'Copy link'),
      link('Help with content or career', 'https://topmate.io/agakash/'));
  }

  // ---------- reward ----------
  function templates() {
    show(el('h3', {}, 'Your 10 hook templates'), el('p', {}, 'Press Use to put one at the top of your post, then fill the brackets.'),
      el('ol', {}, ...HOOKS.map(h => el('li', {}, h + ' ', el('button', { class: 'btn ghost small', type: 'button', onclick: () => window.cardMaker.useHook(h) }, 'Use')))),
      shareRow());
  }

  function details(id, token) {
    const name = el('input', { type: 'text', placeholder: 'Your name', autocomplete: 'name', maxlength: '120' });
    const phone = el('input', { type: 'tel', placeholder: 'Phone (optional)', autocomplete: 'tel', maxlength: '24' });
    show(el('h3', {}, 'Unlocked. What should we call you?'), el('p', {}, 'Both are optional.'),
      el('form', { onsubmit: async (e) => {
        e.preventDefault();
        try { if (name.value || phone.value) await post('/api/lead/details', { id, token, name: name.value, phone: phone.value }); } catch (err) {}
        templates();
      } }, name, phone, el('button', { class: 'btn', type: 'submit' }, 'Show my templates')));
  }

  function emailForm(title, intro) {
    const email = el('input', { type: 'email', placeholder: 'you@example.com', autocomplete: 'email', required: true, maxlength: '200' });
    const trap = el('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', hidden: true });
    const ok = el('input', { type: 'checkbox' });
    const note = el('p', {});
    const btn = el('button', { class: 'btn', type: 'submit' }, 'Get the templates');
    show(el('h3', {}, title), el('p', {}, intro),
      el('form', { onsubmit: async (e) => {
        e.preventDefault(); btn.disabled = true;
        try {
          const r = await post('/api/lead', { email: email.value, contactOk: ok.checked, website: trap.value });
          set('pcm:unlocked', '1'); brandRow();
          if (r.id) details(r.id, r.token); else templates();
        } catch (err) { btn.disabled = false; note.textContent = 'That did not save. Check the email and try again.'; }
      } }, email, trap,
        el('label', { class: 'check' }, ok, el('span', {}, 'You may contact me about other products and services (optional).')),
        btn, note),
      el('p', {}, 'We save your email, plus city and country estimated from your connection. ', el('a', { href: '/privacy' }, 'Privacy')),
      shareRow());
  }

  function ratingForm() {
    const comment = el('input', { type: 'text', placeholder: 'What should be better? (optional)', maxlength: '500' });
    const send = async (useful) => {
      set('pcm:rated', '1');
      try { await post('/api/feedback', { useful, comment: comment.value }); } catch (e) {}
      show(el('h3', {}, 'Thank you.'), shareRow());
    };
    show(el('h3', {}, 'Was this useful?'), comment,
      el('div', { class: 'share' },
        el('button', { class: 'btn small', type: 'button', onclick: () => send(true) }, 'Yes'),
        el('button', { class: 'btn ghost small', type: 'button', onclick: () => send(false) }, 'Not really')));
  }

  // One prompt at a time, after a download. Downloads are never blocked.
  let last = 0;
  window.addEventListener('card:saved', () => {
    if (Date.now() - last < 5000) return;
    last = Date.now();
    const n = Number(get('pcm:downloads') || 0) + 1; set('pcm:downloads', String(n));
    if (Date.now() < Number(get('pcm:quiet') || 0)) return;
    if (!get('pcm:unlocked') && n !== 2) emailForm('Your file is ready. Want 10 hook templates?', 'Free, shown right away. It also unlocks your brand colour.');
    else if (!get('pcm:rated') && n >= 2) ratingForm();
    else show(el('h3', {}, 'Your file is ready.'), el('p', {}, 'Know someone who posts? Share the tool.'), shareRow());
  });

  // ---------- brand colour and templates button ----------
  function brandRow() {
    const row = $('brandRow');
    if (!get('pcm:unlocked')) {
      row.replaceChildren(el('button', { class: 'btn ghost small', type: 'button', onclick: () => emailForm('Unlock your brand colour', 'Enter your email to get your own colour and 10 hook templates.') }, 'Unlock brand colour and 10 hook templates'));
      return;
    }
    row.replaceChildren(
      el('label', { class: 'check' }, el('input', { type: 'color', value: window.cardMaker.accent() || '#1D9BF0', oninput: (e) => window.cardMaker.setAccent(e.target.value) }), el('span', {}, 'Brand colour')),
      el('button', { class: 'btn ghost small', type: 'button', onclick: templates }, 'Hook templates'));
  }
  brandRow();

  // ---------- cookie consent (same rules as agakash.com) ----------
  const CK = 'cookie-consent';
  function needsOptIn() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (!tz || tz === 'UTC' || tz.startsWith('Etc/')) return true;
      return tz.startsWith('Europe/') || /^Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)$/.test(tz) || tz === 'Asia/Nicosia' || tz === 'Arctic/Longyearbyen';
    } catch (e) { return true; }
  }
  let loaded = false;
  function loadTracking() {
    if (loaded) return;
    loaded = true;
    if (location.hostname !== 'cards.agakash.com') return; // local previews send nothing
    const add = (src) => document.head.appendChild(el('script', { async: true, src }));
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA);
    add('https://www.googletagmanager.com/gtag/js?id=' + GA);
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    add('https://www.clarity.ms/tag/' + CLARITY);
    window.clarity('consent');
  }
  function choose(value) {
    set(CK, value);
    document.querySelector('.consent')?.remove();
    if (value === 'accepted') return loadTracking();
    if (!loaded) return;
    const host = location.hostname;
    for (const c of document.cookie.split(';')) {
      const name = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_clck|_clsk|CLID|MUID|ANONCHK|SM)/.test(name)) continue;
      for (const d of ['', host, '.' + host, '.agakash.com']) document.cookie = `${name}=; Max-Age=0; path=/${d ? '; domain=' + d : ''}`;
    }
    location.reload();
  }
  function banner(mode) {
    document.querySelector('.consent')?.remove();
    const button = (label, value, ghost) => el('button', { class: 'btn small' + (ghost ? ' ghost' : ''), type: 'button', onclick: () => choose(value) }, label);
    document.body.appendChild(el('div', { class: 'consent', role: 'dialog', 'aria-label': 'Cookies' },
      el('span', {}, mode === 'notice' ? 'This site uses analytics cookies to see what is useful. No ads. ' : 'May we use analytics cookies to see what is useful? No ads. ', el('a', { href: '/privacy' }, mode === 'notice' ? 'Privacy and settings' : 'Privacy')),
      ...(mode === 'notice' ? [button('OK', 'accepted')] : [button('Accept', 'accepted'), button('No thanks', 'declined', true)])));
  }
  $('cookieSettings').addEventListener('click', () => banner('choice'));
  const consent = get(CK);
  if (consent === 'accepted') loadTracking();
  else if (consent !== 'declined') {
    if (needsOptIn()) banner('choice');
    else { loadTracking(); banner('notice'); }
  }
})();
