export type Group = 'main' | 'worlds' | 'heroes' | 'games';
/** Bez grupy: zwykła kategoria wiedzy. */
export interface Category { id: number; name: string; icon: string; group?: Group }

export const GROUPS: { id: Group; name: string }[] = [
  { id: 'main', name: 'Wiedza' },
  { id: 'worlds', name: 'Książki i filmy fantasy' },
  { id: 'heroes', name: 'Superbohaterowie' },
  { id: 'games', name: 'Gry fantasy' },
];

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
  { id: 13, name: 'Musicale i teatr', icon: '🎭' },
  { id: 33, name: 'Harry Potter', icon: '🪄', group: 'worlds' },
  { id: 34, name: 'Harry Potter – filmy', icon: '🦉', group: 'worlds' },
  { id: 36, name: 'Władca Pierścieni i Hobbit', icon: '💍', group: 'worlds' },
  { id: 37, name: 'Gwiezdne wojny', icon: '🌌', group: 'worlds' },
  { id: 40, name: 'Gra o tron', icon: '🐺', group: 'worlds' },
  { id: 49, name: 'Narnia', icon: '🦁', group: 'worlds' },
  { id: 50, name: 'Czarnoksiężnik z Oz', icon: '🌪️', group: 'worlds' },
  { id: 51, name: 'Percy Jackson', icon: '🔱', group: 'worlds' },
  { id: 52, name: 'Eragon', icon: '🐉', group: 'worlds' },
  { id: 53, name: 'Świat Dysku', icon: '🐢', group: 'worlds' },
  { id: 54, name: 'Drakula', icon: '🧛', group: 'worlds' },
  { id: 35, name: 'Inne fantasy', icon: '✨', group: 'worlds' },
  { id: 38, name: 'Marvel', icon: '🕷️', group: 'heroes' },
  { id: 39, name: 'DC', icon: '🦇', group: 'heroes' },
  { id: 41, name: 'League of Legends', icon: '🏆', group: 'games' },
  { id: 42, name: 'Warcraft', icon: '🪓', group: 'games' },
  { id: 43, name: 'The Elder Scrolls', icon: '🏔️', group: 'games' },
  { id: 44, name: 'The Legend of Zelda', icon: '🗡️', group: 'games' },
  { id: 45, name: 'Dungeons & Dragons', icon: '🐲', group: 'games' },
  { id: 46, name: 'Magic: The Gathering', icon: '🃏', group: 'games' },
  { id: 47, name: 'Final Fantasy', icon: '🐤', group: 'games' },
  { id: 48, name: 'Dark Souls', icon: '🔥', group: 'games' },
];

export const categoryById = (id: number): Category =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export const groupOf = (id: number): Group => CATEGORIES.find((c) => c.id === id)?.group ?? 'main';
