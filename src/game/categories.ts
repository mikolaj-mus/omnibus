export interface Category { id: number; name: string; icon: string }

export const CATEGORIES: Category[] = [
  { id: 9, name: 'Wiedza ogólna', icon: '🌐' },
  { id: 22, name: 'Geografia', icon: '🗺️' },
  { id: 23, name: 'Historia', icon: '🏛️' },
  { id: 17, name: 'Nauka i przyroda', icon: '🔬' },
  { id: 27, name: 'Zwierzęta', icon: '🐾' },
  { id: 21, name: 'Sport', icon: '⚽' },
  { id: 11, name: 'Film', icon: '🎬' },
  { id: 12, name: 'Muzyka', icon: '🎵' },
  { id: 14, name: 'Seriale i telewizja', icon: '📺' },
  { id: 10, name: 'Książki', icon: '📚' },
  { id: 35, name: 'Fantasy', icon: '🐉' },
  { id: 33, name: 'Harry Potter', icon: '🪄' },
  { id: 34, name: 'Harry Potter – filmy', icon: '🦉' },
  { id: 20, name: 'Mitologia', icon: '⚡' },
  { id: 25, name: 'Sztuka', icon: '🎨' },
  { id: 24, name: 'Polityka', icon: '🗳️' },
  { id: 26, name: 'Celebryci', icon: '⭐' },
  { id: 28, name: 'Motoryzacja i pojazdy', icon: '🚗' },
  { id: 18, name: 'Komputery', icon: '💻' },
  { id: 19, name: 'Matematyka', icon: '➗' },
  { id: 30, name: 'Gadżety', icon: '📱' },
  { id: 15, name: 'Gry wideo', icon: '🎮' },
  { id: 16, name: 'Gry planszowe', icon: '🎲' },
  { id: 32, name: 'Kreskówki i animacje', icon: '🐭' },
  { id: 29, name: 'Komiksy', icon: '💥' },
  { id: 31, name: 'Anime i manga', icon: '🍥' },
  { id: 13, name: 'Musicale i teatr', icon: '🎭' },
];

export const categoryById = (id: number): Category =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
