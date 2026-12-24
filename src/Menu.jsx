import { useEffect, useRef, useState } from 'react';
import { api, load, keep } from './lib';
const TEXT = { new: 'Sent', preparing: 'Preparing', ready: 'Ready', served: 'Served', cancelled: 'Cancelled' };
const Veg = ({ veg }) => <span className={veg ? 'vm' : 'vm non'} role="img" aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'} />;

export default function Menu() {
  const [data, setData] = useState(), [error, setError] = useState('');
  const [table, setTable] = useState(() => decodeURIComponent(location.hash.slice(4)));
  const [cart, setCart] = useState(() => load('cart:' + table, {}));
  const [q, setQ] = useState(''), [veg, setVeg] = useState(false), [busy, setBusy] = useState(false);
  const [name, setName] = useState(() => load('customerName', '')), [note, setNote] = useState('');
  const [orders, setOrders] = useState([]), [ids, setIds] = useState(() => load('orders', []));
  const sheet = useRef();
  const refresh = () => api('GET', '/api/menu').then(setData).catch((e) => setError(e.message));
  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    const poll = () => ids.length && api('GET', '/api/orders/status?ids=' + ids.join(',')).then((r) => setOrders(r.orders)).catch(() => {});
    poll();
    const t = setInterval(poll, 1500);
    return () => clearInterval(t);
  }, [ids]);
  if (!data) return <p className="wrap">{error || 'Loading menu…'}</p>;
  const { settings: s, categories, items } = data;
  const money = (n) => s.currency + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const current = s.tables.find((t) => t.toLowerCase() === table?.toLowerCase());
  const pick = (t) => { setTable(t); setCart(load('cart:' + t, {})); history.replaceState(null, '', '#/t/' + encodeURIComponent(t)); };
  if (!current) return <section className="wrap picker"><h2>Which table are you at?</h2><div className="tables">{s.tables.map((t) => <button className="btn" key={t} onClick={() => pick(t)}>{t}</button>)}</div></section>;

  const setQty = (id, n) => setCart((c) => { const next = { ...c, [id]: Math.max(0, Math.min(20, n)) }; if (!next[id]) delete next[id]; keep('cart:' + table, next); return next; });
  const lines = items.filter((i) => i.available && cart[i.id]).map((i) => ({ ...i, qty: cart[i.id] }));
  const sub = lines.reduce((a, l) => a + l.price * l.qty, 0), tax = Math.round(sub * s.taxPercent) / 100, total = sub + tax;
  const stepper = (i) => <div className="stepper"><button type="button" className="step" aria-label={'Remove one ' + i.name} onClick={() => setQty(i.id, cart[i.id] - 1)}>−</button><span className="qty">{cart[i.id]}</span><button type="button" className="step" aria-label={'Add one ' + i.name} onClick={() => setQty(i.id, cart[i.id] + 1)}>+</button></div>;
  async function place(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const o = await api('POST', '/api/orders', { table: current, items: lines.map((l) => ({ id: l.id, qty: l.qty })), customerName: name, note });
      const next = [o.id, ...ids].slice(0, 10);
      keep('orders', next); keep('customerName', name); keep('cart:' + table, {});
      setIds(next); setOrders([o, ...orders]); setCart({}); setNote(''); sheet.current.close(); scrollTo(0, 0);
    } catch (err) { setError(err.message); refresh(); }
    setBusy(false);
  }
  const cancel = async (o) => {
    if (!confirm('Cancel order ' + o.number + '?')) return;
    try { const u = await api('POST', `/api/orders/${o.id}/cancel`); setOrders((all) => all.map((x) => (x.id === u.id ? u : x))); } catch (e) { alert(e.message); }
  };
  const shown = categories.map((c) => ({ ...c, list: items.filter((i) => i.categoryId === c.id && (!veg || i.veg) && (i.name + i.description).toLowerCase().includes(q.toLowerCase())) })).filter((c) => c.list.length);
  const mine = orders.filter((o) => o.table === current && (!['served', 'cancelled'].includes(o.status) || Date.now() - o.updatedAt < 72e5));

  return <>
    <div className="wrap">
      <header className="top"><div><h1>{s.name}</h1><p className="tagline">{s.tagline}</p><button className="linkbtn" onClick={() => setTable(null)}>Not your table?</button></div><div className={current.length > 3 ? 'tent long' : 'tent'}><small>Table</small><b>{current}</b></div></header>
      {!s.acceptingOrders && <div className="banner">We are not taking orders right now.</div>}
      {mine.length > 0 && <section className="orders"><h2>Your orders</h2>{mine.map((o) => <article className={'order st-' + o.status} key={o.id}>
        <header><h3>Order {o.number}</h3><span className="pill">{TEXT[o.status]}</span></header>
        {o.status !== 'cancelled' && <ol className="track">{['new', 'preparing', 'ready', 'served'].map((x, n, a) => <li key={x} className={n <= a.indexOf(o.status) ? 'done' : ''}>{TEXT[x]}</li>)}</ol>}
        <ul className="osum">{o.items.map((l) => <li key={l.id}><span>{l.qty} × {l.name}</span><span>{money(l.price * l.qty)}</span></li>)}</ul>
        <footer><strong>Total {money(o.total)}</strong>{o.status === 'new' && <button className="btn btn-sm btn-danger" onClick={() => cancel(o)}>Cancel order</button>}</footer>
      </article>)}</section>}
    </div>
    <div className="controls"><div className="wrap">
      <div className="search-row"><input type="search" placeholder="Search the menu" value={q} onChange={(e) => setQ(e.target.value)} /><button className="vegtoggle" aria-pressed={veg} onClick={() => setVeg(!veg)}><span className="vm" />Veg only</button></div>
      <nav className="chips">{shown.map((c) => <button className="chip" key={c.id} onClick={() => document.getElementById(c.id).scrollIntoView()}>{c.name}</button>)}</nav>
    </div></div>
    <main className="wrap">{shown.map((c) => <section className="cat" id={c.id} key={c.id}><h2>{c.name}</h2><ul className="items">{c.list.map((i) => <li className={i.available ? 'item' : 'item off'} key={i.id}>
      {i.image && <img className="thumb" src={i.image} alt="" />}
      <div className="info"><h3><Veg veg={i.veg} /><span>{i.name}</span></h3><p className="desc">{i.description}</p><p className="price">{money(i.price)}</p></div>
      <div className="act">{!i.available ? <span className="soldout">Sold out</span> : s.acceptingOrders && (cart[i.id] ? stepper(i) : <button className="btn add" onClick={() => setQty(i.id, 1)}>Add</button>)}</div>
    </li>)}</ul></section>)}{!shown.length && <div className="empty">Nothing matches your search.</div>}</main>
    {lines.length > 0 && s.acceptingOrders && <button className="cartbar" onClick={() => { setError(''); sheet.current.showModal(); }}><span className="cb-l"><span>{lines.reduce((a, l) => a + l.qty, 0)} items</span><strong>{money(total)}</strong></span><span className="cb-r">Review order</span></button>}
    <dialog className="sheet" ref={sheet}><form className="sheet-in" onSubmit={place}>
      <header className="sheet-h"><h2>Your order for table {current}</h2><button type="button" className="btn btn-sm" onClick={() => sheet.current.close()}>Close</button></header>
      <ul className="lines">{lines.map((l) => <li className="line" key={l.id}><Veg veg={l.veg} /><div className="ln"><span className="ln-name">{l.name}</span><span className="ln-price">{money(l.price)} each</span></div>{stepper(l)}<span className="ln-total">{money(l.price * l.qty)}</span></li>)}</ul>
      <div className="fields"><label className="field">Your name<input maxLength="40" value={name} onChange={(e) => setName(e.target.value)} /></label><label className="field">Notes for the kitchen<textarea maxLength="200" value={note} onChange={(e) => setNote(e.target.value)} /></label></div>
      <dl className="sum">{tax > 0 && <div><dt>Tax ({s.taxPercent}%)</dt><dd>{money(tax)}</dd></div>}<div className="grand"><dt>Total</dt><dd>{money(total)}</dd></div></dl>
      <p className="paynote">You pay at the table after your meal.</p><p className="err" role="alert">{error}</p>
      <button className="btn btn-primary btn-block" disabled={busy || !lines.length}>{busy ? 'Sending your order…' : 'Place order'}</button>
    </form></dialog>
  </>;
}
