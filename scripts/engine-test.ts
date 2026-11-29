import { analyze } from '../src/lib/engine';
import { SAMPLES } from '../src/data/samples';

let fails = 0;
for (const s of SAMPLES) {
  const v = analyze({ text: s.text, links: [], phone: s.phone });
  const ok = v.level === s.expect;
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${s.id.padEnd(11)} expect=${s.expect.padEnd(6)} got=${v.level.padEnd(6)} score=${String(v.score).padStart(2)} findings=${v.findings.map((f) => f.id).join(',')}`);
}

const clean = analyze({ text: '', links: [], phone: '' });
console.log(`empty -> score=${clean.score} level=${clean.level} findings=${clean.findings.map((f) => f.id).join(',')}`);

const legit = analyze({
  text: 'Ваша заявка принята, спасибо за обращение. Номер заявки 20814, подробности на kbtu.edu.kz',
  links: ['https://kbtu.edu.kz/students'],
  phone: '116',
});
console.log(`legit -> score=${legit.score} level=${legit.level} findings=${legit.findings.map((f) => `${f.id}:${f.points}`).join(',')}`);

const typo = analyze({ text: 'Оплата на kaspy.kz', links: ['kaspy.kz'], phone: '' });
console.log(`typosquat -> score=${typo.score} level=${typo.level} findings=${typo.findings.map((f) => f.id).join(',')}`);

console.log(fails === 0 ? 'ALL SAMPLES MATCH' : `${fails} SAMPLE MISMATCHES`);
