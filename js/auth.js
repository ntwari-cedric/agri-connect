// DEMO authentication only. Replace login() with a server call later.
const Auth = {
  accounts: { seller:{ password:'Seller', userId:'f1' }, buyer:{ password:'Buyer', userId:'b1' } },
  user() { try { return DB.user(localStorage.getItem('fmSession')); } catch (e) { return null; } },
  home() { const u = this.user(); return u ? u.role + '-dashboard.html' : 'login.html'; },
  login(name, password) {
    const a = Object.hasOwn(this.accounts, name) ? this.accounts[name] : null;
    if (!a || a.password !== password) return false;
    localStorage.setItem('fmSession', a.userId); return true;
  },
  logout() { localStorage.removeItem('fmSession'); location.replace('login.html'); },
  guard() {
    const role = document.body.dataset.role;
    if (role && this.user()?.role !== role) location.replace(this.home());
  }
};
Auth.guard();
window.addEventListener('pageshow', () => Auth.guard());
