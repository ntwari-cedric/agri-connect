// Demo "database" stored in LocalStorage. Replace with API calls later.
const PRODUCTS = ['Maize','Beans','Potatoes','Tomatoes','Rice','Onions','Cassava','Sweet Potatoes','Irish Potatoes','Bananas'];
const TYPES = { Maize:['Yellow','White'], Beans:['Red','Mixed','White'], Potatoes:['Kinigi','Kirundo'], Tomatoes:['Roma','Round'],
  Rice:['Long grain','Short grain'], Onions:['Red','White'], Cassava:['Fresh','Dried'], 'Sweet Potatoes':['Orange-fleshed','White-fleshed'],
  'Irish Potatoes':['Kinigi','Kirundo'], Bananas:['Cooking','Dessert'] };
const UNITS = ['kg','bag','ton'];

function seed() {
  const users = ['Kigali','Musanze','Nyagatare','Huye','Rubavu'].map((location, i) => {
    const letter = 'ABCDE'[i];
    return { id:'f'+(i+1), role:'seller', fullName:'Farmer '+letter, location,
      phone:'+25078800000'+(i+1), email:`farmer${letter.toLowerCase()}@example.com` };
  });
  users.push({ id:'b1', role:'buyer', fullName:'Demo Buyer', location:'Kigali', phone:'+250788000009', email:'buyer@example.com' });
  // farmer, product, grade, quantity, price per kg
  const rows = [[1,0,0,300,550],[2,0,0,800,500],[3,0,1,1000,600],[1,1,0,200,1200],[4,1,1,500,1000],
    [5,2,0,600,450],[2,3,0,250,700],[3,4,0,900,1300],[4,5,1,350,800],[5,6,0,700,400],
    [1,7,1,450,380],[2,8,0,1200,420],[3,9,0,300,500],[4,8,1,800,420],[5,3,1,150,650]];
  const listings = rows.map(([f,p,g,quantity,price], i) => ({ id:'l'+i, farmerId:'f'+f, product:PRODUCTS[p],
    type:TYPES[PRODUCTS[p]][g], quantity, unit:'kg', price, description:'Fresh from the farm.', image:'',
    date:new Date(Date.now() - (15-i)*86400000).toISOString() }));
  return { users, listings };
}

const DB = {
  key: 'farmersMarket2',
  load() {
    try { const d = JSON.parse(localStorage.getItem(this.key)); if (d) return d; } catch (e) {}
    const d = seed(); this.save(d); return d;
  },
  save(d) {
    try { localStorage.setItem(this.key, JSON.stringify(d)); return true; }
    catch (e) { return false; }
  },
  user(id) { return this.load().users.find(u => u.id === id); }
};
