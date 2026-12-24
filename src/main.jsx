import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Menu from './Menu.jsx';
import Admin from './Admin.jsx';
import { reset } from './lib';
import shared from './shared.css?inline';
import menu from './menu.css?inline';
import admin from './admin.css?inline';

const home = `body{margin:0}.home{max-width:760px;margin:auto;padding:48px 20px}.home nav{display:grid;gap:12px;margin:28px 0}.home a.btn{text-decoration:none;justify-content:center;padding:18px}
.split{display:grid;grid-template-columns:390px 1fr;gap:12px;height:100vh;padding:12px;box-sizing:border-box}.split iframe{width:100%;height:100%;border:2px solid #222;border-radius:14px;background:#fff}@media(max-width:900px){.split{grid-template-columns:1fr;height:auto}.split iframe{height:80vh}}`;

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => { const f = () => setHash(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const view = hash.startsWith('#/t/') ? 'menu' : hash === '#/admin' ? 'admin' : hash === '#/split' ? 'split' : 'home';
  const base = location.href.split('#')[0];
  return <>
    <style>{shared + (view === 'menu' ? menu : view === 'admin' ? admin : home)}</style>
    {view === 'menu' && <Menu />}
    {view === 'admin' && <Admin />}
    {view === 'split' && <div className="split"><iframe title="Guest phone" src={base + '#/t/1'} /><iframe title="Staff dashboard" src={base + '#/admin'} /></div>}
    {view === 'home' && <main className="home"><h1>QR table ordering</h1><p>Order as a guest, then watch it arrive on the staff screen. Staff password: <b>admin123</b></p>
      <nav><a className="btn btn-primary" href="#/split">See guest and staff side by side</a><a className="btn" href="#/t/1">Guest menu (table 1)</a><a className="btn" href="#/admin">Staff dashboard</a></nav>
      <button className="btn btn-sm" onClick={() => { reset(); alert('Demo data reset.'); }}>Reset demo data</button></main>}
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
