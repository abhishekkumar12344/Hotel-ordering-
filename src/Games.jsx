import { useState } from 'react';
import { usePhoto } from './Photo.jsx';
const QUIZ = [['Which is the main ingredient of paneer?', ['Milk', 'Soy', 'Rice'], 0], ['Which city is famous for dum biryani?', ['Pune', 'Hyderabad', 'Shimla'], 1], ['Lassi is made from?', ['Coconut', 'Tea', 'Curd'], 2], ['Margherita pizza comes from?', ['Italy', 'China', 'Mexico'], 0]];
function Quiz() {
  const [n, setN] = useState(0), [score, setScore] = useState(0), [pick, setPick] = useState(null);
  if (n === QUIZ.length) return <p>You scored {score} of {n}. <button className="btn btn-sm" onClick={() => { setN(0); setScore(0); }}>Play again</button></p>;
  const [q, options, answer] = QUIZ[n];
  return <div><p>Question {n + 1} of {QUIZ.length}: {q}</p>{options.map((o, i) => <button className="btn btn-sm" key={o} disabled={pick !== null} onClick={() => { setPick(i); if (i === answer) setScore(score + 1); }}>{o}</button>)}
    {pick !== null && <p>{pick === answer ? 'Correct!' : `No, it is ${options[answer]}.`} <button className="btn btn-sm" onClick={() => { setN(n + 1); setPick(null); }}>Next</button></p>}</div>;
}
const shuffle = () => { let a; do a = [...Array(9).keys()].sort(() => Math.random() - 0.5); while (a.every((v, i) => v === i)); return a; };
function Puzzle() {
  const url = usePhoto('Margherita Pizza'), [tiles, setTiles] = useState(shuffle), [sel, setSel] = useState(null), [moves, setMoves] = useState(0);
  const done = tiles.every((v, i) => v === i);
  const tap = (i) => {
    if (done) return;
    if (sel === null) return setSel(i);
    const a = [...tiles];
    [a[i], a[sel]] = [a[sel], a[i]];
    if (sel !== i) setMoves(moves + 1);
    setTiles(a); setSel(null);
  };
  return <div><p>Tap two pieces to swap them. Moves: {moves} {done && <b>Solved!</b>}</p>
    <div className="puzzle">{tiles.map((v, i) => <button key={i} aria-label={'Piece ' + (v + 1)} onClick={() => tap(i)} style={{ backgroundImage: url && `url("${url}")`, backgroundPosition: `${(v % 3) * 50}% ${Math.floor(v / 3) * 50}%`, outline: sel === i ? '4px solid #e8701a' : 'none' }}>{v + 1}</button>)}</div>
    <button className="btn btn-sm" onClick={() => { setTiles(shuffle()); setMoves(0); setSel(null); }}>Restart</button></div>;
}
export default function Games() {
  return <><h2>Food quiz</h2><Quiz /><h2>Food puzzle</h2><Puzzle /></>;
}
