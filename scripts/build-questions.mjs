// Łączy translations/*.txt z data-source/opentdb.en.json w src/data/questions.pl.json.
// Wiersz: id|pytanie|poprawna|błędna|błędna|błędna   (T albo F dla prawda/fałsz)
//     lub id|pytanie|=   gdy odpowiedzi nie wymagają tłumaczenia.
// Wyjaśnienia: explanations/*.txt, wiersz: id|tekst.
// Własne pytania: own/NN.txt, wiersz: id|trudność|pytanie|poprawna|błędna|błędna|błędna|wyjaśnienie.
// Numer na początku nazwy pliku to kategoria. 33 i 34 zbierają pytania z „Książek” (10) i „Filmu” (11), a 35 i dalsze (światy fantasy) z różnych kategorii.
// id = pierwsze 6 znaków SHA-1 z angielskiej treści pytania.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const SOURCE_CAT = { 33: 10, 34: 11 };
const src = new Map();
for (const q of JSON.parse(readFileSync('data-source/opentdb.en.json', 'utf8'))) {
  const id = createHash('sha1').update(q.q).digest('hex').slice(0, 6);
  if (!src.has(id)) src.set(id, q);
}
const why = new Map();
for (const file of readdirSync('explanations').filter((f) => f.endsWith('.txt'))) {
  for (const line of readFileSync(`explanations/${file}`, 'utf8').split('\n').filter((l) => l.trim())) {
    const i = line.indexOf('|');
    const id = line.slice(0, i);
    if (why.has(id)) console.warn(`explanations/${file}: powtórzone id ${id}`);
    why.set(id, line.slice(i + 1).trim());
  }
}
const out = new Map();
const errors = [];
for (const file of readdirSync('translations').filter((f) => f.endsWith('.txt')).sort()) {
  const cat = Number(file.slice(0, 2));
  for (const [n, line] of readFileSync(`translations/${file}`, 'utf8').split('\n').entries()) {
    if (!line.trim()) continue;
    const err = (m) => errors.push(`${file}:${n + 1} ${m}: ${line}`);
    const [id, q, ...a] = line.split('|');
    const en = src.get(id);
    if (!en) { err('nieznane id'); continue; }
    if (out.has(id)) { err('powtórzone id'); continue; }
    if (cat < 35 && en.cat !== (SOURCE_CAT[cat] ?? cat)) err('zła kategoria');
    let ok, bad;
    if (en.type === 'boolean') {
      if (a.length !== 1 || a[0] !== en.ok[0]) err(`w źródle jest ${en.ok}`);
      ok = en.ok === 'True' ? 'Prawda' : 'Fałsz';
      bad = [ok === 'Prawda' ? 'Fałsz' : 'Prawda'];
    } else if (a[0] === '=') { ok = en.ok; bad = en.bad; }
    else { if (a.length !== 4) err(`odpowiedzi: ${a.length}`); [ok, ...bad] = a; }
    if (!why.get(id)) err('brak wyjaśnienia');
    out.set(id, { id, cat, diff: en.diff, type: en.type, q, ok, bad, why: why.get(id) });
  }
}
for (const file of readdirSync('own').filter((f) => f.endsWith('.txt')).sort()) {
  const cat = Number(file.slice(0, 2));
  for (const [n, line] of readFileSync(`own/${file}`, 'utf8').split('\n').entries()) {
    if (!line.trim()) continue;
    const f = line.split('|');
    const err = (m) => errors.push(`own/${file}:${n + 1} ${m}: ${line}`);
    if (f.length !== 8) { err(`pól: ${f.length}`); continue; }
    const [id, diff, q, ok, b1, b2, b3, text] = f;
    if (out.has(id)) { err('powtórzone id'); continue; }
    if (!['easy', 'medium', 'hard'].includes(diff)) err('zła trudność');
    out.set(id, { id, cat, diff, type: 'multiple', q, ok, bad: [b1, b2, b3], why: text });
  }
}
for (const id of why.keys()) if (!out.has(id)) errors.push(`wyjaśnienie bez pytania: ${id}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
writeFileSync('src/data/questions.pl.json', '[\n' + [...out.values()].map((q) => JSON.stringify(q)).join(',\n') + '\n]\n');
console.log('Zapisano pytań:', out.size);
