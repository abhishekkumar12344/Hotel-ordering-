import { useState } from 'react';
import { load, keep } from './lib';
import Games from './Games.jsx';
const deal = () => ['Pizza', 'Biryani', 'Burger', 'Lassi', 'Brownie', 'Chai'].flatMap((n) => [n, n]).sort(() => Math.random() - 0.5);
const REWARDS = ['10% off: WELCOME10', 'Better luck next time', 'Free chai (demo)', 'Free dessert (demo)'];

export default function Play() {
  const [cards, setCards] = useState(deal), [open, setOpen] = useState([]), [found, setFound] = useState([]), [moves, setMoves] = useState(0);
  const [angle, setAngle] = useState(0), [spinning, setSpinning] = useState(false), [history, setHistory] = useState(() => load('demo-rewards', []));
  const flip = (i) => {
    if (open.length === 2 || open.includes(i) || found.includes(cards[i])) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    setMoves(moves + 1);
    setTimeout(() => { if (cards[next[0]] === cards[i]) setFound((f) => [...f, cards[i]]); setOpen([]); }, 700);
  };
  const spin = () => {
    const n = Math.floor(Math.random() * 4);
    setSpinning(true);
    setAngle(angle - (angle % 360) + 1800 - n * 90 - 45);
    setTimeout(() => { const h = [REWARDS[n], ...history].slice(0, 5); setHistory(h); keep('demo-rewards', h); setSpinning(false); }, 3100);
  };
  return <main className="home">
    <a href="#/t/1">Back to menu</a>
    <h2>Memory match</h2><p>Moves: {moves}. Pairs: {found.length} of 6. {found.length === 6 && <b>You win!</b>}</p>
    <div className="tiles">{cards.map((c, i) => <button className="btn" key={i} onClick={() => flip(i)}>{open.includes(i) || found.includes(c) ? c : '?'}</button>)}</div>
    <p><button className="btn btn-sm" onClick={() => { setCards(deal()); setFound([]); setOpen([]); setMoves(0); }}>Restart</button></p>
    <h2>Spin the wheel</h2><div style={{ textAlign: 'center' }}>▼</div><div className="wheel" style={{ transform: `rotate(${angle}deg)` }} />
    <button className="btn btn-primary btn-block" disabled={spinning} onClick={spin}>{spinning ? 'Spinning…' : 'Spin'}</button>
    <ul>{history.map((h, i) => <li key={i}>{h}</li>)}</ul>
    <Games />
  </main>;
}
