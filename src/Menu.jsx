import { useEffect, useRef, useState } from 'react';
import { api, load, keep } from './lib';
import Photo from './Photo.jsx';
const TEXT = { new: 'Sent', preparing: 'Preparing', ready: 'Ready', served: 'Served', cancelled: 'Cancelled' };
function Timer({ eta }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((eta - now) / 1000));
  return <p>{s ? `Estimated time left ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Due now'} (ready about {new Date(eta).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })})</p>;
}
const Veg = ({ veg }) => <span className={veg ? 'vm' : 'vm non'} role="img" aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'} />;

export default function Menu() {
  const [data, setData] = useState(), [error, setError] = useState('');
  const [table, setTable] = useState(() => decodeURIComponent(location.hash.slice(4)));
  const [cart, setCart] = useState(() => load('cart:' + table, {}));
  const [q, setQ] = useState(''), [veg, setVeg] = useState(false), [busy, setBusy] = useState(false);
  const [name, setName] = useState(() => load('customerName', '')), [note, setNote] = useState('');
  const [orders, setOrders] = useState([]), [ids, setIds] = useState(() => load('orders', []));
  const sheet = useRef();
  const [coupon, setCoupon] = useState(''), [pay, setPay] = useState('UPI'), [outcome, setOutcome] = useState('success');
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
  const sub = lines.reduce((a, l) => a + l.price * l.qty, 0), off = coupon === 'WELCOME10' ? Math.round(sub * 10) / 100 : 0, tax = Math.round((sub - off) * s.taxPercent) / 100, total = sub - off + tax;
  const stepper = (i) => <div className="stepper"><button type="button" className="step" aria-label={'Remove one ' + i.name} onClick={() => setQty(i.id, cart[i.id] - 1)}>−</button><span className="qty">{cart[i.id]}</span><button type="button" className="step" aria-label={'Add one ' + i.name} onClick={() => setQty(i.id, cart[i.id] + 1)}>+</button></div>;
  async function place(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      if (pay === 'UPI' || pay === 'Card') {
        await new Promise((r) => setTimeout(r, 1500));
        if (outcome !== 'success') throw new Error(outcome === 'fail' ? 'Demo payment failed. Try again.' : 'Demo payment cancelled.');
      }
      const o = await api('POST', '/api/orders', { table: current, items: lines.map((l) => ({ id: l.id, qty: l.qty })), customerName: name, note, coupon, mobile: e.target.mobile.value, payment: pay, paid: pay === 'UPI' || pay === 'Card' });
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
      <p>{['Call waiter', 'Water', 'Cutlery', 'Bill'].map((r) => <button className="btn btn-sm" key={r} onClick={() => api('POST', '/api/requests', { table: current, type: r }).then(() => alert(r + ': request sent'))}>{r}</button>)} <a className="btn btn-sm" href="#/play">Play games</a> <a className="btn btn-sm" href="#/videos">Videos</a> <a className="btn btn-sm" href="#/gallery">Gallery</a></p>
      {mine.length > 0 && <section className="orders"><h2>Your orders</h2>{mine.map((o) => <article className={'order st-' + o.status} key={o.id}>
        <header><h3>Order {o.number}</h3><span className="pill">{TEXT[o.status]}</span></header>
        {o.status !== 'cancelled' && <ol className="track">{['new', 'preparing', 'ready', 'served'].map((x, n, a) => <li key={x} className={n <= a.indexOf(o.status) ? 'done' : ''}>{TEXT[x]}</li>)}</ol>}
        {['new', 'preparing'].includes(o.status) && <Timer eta={o.eta} />}<ul className="osum">{o.items.map((l) => <li key={l.id}><span>{l.qty} × {l.name}</span><span>{money(l.price * l.qty)}</span></li>)}</ul>
        <footer><strong>Total {money(o.total)}</strong>{o.status === 'new' && <button className="btn btn-sm btn-danger" onClick={() => cancel(o)}>Cancel order</button>}</footer>
      </article>)}</section>}
    </div>
    <div className="controls"><div className="wrap">
      <div className="search-row"><input type="search" placeholder="Search the menu" value={q} onChange={(e) => setQ(e.target.value)} /><button className="vegtoggle" aria-pressed={veg} onClick={() => setVeg(!veg)}><span className="vm" />Veg only</button></div>
      <nav className="chips">{shown.map((c) => <button className="chip" key={c.id} onClick={() => document.getElementById(c.id).scrollIntoView()}>{c.name}</button>)}</nav>
    </div></div>
    <main className="wrap">{shown.map((c) => <section className="cat" id={c.id} key={c.id}><h2>{c.name}</h2><ul className="items">{c.list.map((i) => <li className={i.available ? 'item' : 'item off'} key={i.id}>
      <Photo name={i.name} src={i.image} />
      <div className="info"><h3><Veg veg={i.veg} /><span>{i.name}</span></h3><p className="desc">{i.description}</p><p className="price">{money(i.price)}</p></div>
      <div className="act">{!i.available ? <span className="soldout">Sold out</span> : s.acceptingOrders && (cart[i.id] ? stepper(i) : <button className="btn add" onClick={() => setQty(i.id, 1)}>Add</button>)}</div>
    </li>)}</ul></section>)}{!shown.length && <div className="empty">Nothing matches your search.</div>}</main>
    {lines.length > 0 && s.acceptingOrders && <button className="cartbar" onClick={() => { setError(''); sheet.current.showModal(); }}><span className="cb-l"><span>{lines.reduce((a, l) => a + l.qty, 0)} items</span><strong>{money(total)}</strong></span><span className="cb-r">Review order</span></button>}
    <dialog className="sheet" ref={sheet}><form className="sheet-in" onSubmit={place}>
      <header className="sheet-h"><h2>Your order for table {current}</h2><button type="button" className="btn btn-sm" onClick={() => sheet.current.close()}>Close</button></header>
      <ul className="lines">{lines.map((l) => <li className="line" key={l.id}><Veg veg={l.veg} /><div className="ln"><span className="ln-name">{l.name}</span><span className="ln-price">{money(l.price)} each</span></div>{stepper(l)}<span className="ln-total">{money(l.price * l.qty)}</span></li>)}</ul>
      <div className="fields"><label className="field">Your name<input maxLength="40" value={name} onChange={(e) => setName(e.target.value)} /></label><label className="field">Mobile number<input name="mobile" inputMode="numeric" pattern="[6-9][0-9]{9}" title="10-digit mobile number" required /></label>
        <label className="field">Coupon (try WELCOME10)<input value={coupon} onChange={(e) => setCoupon(e.target.value.trim().toUpperCase())} />{coupon && <small>{off ? 'Coupon applied' : 'Coupon not valid'}</small>}</label>
        <label className="field">Payment (demo, no money is taken)<select value={pay} onChange={(e) => setPay(e.target.value)}>{['UPI', 'Card', 'Cash', 'Pay at Counter'].map((p) => <option key={p}>{p}</option>)}</select></label>
        {(pay === 'UPI' || pay === 'Card') && <label className="field">Simulate result<select value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="success">Success</option><option value="fail">Failure</option><option value="cancel">Cancelled</option></select></label>}
        <label className="field">Notes for the kitchen<textarea maxLength="200" value={note} onChange={(e) => setNote(e.target.value)} /></label></div>
      <dl className="sum">{off > 0 && <div><dt>Discount</dt><dd>−{money(off)}</dd></div>}{tax > 0 && <div><dt>Tax ({s.taxPercent}%)</dt><dd>{money(tax)}</dd></div>}<div className="grand"><dt>Total</dt><dd>{money(total)}</dd></div></dl>
      <p className="err" role="alert">{error}</p>
      <button className="btn btn-primary btn-block" disabled={busy || !lines.length}>{busy ? 'Processing…' : 'Place order'}</button>
    </form></dialog>
  </>;
}
