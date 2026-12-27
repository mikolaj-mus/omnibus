// Kontrola gotowej bazy pytań. Kończy się kodem 1, gdy znajdzie błąd.
import { readFileSync } from 'node:fs';
const qs = JSON.parse(readFileSync('src/data/questions.pl.json', 'utf8'));
const errors = [];
const ids = new Set(), texts = new Set(), counts = {};
for (const q of qs) {
  const bad = (m) => errors.push(`${q.id} ${m}: ${q.q}`);
  if (ids.has(q.id)) bad('powtórzone id');
  if (texts.has(q.q)) bad('powtórzone pytanie');
  ids.add(q.id); texts.add(q.q);
  counts[q.cat] = (counts[q.cat] ?? 0) + 1;
  if (!(q.cat >= 9 && q.cat <= 54 && q.cat !== 31)) bad('nieznana kategoria');
  const all = [q.ok, ...q.bad];
  if (all.length !== (q.type === 'boolean' ? 2 : 4)) bad('zła liczba odpowiedzi');
  if (all.some((o) => !o?.trim())) bad('pusta odpowiedź');
  if (new Set(all.map((o) => o.toLowerCase())).size !== all.length) bad('powtórzone odpowiedzi');
  if (!(q.why?.length >= 20 && q.why.length <= 400)) bad('zła długość wyjaśnienia');
  if (/&[a-z]+;|&#\d+;|\uFFFD/i.test([q.q, q.why, ...all].join(' '))) bad('kod HTML');
  if (!/[?.!”]$/.test(q.q)) bad('brak znaku na końcu');
}
for (let c = 9; c <= 54; c++) if (c !== 31 && (counts[c] ?? 0) < 10) errors.push(`kategoria ${c}: tylko ${counts[c] ?? 0} pytań`);
console.log(`Pytań: ${qs.length}`, counts);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Baza poprawna.');
