import { useCallback, useEffect, useState } from 'react';
import { api, qr } from './lib';
const TABS = { live: 'Live orders', menu: 'Menu', qr: 'QR codes', history: 'History', settings: 'Settings' };
const COLS = [['New orders', ['new']], ['Preparing', ['preparing']], ['Ready to serve', ['ready']], ['Done today', ['served', 'cancelled']]];
const NEXT = { new: ['Start preparing', 'preparing'], preparing: ['Mark ready', 'ready'], ready: ['Mark served', 'served'], served: ['Undo', 'ready'], cancelled: ['Restore', 'new'] };

export default function Admin() {
  const [data, setData] = useState(), [login, setLogin] = useState(false), [err, setErr] = useState('');
  const [tab, setTab] = useState('live'), [days, setDays] = useState(1), [edit, setEdit] = useState(null);
  const refresh = useCallback(() => api('GET', '/api/admin/data?days=' + days).then((d) => { setData(d); setLogin(false); }).catch((e) => (e.status === 401 ? setLogin(true) : setErr(e.message))), [days]);
  useEffect(() => { refresh(); const t = setInterval(refresh, 1500); return () => clearInterval(t); }, [refresh]);
  const [sound, setSound] = useState(true), [notice, setNotice] = useState('');
  const latest = data?.orders.find((o) => o.status === 'new');
  useEffect(() => {
    if (!latest || Date.now() - latest.createdAt > 5000) return;
    setNotice(`New order ${latest.number} from table ${latest.table}`);
    if (sound) try { const c = new AudioContext(), o = c.createOscillator(); o.frequency.value = 880; o.connect(c.destination); o.start(); o.stop(c.currentTime + 0.3); } catch {}
    setTimeout(() => setNotice(''), 4000);
  }, [latest?.id]);
  const csv = () => {
    const cell = (v) => '"' + String(v ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""') + '"';
    const rows = [['Order', 'Date', 'Table', 'Items', 'Total', 'Status'], ...data.orders.map((o) => [o.number, new Date(o.createdAt).toLocaleString(), o.table, o.items.map((l) => l.qty + ' x ' + l.name).join('; '), o.total, o.status])];
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map((r) => r.map(cell).join(',')).join('\n'));
    link.download = 'orders.csv'; link.click();
  };
  const run = async (method, url, body) => {
    try { await api(method, '/api/admin/' + url, body); setErr(''); await refresh(); return true; } catch (e) { setErr(e.message); return false; }
  };
  const form = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };

  if (login) return <main className="login-wrap"><form className="login" onSubmit={async (e) => { if (await run('POST', 'login', form(e))) setLogin(false); }}><h1>Staff sign in</h1><label className="field">Password<input type="password" name="password" required /></label><p className="hint">Demo password: admin123</p><p className="err">{err}</p><button className="btn btn-primary btn-block">Sign in</button></form></main>;
  if (!data) return <p>{err || 'Loading…'}</p>;
  const { settings: s, categories, items, orders, tables } = data;
  const money = (n) => s.currency + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const today = new Date().setHours(0, 0, 0, 0);
  const sold = orders.filter((o) => o.status !== 'cancelled' && o.createdAt >= today - (days - 1) * 864e5);
  const sales = sold.reduce((a, o) => a + o.total, 0);
  const btn = (label, onClick, cls = 'btn-sm') => <button type="button" className={'btn ' + cls} onClick={onClick}>{label}</button>;
  const name = (current) => prompt('Category name', current)?.trim();

  return <>
    <header className="bar"><div className="bar-brand"><span>{s.name}</span></div>
      <nav className="tabs">{Object.entries(TABS).map(([k, v]) => <button className="tab" role="tab" aria-selected={tab === k} key={k} onClick={() => { setTab(k); setErr(''); if (k !== 'history') setDays(1); }}>{v}</button>)}</nav>
      <div className="bar-actions">{btn(sound ? 'Sound on' : 'Sound off', () => setSound(!sound))}{btn('Sign out', async () => { await api('POST', '/api/admin/logout'); setLogin(true); })}</div></header>
    <div className={notice ? 'toast show' : 'toast'} role="status">{notice}</div><main className="content"><p className="err" role="alert">{err}</p>
      {tab === 'live' && data.requests.map((r) => <p className="onote" key={r.id}>Table {r.table}: {r.type} {btn('Done', () => run('DELETE', 'requests/' + r.id))}</p>)}
      {tab === 'live' && <div className="board">{COLS.map(([title, st]) => {
        const list = orders.filter((o) => st.includes(o.status) && (title !== 'Done today' || o.updatedAt >= today)).reverse();
        return <section className="col" key={title}><h2>{title}<span>{list.length}</span></h2><div className="col-list">{list.map((o) => <article className="ocard" key={o.id}>
          <div className="ohead"><span className="otable"><small>Table</small>{o.table}</span><div className="ometa"><b>{o.number}</b><span>{new Date(o.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span><div className={st[0] !== 'served' && Date.now() - o.createdAt > 9e5 ? 'late' : ''}>{Math.floor((Date.now() - o.createdAt) / 6e4)} min ago</div></div></div>
          <ul className="oitems">{o.items.map((l) => <li key={l.id}><span className="oq">{l.qty}×</span><span>{l.name}</span></li>)}</ul>
          {o.note && <p className="onote">Note: {o.note}</p>}
          <div className="ofoot"><strong>{money(o.total)}</strong><span className="hint">{o.customerName}</span></div>
          <p className="hint">{o.payment} · {o.paid ? 'Paid (demo)' : 'Unpaid'}</p>{['new', 'preparing'].includes(o.status) && btn('+5 min', () => run('PATCH', 'orders/' + o.id, { eta: Math.max(o.eta, Date.now()) + 3e5 }))}<div className="oact">{btn(NEXT[o.status][0], () => run('PATCH', 'orders/' + o.id, { status: NEXT[o.status][1] }), 'btn-primary')}{['new', 'preparing'].includes(o.status) && btn('Cancel', () => confirm('Cancel ' + o.number + '?') && run('PATCH', 'orders/' + o.id, { status: 'cancelled' }), 'btn-danger')}</div>
        </article>)}</div></section>;
      })}</div>}
      {tab === 'menu' && <><div className="tab-head"><h2>Menu</h2><div className="row">{btn('Add item', () => setEdit({ veg: true, available: true, categoryId: categories[0]?.id }), 'btn-primary')}{btn('Add category', () => { const n = name(); n && run('POST', 'categories', { name: n }); }, '')}</div></div>
        {edit && <form className="form" key={edit.id || 'new'} onSubmit={async (e) => { const f = form(e); if (await run(edit.id ? 'PUT' : 'POST', 'items' + (edit.id ? '/' + edit.id : ''), { ...f, veg: !!f.veg, available: !!f.available })) setEdit(null); }}>
          {['name', 'price', 'description', 'image'].map((k) => <label className="field" key={k}>{k === 'image' ? 'Photo address' : k[0].toUpperCase() + k.slice(1)}<input name={k} defaultValue={edit[k]} type={k === 'price' ? 'number' : 'text'} step="any" required={k === 'name' || k === 'price'} /></label>)}
          <label className="field">Category<select name="categoryId" defaultValue={edit.categoryId}>{categories.map((c) => <option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
          {['veg', 'available'].map((k) => <label className="check" key={k}><input type="checkbox" name={k} defaultChecked={edit[k]} />{k === 'veg' ? 'Vegetarian' : 'Available'}</label>)}
          <div className="row"><button className="btn btn-primary">Save item</button>{btn('Close', () => setEdit(null), '')}</div></form>}
        {categories.map((c) => <section className="cat-block" key={c.id}><div className="cat-head"><h3>{c.name}</h3><div className="row">{btn('Move up', () => run('POST', `categories/${c.id}/move`, { dir: -1 }))}{btn('Move down', () => run('POST', `categories/${c.id}/move`, { dir: 1 }))}{btn('Rename', () => { const n = name(c.name); n && run('PUT', 'categories/' + c.id, { name: n }); })}{btn('Delete', () => confirm('Delete ' + c.name + '?') && run('DELETE', 'categories/' + c.id), 'btn-sm btn-danger')}</div></div>
          <div className="tbl-wrap"><table className="tbl"><tbody>{items.filter((i) => i.categoryId === c.id).map((i) => <tr key={i.id}><td>{i.name}</td><td className="num">{money(i.price)}</td><td><button className="switch" role="switch" aria-checked={i.available} onClick={() => run('PUT', 'items/' + i.id, { ...i, available: !i.available })}>{i.available ? 'Available' : 'Sold out'}</button></td><td><div className="row">{btn('Edit', () => { setEdit(i); scrollTo(0, 0); })}{btn('Delete', () => confirm('Delete ' + i.name + '?') && run('DELETE', 'items/' + i.id), 'btn-sm btn-danger')}</div></td></tr>)}</tbody></table></div></section>)}</>}
      {tab === 'qr' && <><div className="tab-head"><h2>QR codes</h2>{btn('Print', () => print(), 'btn-primary')}</div><div className="qr-grid">{tables.map((t) => <article className="qr-card" key={t.label}><h3>{s.name}</h3><img src={qr(t.url)} width="220" height="220" alt={'QR for table ' + t.label} /><div className="qr-table">Table {t.label}</div><p className="qr-url">{t.url}</p><a className="btn btn-sm no-print" download={`qr-${t.label}.gif`} href={qr(t.url)}>Download QR</a></article>)}</div></>}
      {tab === 'history' && <><div className="tab-head"><h2>History</h2>{btn('Download CSV', csv)}<select value={days} onChange={(e) => setDays(Number(e.target.value))}><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></div>
        <div className="stats">{[['Orders', sold.length], ['Sales', money(sales)], ['Average order', money(sold.length ? sales / sold.length : 0)]].map(([k, v]) => <div className="stat" key={k}><span className="hint">{k}</span><b>{v}</b></div>)}</div>
        <div className="tbl-wrap"><table className="tbl"><tbody>{orders.map((o) => <tr key={o.id}><td>{o.number}</td><td>{new Date(o.createdAt).toLocaleString()}</td><td>{o.table}</td><td>{o.items.map((l) => l.qty + ' × ' + l.name).join(', ')}</td><td className="num">{money(o.total)}</td><td><span className={'pill ' + o.status}>{o.status}</span></td></tr>)}</tbody></table></div></>}
      {tab === 'settings' && <form className="form" onSubmit={(e) => { const f = form(e); run('PUT', 'settings', { ...f, tables: f.tables.split(/[\n,]+/), acceptingOrders: !!f.acceptingOrders }); }}>
        {[['name', 'Restaurant name'], ['tagline', 'Tagline'], ['currency', 'Currency symbol'], ['taxPercent', 'Tax (%)'], ['baseUrl', 'Public website address']].map(([k, l]) => <label className="field" key={k}>{l}<input name={k} defaultValue={s[k]} /></label>)}
        <label className="field">Tables (comma separated)<textarea name="tables" defaultValue={s.tables.join(', ')} /></label>
        <label className="check"><input type="checkbox" name="acceptingOrders" defaultChecked={s.acceptingOrders} />Accepting orders</label>
        <button className="btn btn-primary">Save settings</button></form>}
    </main>
  </>;
}
