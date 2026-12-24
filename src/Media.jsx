import { useEffect, useState } from 'react';
const VIDEOS = { 'Food Preparation': 'cooking food', 'Chef Specials': 'chef cooking', 'Behind the Kitchen': 'restaurant kitchen', 'Food Stories': 'street food' };
const PHOTOS = { Interiors: 'restaurant interior', Exteriors: 'restaurant exterior', 'Signature dishes': 'indian dish', 'Food preparation': 'cooking tandoor', Chefs: 'chef in kitchen', Events: 'banquet dinner table' };

export default function Media({ video }) {
  const cats = video ? VIDEOS : PHOTOS;
  const [cat, setCat] = useState(Object.keys(cats)[0]), [list, setList] = useState(null), [big, setBig] = useState(null);
  useEffect(() => {
    let live = true;
    setList(null); setBig(null);
    const q = `filetype:${video ? 'video' : 'bitmap'} ${cats[cat]}`;
    fetch(`https://commons.wikimedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrnamespace=6&gsrlimit=9&gsrsearch=${encodeURIComponent(q)}&prop=imageinfo&iiprop=url&iiurlwidth=640`)
      .then((r) => r.json())
      .then((d) => live && setList(Object.values(d.query?.pages || {}).map((p) => ({ id: p.pageid, title: p.title.replace(/^File:|\.\w+$/g, ''), ...p.imageinfo[0] }))))
      .catch(() => live && setList([]));
    return () => { live = false; };
  }, [cat, video]);
  return <main className="home">
    <a href="#/t/1">Back to menu</a><h2>{video ? 'Video center' : 'Photo gallery'}</h2>
    <p>{Object.keys(cats).map((c) => <button className={c === cat ? 'btn btn-sm btn-primary' : 'btn btn-sm'} key={c} onClick={() => setCat(c)}>{c}</button>)}</p>
    {big && <figure className="big">{video ? <video key={big.url} src={big.url} poster={big.thumburl} controls autoPlay /> : <img src={big.thumburl} alt={big.title} />}
      <figcaption>{big.title}. <a href={big.descriptionurl} target="_blank" rel="noreferrer">Credit and licence</a> <button className="btn btn-sm" onClick={() => setBig(null)}>Close</button></figcaption></figure>}
    {!list && <p>Loading…</p>}{list?.length === 0 && <p>Nothing loaded. Check your internet connection.</p>}
    <div className="grid">{list?.map((m) => <button key={m.id} onClick={() => { setBig(m); scrollTo(0, 0); }}><img src={m.thumburl} alt="" loading="lazy" /><span>{m.title}</span></button>)}</div>
  </main>;
}
