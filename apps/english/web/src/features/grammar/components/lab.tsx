import { useState, type CSSProperties } from 'react';
import {
  buildSentence,
  parts,
  people,
  periods,
  verbs,
  tenses,
  tenseGroups,
  tenseInfo,
  modes,
  gapId,
  subjectForm,
  uncommon,
  type GrammarState,
} from '@learn-english/english-contract';
import { Back, Heading, To, useGrammar, colors, shuffle } from '../use-grammar';
type Combo = GrammarState['lab'];
const order = tenseGroups.flat();
function group(t: number) {
  return tenseGroups.findIndex((g) => g.includes(t));
}
function Choose({
  list,
  idx,
  onPick,
  rtl = false,
}: {
  list: string[];
  idx: number;
  onPick: (i: number) => void;
  rtl?: boolean;
}) {
  return (
    <div className="chips" dir={rtl ? 'rtl' : 'ltr'}>
      {list.map((x, i) => (
        <button
          key={x}
          className={i === idx ? 'on' : ''}
          aria-pressed={i === idx}
          onClick={() => onPick(i)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
function VerbSelect({
  value,
  change,
}: {
  value: number;
  change: (v: number) => void;
}) {
  return (
    <label>
      בחירת פועל
      <select
        dir="ltr"
        value={value}
        onChange={(e) => change(Number(e.target.value))}
      >
        {verbs.map((v, i) => (
          <option value={i} key={v[0]}>
            {v[0]} · {v[5]}
          </option>
        ))}
      </select>
    </label>
  );
}
export function drill(t: number, v?: number) {
  const candidates = shuffle(
    verbs.map((_, i) => i).filter((i) => !uncommon(i, t)),
  );
  const subjects = shuffle([0, 1, 2, 3, 5, 6]);
  return Array.from({ length: 12 }, (_, i) =>
    subjectForm(
      subjects[(i + Math.floor(i / 6)) % 6],
      t,
      v ?? candidates[i],
      i % 3,
    ),
  );
}
function gaps(t: number) {
  return shuffle(verbs.map((_, i) => i).filter((i) => !uncommon(i, t)))
    .slice(0, 10)
    .map((v, i) => gapId([2, 6, 0, 3, 5, 1][i % 6], t, v));
}
function drillVerb(v: number) {
  return order
    .filter((t) => !uncommon(v, t))
    .flatMap((t, i) =>
      modes.map((_, f) =>
        subjectForm([0, 1, 2, 3, 5, 6][(i + f) % 6], t, v, f),
      ),
    );
}
function Examples({ s, t, v }: { s: number; t: number; v: number }) {
  return (
    <div className="stack">
      {modes.map((label, f) => {
        const x = buildSentence(s, t, v, f);
        return (
          <div className="sample" key={label}>
            <span className="tag">{label}</span>
            <div dir="ltr">
              <small>{x.template}</small>
              <div lang="en">{x.text}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
function Matrix({
  s,
  t,
  v,
  f,
}: {
  s: number;
  t: number;
  v: number;
  f: number;
}) {
  const { start } = useGrammar();
  return (
    <>
      <div className="between section">
        <h2>
          כל ההטיות של <bdi>{verbs[v][0]}</bdi>
        </h2>
        <button
          className="btn"
          onClick={() => start('תרגול · ' + verbs[v][0], drillVerb(v))}
        >
          תרגול בכל הזמנים
        </button>
      </div>
      <p>
        בכל שורה אפשר לפתוח את שבעת הגופים בחיוב, בשלילה ובשאלה. הצורות הנדירות
        מסומנות ומוחרגות מסבבי המשפטים.
      </p>
      <div className="stack block">
        {order.map((i) => (
          <details key={i} className={i === t ? 'current' : ''}>
            <summary>
              <bdi>{tenses[i]}</bdi> · {tenseInfo[i][0]}
              <div dir="ltr" className="matrix-title">
                {buildSentence(s, i, v, f).clause}
              </div>
              {uncommon(v, i) && <small>שימוש נדיר</small>}
            </summary>
            <p className="block">
              {tenseInfo[i][1]}{' '}
              {uncommon(v, i) && buildSentence(s, i, v, f).note}
            </p>
            <div className="verb-grid" dir="ltr">
              {people.map(([person], j) => (
                <div key={person}>
                  {modes.map((label, k) => (
                    <div key={k}>
                      <small dir="rtl">{label}</small>
                      {buildSentence(j, i, v, k).clause}
                      {k === 2 ? '?' : ''}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
export function Lab() {
  const { state, view, user, send, busy, start } = useGrammar(),
    arg = view.split('/')[1],
    idx = Number(arg),
    fromLesson = Number.isInteger(idx) && idx >= 0 && idx < 12;
  const [local, set] = useState<Combo | undefined>(() => {
      if (arg && /^pick[0-6]-[0-9]{1,2}-(?:[0-9]|1[01])$/.test(arg)) {
        const [s, v, t] = arg.slice(4).split('-').map(Number);
        return [s, v, 0, t];
      }
      if (fromLesson)
        return [
          idx === 1 ? 6 : 2,
          idx === 7 ? 16 : idx === 3 ? 2 : 0,
          idx === 4 ? 1 : [5, 6].includes(idx) ? 2 : 0,
          0,
        ];
      if (arg && /^verb\d{1,2}$/.test(arg))
        return [state.lab[0], Number(arg.slice(4)), state.lab[2], state.lab[3]];
      return undefined;
    }),
    [role, explain] = useState<number>();
  const combo = local ?? state.lab,
    [s, v, f, t] = combo,
    z = buildSentence(s, t, v, f),
    period = group(t);
  async function change(i: number, n: number) {
    const lab: Combo = [...combo];
    lab[i] = n;
    set(lab);
    explain(undefined);
    if (user) {
      const saved = await send({ action: 'lab', lab });
      if (saved) set(undefined);
    }
  }
  const labels = [
    'פועל עזר',
    'נושא',
    'פועל עזר',
    'שלילה',
    'פועל',
    'השלמה',
    'זמן',
  ];
  const notes = [
    'בשאלה מעבירים את פועל העזר הראשון לפני הנושא.',
    people[s][1] + ' · הנושא קובע את ההתאמה לפועל.',
    z.note,
    'המילה not באה אחרי פועל העזר הראשון.',
    verbs[v][5] + ' · ' + z.note,
    'המשך המשפט משלים את משמעות הפועל.',
    'ביטוי הזמן מתאים להקשר. הוא אינו קובע לבדו את הזמן הדקדוקי.',
  ];
  if (v === 16 && [0, 2].includes(t)) {
    labels[0] = 'פועל';
    labels[2] = 'פועל';
    notes[0] = z.note;
  }
  return (
    <>
      {fromLesson ? <Back to={'lesson/' + idx} text="חזרה לשיעור" /> : <Back />}
      <Heading
        title="מעבדת משפטים"
        sub="בחרו זמן, גוף ופועל. לחיצה על חלק במשפט תסביר את תפקידו."
      >
        <To to="people" cls="btn outline">
          גופים ושייכות
        </To>
      </Heading>
      <fieldset className="card lab stack" disabled={busy}>
        <Choose
          rtl
          list={periods}
          idx={period}
          onPick={(p) =>
            void change(3, tenseGroups[p][tenseGroups[period].indexOf(t)])
          }
        />
        <Choose
          list={tenseGroups[period].map((i) => tenses[i])}
          idx={tenseGroups[period].indexOf(t)}
          onPick={(i) => void change(3, tenseGroups[period][i])}
        />
        <div className="focus">
          <strong>
            {tenseInfo[t][0]} · {modes[f]}
          </strong>
          <div className="formula" dir="ltr">
            {z.template}
          </div>
          <div className="tokens" dir="ltr">
            {z.parts.map(
              (part, k) =>
                part && (
                  <button
                    key={k}
                    style={
                      {
                        '--token-color': [
                          '#ffd9c3',
                          '#d4e7fa',
                          '#ffd9c3',
                          '#f8d2cf',
                          '#dbedbb',
                          '#ffe2a9',
                          '#e8def7',
                        ][k],
                      } as CSSProperties
                    }
                    onClick={() => explain(k)}
                  >
                    {part}
                    {k === 6 ? z.end : ''}
                    <small dir="rtl">{labels[k]}</small>
                  </button>
                ),
            )}
          </div>
          <p aria-live="polite">{role === undefined ? z.note : notes[role]}</p>
        </div>
        <div className="dual stack">
          <div>
            <h3>מי הנושא?</h3>
            <Choose
              list={people.map((p) => p[0])}
              idx={s}
              onPick={(n) => void change(0, n)}
            />
          </div>
          <div>
            <h3>צורת המשפט</h3>
            <Choose
              rtl
              list={modes}
              idx={f}
              onPick={(n) => void change(2, n)}
            />
          </div>
        </div>
        <VerbSelect value={v} change={(n) => void change(1, n)} />
        <div className="forms" dir="ltr">
          {verbs[v].slice(0, 5).map((x, i) => (
            <div className="pill" key={i}>
              <small>{['V1', 'V2', 'V3', 'He / She / It', 'V-ing'][i]}</small>
              {x}
            </div>
          ))}
        </div>
      </fieldset>
      <div className="between section">
        <h2>אותו רעיון בשלוש צורות</h2>
        {!uncommon(v, t) && (
          <button
            className="btn"
            onClick={() => start(tenses[t] + ' · ' + verbs[v][0], drill(t, v))}
          >
            תרגול בזמן הזה
          </button>
        )}
      </div>
      <Examples s={s} t={t} v={v} />
      <Matrix s={s} t={t} v={v} f={f} />
    </>
  );
}
export function Times() {
  const { state, start, user, send, go } = useGrammar(),
    [s, set] = useState(state.lab[0]),
    [v, choose] = useState(0),
    [period, select] = useState(0);
  return (
    <>
      <Back />
      <Heading
        title="12 הזמנים באנגלית"
        sub="בחרו גוף ופועל כדי להשוות בין התבניות והדוגמאות."
      >
        <To to="path">מסלול הווה פשוט</To>
      </Heading>
      <div className="card stack">
        <Choose rtl list={periods} idx={period} onPick={select} />
        <Choose list={people.map((p) => p[0])} idx={s} onPick={set} />
        <VerbSelect value={v} change={choose} />
        <div className="soft round">
          Subject הוא הנושא. V1 היא צורת הבסיס, V2 היא צורת העבר, V3 היא צורת
          הבינוני השלישי ו־V-ing היא צורת הפועל בסיומת ing. שלוש הנקודות מייצגות
          את המשך המשפט.
        </div>
      </div>
      <div className="stack block">
        {tenseGroups[period].map((t) => (
          <section className="card stack" key={t}>
            <div className="between">
              <h2>{tenses[t]}</h2>
              <span className="tag">{tenseInfo[t][0]}</span>
            </div>
            <p>{tenseInfo[t][1]}</p>
            {uncommon(v, t) && (
              <div className="round bad">{buildSentence(s, t, v, 0).note}</div>
            )}
            <Examples s={s} t={t} v={v} />
            <div className="links">
              <button
                className="btn outline"
                onClick={() => start(tenses[t], gaps(t))}
              >
                השלמת 10 משפטים
              </button>
              <button
                className="btn"
                onClick={() => start(tenses[t], drill(t))}
              >
                כתיבת 12 משפטים
              </button>
              <button
                className="btn outline"
                onClick={() => {
                  if (user)
                    void send({ action: 'lab', lab: [s, v, 0, t] }).then(
                      (ok) => {
                        if (ok) void go('lab');
                      },
                    );
                  else void go('lab/pick' + [s, v, t].join('-'));
                }}
              >
                פתיחה במעבדה
              </button>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
export function People() {
  const { start, data } = useGrammar(),
    [s, pick] = useState(0),
    p = people[s];
  const ids = data.questions
    .filter((q) => q.id.startsWith('person:'))
    .map((q) => q.id);
  return (
    <>
      <Back />
      <Heading
        title="גופים, כינויי גוף ושייכות"
        sub="בחרו גוף כדי לראות איך הוא משתנה לפי התפקיד שלו במשפט."
      >
        <button
          className="btn"
          disabled={!ids.length}
          onClick={() => start('גופים ושייכות', shuffle(ids))}
        >
          תרגול כל הגופים
        </button>
      </Heading>
      <div className="card stack">
        <Choose list={people.map((row) => row[0])} idx={s} onPick={pick} />
        <h2>
          {p[0]} · {p[1]}
        </h2>
        {[
          'נושא · מי עושה את הפעולה?',
          'מושא · על מי פועלים?',
          'שייכות לפני שם עצם',
          'שייכות עצמאית',
          'כינוי חוזר או מדגיש',
        ].map((x, i) => (
          <div className="between sample" key={x}>
            <div>
              <small>{x}</small>
              <h3 dir="ltr">{p[[0, 2, 3, 4, 5][i]]}</h3>
            </div>
            <bdi>
              {
                [
                  p[0] + (s >= 2 && s <= 4 ? ' plays.' : ' play.'),
                  'Look at ' + p[2] + '.',
                  p[3] + ' book',
                  s === 4
                    ? 'בדרך כלל אין צורה עצמאית'
                    : 'The book is ' + p[4] + '.',
                  p[0] + ' did it ' + p[5].split(' / ')[0] + '.',
                ][i]
              }
            </bdi>
          </div>
        ))}
        <div className="round soft">
          לפני שם עצם אומרים <bdi>my book</bdi>. כשהשם כבר מובן אומרים{' '}
          <bdi>It is mine.</bdi> הצורה <bdi>its</bdi> מציינת שייכות, ואילו{' '}
          <bdi>it's</bdi> היא קיצור של <bdi>it is</bdi> או <bdi>it has</bdi>.
        </div>
        <button
          className="btn outline"
          disabled={!ids.length}
          onClick={() =>
            start(
              'תרגול · ' + p[0],
              ids.filter((id) => id.startsWith('person:' + s + ':')),
            )
          }
        >
          תרגול הגוף שנבחר
        </button>
      </div>
      <h2 className="section">טבלת הגופים</h2>
      <div
        className="card tablebox"
        // גלילה אופקית במקלדת דורשת מיקוד באזור הטבלה.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="region"
        aria-label="טבלת גופים ושייכות"
      >
        <table dir="ltr">
          <thead>
            <tr>
              {['נושא', 'מושא', 'לפני שם עצם', 'שייכות עצמאית', 'חוזר'].map(
                (x) => (
                  <th key={x}>{x}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {people.map((row, i) => (
              <tr key={i} className={i === s ? 'soft' : ''}>
                {[0, 2, 3, 4, 5].map((j) => (
                  <td key={j}>{row[j]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card stack block">
        <h3>שייכות עם שמות</h3>
        <p>
          ביחיד מוסיפים גרש ו־s כמו <bdi>Maya’s book</bdi>. ברבים שמסתיימים ב־s
          מוסיפים גרש בלבד כמו <bdi>the students’ books</bdi>. ברבים חריגים
          מוסיפים גרש ו־s כמו <bdi>the children’s room</bdi>.
        </p>
        <To to="lab">למעבדת המשפטים</To>
      </div>
    </>
  );
}
export function Parts() {
  const { start } = useGrammar();
  return (
    <>
      <Back />
      <Heading
        title="חלקי הדיבר"
        sub="לכל מילה יש תפקיד בתוך המשפט. נסו לזהות אותו לפי ההקשר."
      >
        <button
          className="btn"
          onClick={() =>
            start(
              'חלקי הדיבר',
              parts.map((_, i) => 'part:' + i),
            )
          }
        >
          תרגול כל התפקידים
        </button>
      </Heading>
      <div className="dual">
        {parts.map(([title, en, p, x, w, y], i) => (
          <section className="card stack" key={en}>
            <div className="between">
              <h3>{title}</h3>
              <span className="tag">{en}</span>
            </div>
            <p>{p}</p>
            <div dir="ltr" className="round soft">
              {x.slice(0, x.indexOf(w))}
              <strong>
                <u>{w}</u>
              </strong>
              {x.slice(x.indexOf(w) + w.length)}
            </div>
            <div className="between">
              <small>דוגמה נוספת · {y}</small>
              <button
                className="textlink"
                onClick={() => start(title, ['part:' + i])}
              >
                לתרגול ←
              </button>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
export function Structure() {
  const { start, data } = useGrammar(),
    [k, set] = useState(4);
  return (
    <>
      <Back />
      <Heading title="מבנה המשפט" sub="בחרו חלק במשפט וגלו מה הוא מוסיף." />
      <div className="card stack">
        <div className="tokens" dir="ltr">
          {['She', 'reads', 'a book', 'every evening.'].map((x, i) => (
            <button
              key={x}
              style={{ '--token-color': colors[i] } as CSSProperties}
              onClick={() => set(i)}
            >
              {x}
              <small>{['נושא', 'פועל', 'מושא', 'זמן'][i]}</small>
            </button>
          ))}
        </div>
        <div className="round soft center" aria-live="polite">
          {
            [
              'מי קוראת? היא. כינוי הגוף She הוא הנושא.',
              'מה היא עושה? קוראת. מוסיפים s כי הנושא הוא She.',
              'מה היא קוראת? ספר. זה המושא של הפועל.',
              'מתי היא קוראת? בכל ערב. הביטוי מעיד על הרגל.',
              'היא קוראת ספר בכל ערב.',
            ][k]
          }
        </div>
        <p>
          במשפט חיובי רגיל הנושא בא לפני הפועל. המושא מציין על מי או על מה
          מתבצעת הפעולה. יש גם משפטים בלי מושא, למשל She sleeps.
        </p>
        <div className="links">
          <button
            className="btn"
            onClick={() =>
              start(
                'מבנה המשפט',
                data.questions
                  .filter((q) => q.type === 'order')
                  .map((q) => q.id),
              )
            }
          >
            סידור משפטים
          </button>
          <To to="parts" cls="btn outline">
            כינויי גוף
          </To>
          <To to="lesson/5" cls="btn outline">
            פועלי עזר
          </To>
          <To to="lesson/7" cls="btn outline">
            To Be
          </To>
        </div>
      </div>
    </>
  );
}
