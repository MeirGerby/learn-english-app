// Sample data shaped like the real procedures: dashboard.listUsers,
// dashboard.getStudentSummary, feedback.list, courseContent.list, materials.list.
// `ago` is days since the last practice; null means never.
const STUDENTS = [
  { email: 'noa@example.test', band: 2, score: 1240, ok: 124, total: 150, streak: 17, ago: 0, days: 5, words: 96 },
  { email: 'omer@example.test', band: 1, score: 340, ok: 37, total: 61, streak: 5, ago: 1, days: 3, words: 41 },
  { email: 'tamar@example.test', band: 3, score: 2110, ok: 211, total: 238, streak: 26, ago: 2, days: 4, words: 160 },
  { email: 'yoav@example.test', band: 1, score: 90, ok: 9, total: 22, streak: 3, ago: 12, days: 0, words: 15 },
  { email: 'shira@example.test', band: 2, score: 610, ok: 63, total: 90, streak: 8, ago: 9, days: 0, words: 52 },
  { email: 'ariel@example.test', band: null, score: 0, ok: 0, total: 0, streak: 0, ago: null, days: 0, words: 0 },
];
const WEAK = [['borrow', 'לשאול (חפץ)', 1, 5], ['journey', 'מסע', 2, 6], ['although', 'למרות ש', 2, 5], ['receipt', 'קבלה', 3, 6]];
const ROUNDS = [['ערבוב מילים', '7 מתוך 10', 'היום'], ['כרטיסיות וחידון', '9 מתוך 10', 'אתמול'], ['התאמת מילים', '8 מתוך 8', 'לפני 3 ימים']];
const NOTES = [['להוסיף הסבר לפני אתגר ההאזנה', '12.11'], ['לבדוק את התרגום של המילה "receipt"', '3.11']];
const CONTENT = {
  video: [['🎬', 'איך אומרים "נעים להכיר"', 'סרטון'], ['🖼️', 'כרזת ימות השבוע', 'תמונה']],
  pdf: [['📄', 'דף עבודה: Present Simple', 'PDF · 240KB'], ['📄', 'אוצר מילים: מזון', 'PDF · 180KB']],
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const band = (s) => (s.band ? `רמה ${s.band}` : 'לא נבחן');
const last = (s) => (s.ago === null ? 'עוד לא תרגלו' : s.ago === 0 ? 'היום' : s.ago === 1 ? 'אתמול' : `לפני ${s.ago} ימים`);
const accuracy = (s) => (s.total ? Math.round((s.ok / s.total) * 100) + '%' : '-');
const quiet = (s) => s.ago !== null && s.ago >= 7;
const status = (s) => (s.ago === null ? ['new', 'חדש'] : quiet(s) ? ['quiet', 'לא פעיל'] : ['ok', 'פעיל']);
const pill = (s) => `<span class="pill ${status(s)[0]}">${status(s)[1]}</span>`;
const mail = (s) => `<bdi dir="ltr">${s.email}</bdi>`;

// The per-student view that getStudentSummary already supports.
function profile(s) {
  if (!s.total) return `<h2>${mail(s)}</h2><p class="mute">החשבון עדיין לא תרגל, ולכן אין נתונים להציג.</p>`;
  return `<h2>${mail(s)}</h2><p class="mute">${band(s)} · תרגול אחרון: ${last(s)}</p>
  <div class="facts">${[[accuracy(s), 'דיוק'], [s.words, 'מילים שתורגלו'], [s.days + ' מתוך 7', 'ימי תרגול השבוע'], [s.streak, 'שיא רצף']]
    .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  <h3>מילים שקשה לזכור</h3><ul class="rows">${WEAK.map(([w, t, c, n]) => `<li><bdi lang="en" dir="ltr">${w}</bdi><span class="mute">${t}</span><span>${c} מתוך ${n}</span></li>`).join('')}</ul>
  <h3>סבבים אחרונים</h3><ul class="rows">${ROUNDS.map((r) => `<li><span>${r[0]}</span><span>${r[1]}</span><span class="mute">${r[2]}</span></li>`).join('')}</ul>`;
}
const contentRows = (kind) => CONTENT[kind].map(([i, t, m]) => `<li><span>${i} ${t}</span><span class="mute">${m}</span><button class="del">מחיקה</button></li>`).join('');
const noteRows = () => NOTES.map(([t, d]) => `<li><span>${t}</span><span class="mute">${d}</span><button class="del">מחיקה</button></li>`).join('');

function toast(text) {
  let el = $('#toast');
  if (!el) {
    el = Object.assign(document.createElement('div'), { id: 'toast' });
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(el.timer);
  el.timer = setTimeout(() => el.classList.remove('on'), 2000);
}
document.addEventListener('click', (e) => {
  if (e.target.closest('.del') && confirm('למחוק? לא ניתן לבטל פעולה זו.')) e.target.closest('li').remove();
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  toast('נשמר (בעיצוב בלבד, שום דבר לא נשלח)');
  e.target.reset();
});
function tabs(buttons, onShow) {
  $$(buttons).forEach((b) => (b.onclick = () => {
    $$(buttons).forEach((x) => x.setAttribute('aria-pressed', x === b));
    $$('.view').forEach((v) => (v.hidden = v.id !== b.dataset.view));
    onShow?.(b.dataset.view);
  }));
}
