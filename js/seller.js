const form = $('#productForm'), field = form.elements;
let editing = null;
field.product.innerHTML = '<option value="">Select product</option>' + options(PRODUCTS);
const setTypes = () => field.type.innerHTML = options(TYPES[field.product.value] || []);
field.product.onchange = setTypes;
field.unit.innerHTML = options(UNITS);

const mine = () => DB.load().listings.filter(l => l.farmerId === me.id);

function card(l, actions) {
  return `<article class="card item">${picture(l)}<h3>${esc(l.product)}</h3><span class="badge">${esc(l.type)}</span>
    <span>${l.quantity} ${l.unit}</span><span class="price">${money(l.price)} / ${l.unit}</span>
    <small>Added ${new Date(l.date).toLocaleDateString()}, ${l.quantity > 0 ? 'Active' : 'Out of stock'}</small>
    ${actions ? `<div class="row"><button class="btn" data-act="view" data-id="${l.id}">View</button>
    <button class="btn orange" data-act="edit" data-id="${l.id}">Edit</button>
    <button class="btn red" data-act="delete" data-id="${l.id}">Delete</button></div>` : ''}</article>`;
}

function render() {
  const list = mine().sort((a,b) => b.date.localeCompare(a.date));
  const stock = UNITS.map(u => [u, list.filter(l => l.unit === u).reduce((s,l) => s + l.quantity, 0)])
    .filter(x => x[1]).map(x => `${x[1]} ${x[0]}`).join(', ') || '0';
  const live = list.filter(l => l.quantity > 0).length;
  $('#stats').innerHTML = statCards([['Total products',list.length,'box'],['Active listings',live,'store'],['Available stock',stock,'warehouse'],['Out of stock',list.length-live,'triangle-exclamation']]);
  const kg = list.filter(l => l.unit === 'kg').reverse();
  $('#charts').innerHTML = chart('Stock (kg)', kg.map(l => [l.product, l.quantity])) +
    chart('Price per kg (RWF)', kg.map(l => [l.product, l.price]), true) +
    chart('Total listings over time', [...list].reverse().map((l,i) => [new Date(l.date).getDate(), i+1]), true);
  $('#table').innerHTML = `<h3>Recent products</h3><table><tr><th>Product</th><th>Type</th><th>Stock</th><th>Price</th><th>Status</th></tr>${list.slice(0,5).map(l =>
    `<tr><td>${picture(l)} ${esc(l.product)}</td><td>${esc(l.type)}</td><td>${l.quantity} ${l.unit}</td><td>${money(l.price)}</td><td>${l.quantity > 0 ? 'Active' : 'Out of stock'}</td></tr>`).join('')}</table>`;
  $('#activity').innerHTML = '<h3>Activity</h3>' + list.slice(0,5).map(l => `<p>${esc(l.product)} listed<br><small>${new Date(l.date).toLocaleDateString()}</small></p>`).join('');
  $('#mine').innerHTML = list.map(l => card(l, true)).join('') || '<p>No products yet. Use Add Product to create one.</p>';
}

function resetForm() {
  editing = null; form.reset(); setTypes(); $('#formTitle').textContent = 'Add product';
}
$('nav [data-view="add"]').addEventListener('click', resetForm);

// Shrinks uploads so they fit in LocalStorage
async function readImage(file) {
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas'), r = Math.min(1, 600 / bmp.width);
  c.width = bmp.width * r; c.height = bmp.height * r;
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .7);
}

form.onsubmit = async e => {
  e.preventDefault();
  const item = { product:field.product.value, type:field.type.value, quantity:Number(field.quantity.value),
    unit:field.unit.value, price:Number(field.price.value), description:field.description.value.trim() };
  if (!PRODUCTS.includes(item.product) || !TYPES[item.product].includes(item.type)) return toast('Choose a product and type', true);
  // Editing allows 0 to mark a listing as out of stock
  if (field.quantity.value === '' || item.quantity < 0 || (!editing && item.quantity === 0)) return toast('Quantity must be greater than zero', true);
  if (!(item.price > 0)) return toast('Price must be greater than zero', true);
  try { if (field.image.files[0]) item.image = await readImage(field.image.files[0]); }
  catch (err) { return toast('That image could not be read', true); }
  const d = DB.load();
  if (editing) {
    const old = d.listings.find(l => l.id === editing && l.farmerId === me.id);
    if (!old) return toast('Listing not found', true);
    Object.assign(old, item);
  } else {
    d.listings.push({ image:'', ...item, id:'l'+Date.now(), farmerId:me.id, date:new Date().toISOString() });
  }
  if (!DB.save(d)) return toast('Storage is full. Try without an image', true);
  toast(editing ? 'Product updated' : 'Product added');
  resetForm(); render(); show('products');
};

$('#mine').onclick = e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const l = mine().find(x => x.id === b.dataset.id);
  if (!l) return;
  if (b.dataset.act === 'view') {
    $('#modal').innerHTML = `${picture(l)}<h2>${esc(l.product)}</h2><p>${esc(l.type)}, ${l.quantity} ${l.unit}, ${money(l.price)}</p>
      <p>${esc(l.description || 'No description')}</p><form method="dialog"><button class="btn">Close</button></form>`;
    $('#modal').showModal();
  } else if (b.dataset.act === 'edit') {
    resetForm(); editing = l.id; $('#formTitle').textContent = 'Edit product';
    field.product.value = l.product; setTypes();
    ['type','quantity','unit','price','description'].forEach(k => field[k].value = l[k]);
    show('add');
  } else if (confirm(`Delete your ${l.product} listing?`)) {
    const d = DB.load();
    d.listings = d.listings.filter(x => !(x.id === l.id && x.farmerId === me.id));
    DB.save(d); if (editing === l.id) resetForm();
    render(); toast('Product deleted');
  }
};
window.addEventListener('storage', render);
render();
