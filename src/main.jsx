import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Menu from './Menu.jsx';
import Admin from './Admin.jsx';
import Play from './Play.jsx';
import Media from './Media.jsx';
import { reset } from './lib';
import shared from './shared.css?inline';
import menu from './menu.css?inline';
import admin from './admin.css?inline';

const home = `.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}.grid button{border:0;padding:0;background:#fff;border-radius:12px;overflow:hidden;cursor:pointer}.grid img{width:100%;height:140px;object-fit:cover}.grid span{display:block;padding:8px}.big{margin:0 0 16px}.big img,.big video{width:100%;max-height:70vh;object-fit:contain;background:#222}.puzzle{display:grid;grid-template-columns:repeat(3,100px);gap:2px;margin:8px 0}.puzzle button{height:100px;border:0;background-color:#f4c27a;background-size:300% 300%;font-weight:800}:root{--bg:#fff8ee}body{background:#fff8ee;color:#242220}.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.tiles button{min-height:74px}.wheel{width:220px;height:220px;border-radius:50%;margin:12px auto;transition:transform 3s cubic-bezier(.2,.8,.2,1);background:conic-gradient(#e8701a 0 90deg,#4f7a52 0 180deg,#242220 0 270deg,#f4c27a 0)}body{margin:0}.home{max-width:760px;margin:auto;padding:48px 20px}.home nav{display:grid;gap:12px;margin:28px 0}.home a.btn{text-decoration:none;justify-content:center;padding:18px}
.split{display:grid;grid-template-columns:390px 1fr;gap:12px;height:100vh;padding:12px;box-sizing:border-box}.split iframe{width:100%;height:100%;border:2px solid #222;border-radius:14px;background:#fff}@media(max-width:900px){.split{grid-template-columns:1fr;height:auto}.split iframe{height:80vh}}`;

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => { const f = () => setHash(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const view = hash.startsWith('#/t/') ? 'menu' : hash === '#/admin' ? 'admin' : hash === '#/split' ? 'split' : hash === '#/play' ? 'play' : hash === '#/videos' ? 'videos' : hash === '#/gallery' ? 'gallery' : 'home';
  const base = location.href.split('#')[0];
  return <>
    <style>{shared + (view === 'menu' ? menu : view === 'admin' ? admin : home)}</style>
    {view === 'menu' && <Menu />}
    {view === 'play' && <Play />}
    {(view === 'videos' || view === 'gallery') && <Media key={view} video={view === 'videos'} />}
    {view === 'admin' && <Admin />}
    {view === 'split' && <div className="split"><iframe title="Guest phone" src={base + '#/t/1'} /><iframe title="Staff dashboard" src={base + '#/admin'} /></div>}
    {view === 'home' && <main className="home"><h1>ORDER</h1><p>Order as a guest, then watch it arrive on the staff screen. Staff password: <b>admin123</b></p>
      <nav><a className="btn btn-primary" href="#/split">See guest and staff side by side</a><a className="btn" href="#/t/1">Guest menu (table 1)</a><a className="btn" href="#/admin">Staff dashboard</a><a className="btn" href="#/videos">Video center</a><a className="btn" href="#/gallery">Photo gallery</a><a className="btn" href="#/play">Games</a></nav>
      <button className="btn btn-sm" onClick={() => { reset(); alert('Demo data reset.'); }}>Reset demo data</button></main>}
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
