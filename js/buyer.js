const active = () => DB.load().listings.filter(l => l.quantity > 0);
const wa = p => p.replace(/\D/g,'');
const contact = f => `<a class="btn" href="tel:${esc(f.phone.replace(/\s/g,''))}">Call Farmer</a>
  <a class="btn orange" href="https://wa.me/${wa(f.phone)}" target="_blank" rel="noopener">WhatsApp Farmer</a>`;
const profileLink = f => `<a class="btn" href="farmer-profile.html?id=${f.id}">View Farmer</a>`;

function productCard(l, onProfile) {
  const f = DB.user(l.farmerId);
  return `<article class="card item">${picture(l)}<h3>${esc(l.product)}</h3><span class="badge">${esc(l.type)}</span>
    <span>${esc(f.fullName)}, ${esc(f.location)}</span><span>${l.quantity} ${l.unit} available</span>
    <span class="price">${money(l.price)} / ${l.unit}</span>
    ${onProfile ? `<small>${esc(l.description)}</small>` : `<div class="row">${profileLink(f)}
    <a class="btn orange" href="https://wa.me/${wa(f.phone)}" target="_blank" rel="noopener">Contact Farmer</a></div>`}</article>`;
}

function search() {
  const v = id => $('#'+id).value.trim(), q = v('q').toLowerCase();
  const list = active().filter(l => l.product.toLowerCase().includes(q)
    && (!v('type') || l.type === v('type'))
    && (!v('location') || DB.user(l.farmerId).location === v('location'))
    && (!v('min') || l.price >= +v('min')) && (!v('max') || l.price <= +v('max')));
  const cheap = (a,b) => a.price - b.price || b.quantity - a.quantity;
  list.sort({ low:cheap, high:(a,b) => b.price - a.price || b.quantity - a.quantity,
    stock:(a,b) => b.quantity - a.quantity || a.price - b.price }[v('sort')]);
  $('#results').innerHTML = list.map(l => productCard(l)).join('') || '<p>No products found. Try another name or clear the filters.</p>';

  // Compare only the same product in the same unit
  const groups = {};
  if (q) list.forEach(l => (groups[`${l.product} per ${l.unit}`] ||= []).push(l));
  $('#compare').innerHTML = Object.entries(groups).filter(([,g]) => g.length > 1).map(([title, g]) => {
    g.sort(cheap);
    return `<div class="card table"><h2>Compare farmers: ${title}</h2><table><tr><th>Farmer</th><th>Type</th><th>Stock</th><th>Unit</th><th>Price</th></tr>
      ${g.map(l => `<tr class="${l.price === g[0].price ? 'best' : ''}"><td>${esc(DB.user(l.farmerId).fullName)}</td><td>${esc(l.type)}</td>
      <td>${l.quantity}</td><td>${l.unit}</td><td>${money(l.price)}${l.price === g[0].price ? ' (cheapest)' : ''}</td></tr>`).join('')}</table></div>`;
  }).join('');
}

function home() {
  const list = active(), farmers = DB.load().users.filter(u => u.role === 'seller');
  $('#stats').innerHTML = statCards([['Available products',list.length,'basket-shopping'],['Registered farmers',farmers.length,'users']]);
  const names = [...new Set(list.filter(l => l.unit === 'kg').map(l => l.product))];
  const of = p => list.filter(l => l.product === p && l.unit === 'kg');
  $('#charts').innerHTML = chart('Lowest price per kg (RWF)', names.map(p => [p, Math.min(...of(p).map(l => l.price))])) +
    chart('Stock per product (kg)', names.map(p => [p, of(p).reduce((s,l) => s + l.quantity, 0)]), true);
  $('#farmerList').innerHTML = farmers.map(f => `<article class="card item"><h3>${esc(f.fullName)}</h3><span>${esc(f.location)}</span>
    <span>${list.filter(l => l.farmerId === f.id).length} active listings</span><div class="row">${profileLink(f)}</div></article>`).join('');
}

if ($('#results')) {
  $('#type').innerHTML += options([...new Set(Object.values(TYPES).flat())]);
  $('#location').innerHTML += options([...new Set(DB.load().users.filter(u => u.role === 'seller').map(u => u.location))]);
  $('.filters').addEventListener('input', search);
  $('#heroSearch').onsubmit = e => {
    e.preventDefault(); $('#q').value = e.target.elements.q.value; search(); show('browse');
  };
  window.addEventListener('storage', () => { home(); search(); });
  home(); search();
}

if ($('#farmer')) {
  const f = DB.user(new URLSearchParams(location.search).get('id'));
  const list = f ? active().filter(l => l.farmerId === f.id) : [];
  $('#farmer').innerHTML = f?.role !== 'seller' ? '<h1>Farmer not found</h1>' :
    `<div class="card" style="margin:18px 0"><i class="fa-solid fa-circle-user fa-5x" style="color:#176B3A"></i><h1>${esc(f.fullName)}</h1>
    <p>${esc(f.location)}<br>${esc(f.phone)}<br>${esc(f.email)}</p><div class="row">${contact(f)}</div></div>
    <h2>Available products</h2><div class="grid">${list.map(l => productCard(l, true)).join('') || '<p>No products available right now.</p>'}</div>`;
}
