import { useEffect, useState } from 'react';
// Dish name -> Wikipedia article, where they differ
const W = { 'Veg Spring Rolls': 'Spring roll', 'Hara Bhara Kebab': 'Kebab', 'Grilled Chicken Steak': 'Grilled chicken', 'Veg Sizzler': 'Sizzler', 'Stuffed Bell Peppers': 'Stuffed peppers', 'Chicken Biryani': 'Biryani', 'Veg Hakka Noodles': 'Chow mein', 'Veg Manchurian': 'Manchurian (dish)', 'Chicken Fried Rice': 'Fried rice', 'Margherita Pizza': 'Pizza Margherita', 'Penne Arrabbiata': 'Arrabbiata sauce', 'Chicken Alfredo Pasta': 'Fettuccine Alfredo', 'Veg Burger': 'Veggie burger', 'Chicken Burger': 'Chicken sandwich', 'Grilled Sandwich': 'Toast sandwich', 'Chocolate Brownie': 'Chocolate brownie', 'Cold Coffee': 'Iced coffee', 'Fresh Lime Soda': 'Limeade', 'Mango Lassi': 'Lassi', 'Veg Thali Combo': 'Thali', 'Chicken Thali Combo': 'Indian cuisine', 'Pizza and Drink Combo': 'Pizza' };
const cache = {};
const find = (name) => (cache[name] ||= fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(W[name] || name)).then((r) => r.json()).then((d) => d.thumbnail?.source || '').catch(() => ''));
export function usePhoto(name, src) {
  const [url, setUrl] = useState(src || '');
  useEffect(() => { if (src) setUrl(src); else find(name).then(setUrl); }, [name, src]);
  return url;
}
export default function Photo({ name, src }) {
  const url = usePhoto(name, src);
  return url ? <img className="thumb" src={url} alt={name} loading="lazy" style={{ objectFit: 'cover' }} /> : <span className="thumb" style={{ display: 'grid', placeItems: 'center', background: '#f4c27a', fontWeight: 800 }}>{name[0]}</span>;
}
