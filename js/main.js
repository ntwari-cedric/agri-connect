const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => Number(n).toLocaleString('en-US') + ' RWF';
const options = list => list.map(x => `<option>${esc(x)}</option>`).join('');

function toast(text, bad) {
  const t = $('#toast'); t.textContent = text;
  t.className = bad ? 'show error' : 'show';
  clearTimeout(t.timer); t.timer = setTimeout(() => t.className = '', 2500);
}

// Every product has a photo: the seller's upload, or the photo from its Wikipedia article
const WIKI = { Maize:'Maize', Beans:'Bean', Potatoes:'Potato', Tomatoes:'Tomato', Rice:'Rice', Onions:'Onion', Cassava:'Cassava',
  'Sweet Potatoes':'Sweet_potato', 'Irish Potatoes':'Potato', Bananas:'Banana' };
const photos = {};
const photoUrl = p => photos[p] ||= fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + WIKI[p])
  .then(r => r.json()).then(d => d.thumbnail.source).catch(() => { delete photos[p]; return ''; });
const picture = l => `<img ${l.image ? `src="${esc(l.image)}"` : `data-wiki="${esc(l.product)}"`} alt="${esc(l.product)}">`;
new MutationObserver(() => document.querySelectorAll('img[data-wiki]').forEach(i => {
  const p = i.dataset.wiki; i.removeAttribute('data-wiki');
  photoUrl(p).then(u => { if (u) i.src = u; });
})).observe(document.body, { childList:true, subtree:true });

const statCards = list => list.map(([t,v,i]) => `<div class="card stat"><i class="fa-solid fa-${i}"></i><span>${t}</span><b>${v}</b></div>`).join('');

function chart(title, data, line) {
  const max = Math.max(...data.map(d => d[1]), 1), w = 300 / (data.length || 1);
  const pts = data.map((d,i) => [i*w + w/2, 120 - d[1]/max*105, d]);
  const marks = line
    ? `<polyline fill="none" stroke="#43a047" stroke-width="3" points="${pts.map(p => p[0]+','+p[1]).join(' ')}"/>` +
      pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#43a047"><title>${p[2][0]}: ${p[2][1]}</title></circle>`).join('')
    : pts.map(p => `<rect x="${p[0]-w*.3}" y="${p[1]}" width="${w*.6}" height="${120-p[1]}" rx="4" fill="#43a047"><title>${p[2][0]}: ${p[2][1]}</title></rect>`).join('');
  const labels = pts.map(p => `<text x="${p[0]}" y="138" text-anchor="middle">${String(p[2][0]).slice(0,5)}</text>`).join('');
  return `<div class="card"><h3>${title}</h3><svg viewBox="0 0 300 145" role="img" aria-label="${title}">${marks}${labels}</svg></div>`;
}

const theme = t => {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('fmTheme', t); } catch (e) {}
};
const themeButton = document.createElement('button');
themeButton.id = 'theme'; themeButton.textContent = '🌓'; themeButton.title = 'Light or dark mode';
themeButton.onclick = () => theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
document.body.append(themeButton);
try { theme(localStorage.getItem('fmTheme') || 'light'); } catch (e) {}

function show(id) {
  if (!document.getElementById(id)?.matches('section')) id = document.querySelector('section').id;
  document.querySelectorAll('section').forEach(s => s.classList.toggle('active', s.id === id));
  document.querySelectorAll('nav [data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === id));
  $('aside').classList.remove('open'); $('#menu').classList.remove('open');
  history.replaceState(null, '', '#' + id);
}

if ($('aside')) {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-view]');
    if (b) show(b.dataset.view);
  });
  $('#menu').onclick = () => { $('aside').classList.toggle('open'); $('#menu').classList.toggle('open'); };
  $('#logout').onclick = () => Auth.logout();
  show(location.hash.slice(1));
}

const me = Auth.user();
if ($('#profileForm') && me) {
  const f = $('#profileForm'), keys = ['fullName','phone','email','location'];
  [...keys, 'role'].forEach(k => f.elements[k].value = me[k]);
  f.onsubmit = e => {
    e.preventDefault();
    const d = DB.load(), u = d.users.find(x => x.id === me.id);
    const next = Object.fromEntries(keys.map(k => [k, f.elements[k].value.trim()]));
    if (keys.some(k => !next[k])) return toast('Fill in every field', true);
    const clean = p => p.replace(/\s/g,'');
    if (d.users.some(x => x.id !== u.id && (x.email.toLowerCase() === next.email.toLowerCase() || clean(x.phone) === clean(next.phone))))
      return toast('That email or phone is already used', true);
    Object.assign(u, next); DB.save(d); toast('Profile saved');
  };
}

if ($('#loginForm')) {
  if (Auth.user()) location.replace(Auth.home());
  const f = $('#loginForm');
  $('#eye').onclick = () => { const p = f.elements.password; p.type = p.type === 'password' ? 'text' : 'password'; };
  f.onsubmit = e => {
    e.preventDefault();
    const ok = Auth.login(f.elements.username.value.trim(), f.elements.password.value);
    $('#msg').className = ok ? 'ok' : '';
    $('#msg').textContent = ok ? 'Login successful. Redirecting...' : 'Incorrect username or password.';
    if (ok) setTimeout(() => location.href = Auth.home(), 500);
  };
}
