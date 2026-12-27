// Pobiera zweryfikowane pytania z OpenTDB (CC BY-SA 4.0) do data-source/opentdb.en.json
import { writeFileSync } from 'node:fs';
const API = 'https://opentdb.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (path) => {
  for (let i = 0; i < 6; i++) {
    await sleep(5500);
    const res = await fetch(API + path);
    if (res.ok) {
      const json = await res.json();
      if (json.response_code !== 5) return json;
    }
    await sleep(5000);
  }
  throw new Error('Brak odpowiedzi: ' + path);
};
const { token } = await get('/api_token.php?command=request');
const { trivia_categories } = await get('/api_category.php');
const dec = (s) => Buffer.from(s, 'base64').toString('utf8').trim();
const out = [];
for (const { id, name } of trivia_categories) {
  const { category_question_count: c } = await get(`/api_count.php?category=${id}`);
  let left = c.total_question_count;
  while (left > 0) {
    const n = Math.min(50, left);
    const r = await get(`/api.php?amount=${n}&category=${id}&encode=base64&token=${token}`);
    if (r.response_code !== 0) { console.log(`  kod ${r.response_code}, zostało ${left}`); break; }
    for (const q of r.results)
      out.push({ cat: id, diff: dec(q.difficulty), type: dec(q.type), q: dec(q.question), ok: dec(q.correct_answer), bad: q.incorrect_answers.map(dec) });
    left -= r.results.length;
  }
  console.log(name, out.length);
  writeFileSync('data-source/opentdb.en.json', JSON.stringify(out, null, 1));
}
console.log('GOTOWE', out.length);
