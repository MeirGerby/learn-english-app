import { drill } from './lab';
import { useState, type CSSProperties } from 'react';
import {
  verbs,
  parts,
  tenses,
  gapId,
  subjectForm,
} from '@learn-english/english-contract';
import {
  Back,
  Heading,
  To,
  Bar,
  colors,
  shuffle,
  useGrammar,
} from '../use-grammar';
const verbQs = (indices: number[]) =>
  shuffle(
    indices.flatMap((i) =>
      [0, 1, 2, 3, 4]
        .map((j) => 'verb:' + i + ':' + j)
        .concat([
          gapId(2, 0, i),
          gapId(5, 2, i),
          gapId(3, 4, i),
          subjectForm(2, 0, i, 0),
          subjectForm(6, 2, i, 1),
          subjectForm(3, 3, i, 2),
        ]),
    ),
  ).slice(0, indices.length === 1 ? 11 : 20);
export function Dictionary() {
  const { state: s, send, start, busy } = useGrammar(),
    [term, search] = useState(''),
    [filter, set] = useState(0);
  const list = verbs
    .map((v, i) => ({ v, i, mark: s.marks[i] }))
    .filter(
      ({ v, mark }) =>
        (!filter ||
          mark === [undefined, 'known', 'unknown', undefined][filter]) &&
        v.join(' ').toLowerCase().includes(term.trim().toLowerCase()),
    );
  return (
    <>
      <Back />
      <Heading
        title="מילון הפעלים"
        sub="חפשו לפי אחת הצורות או לפי התרגום. הסימונים במילון הדקדוק נשמרים בנפרד מסימוני המשחקים."
      >
        <To to="practice">תרגול פעלים</To>
      </Heading>
      <div className="stack">
        <input
          aria-label="חיפוש פועל"
          placeholder="חיפוש, למשל went או ללכת"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <div className="chips">
          {['הכול', 'יודע/ת', 'לא יודע/ת', 'טרם סומן'].map((x, i) => (
            <button
              key={x}
              aria-pressed={filter === i}
              className={filter === i ? 'on' : ''}
              onClick={() => set(i)}
            >
              {x}
            </button>
          ))}
          {list.length > 0 && (
            <button
              onClick={() => start('תרגול פעלים', verbQs(list.map((x) => x.i)))}
            >
              תרגול מתוך {list.length} פעלים
            </button>
          )}
        </div>
        <div className="dict">
          {!list.length && <p>אין פעלים מתאימים. נסו סינון אחר.</p>}
          {list.map(({ v, i, mark }) => (
            <div className="card" key={i}>
              <div className="between">
                <h3>
                  <bdi>{v[0]}</bdi> · {v[5]}
                </h3>
                <div className="row">
                  {(['known', 'unknown', 'clear'] as const).map((m, j) => (
                    <button
                      key={m}
                      disabled={busy}
                      aria-label={v[0] + ' ' + ['יודע', 'לא יודע', 'הסרה'][j]}
                      aria-pressed={(mark ?? 'clear') === m}
                      className={
                        'mark ' +
                        ((mark ?? 'clear') === m
                          ? ['good', 'bad', 'soft'][j]
                          : '')
                      }
                      onClick={() =>
                        void send({ action: 'mark', verb: i, mark: m })
                      }
                    >
                      {['✓', '✗', '–'][j]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="forms" dir="ltr">
                {v.slice(0, 5).map((x, k) => (
                  <div key={k}>
                    <small>{['V1', 'V2', 'V3', 'He/She', 'ING'][k]}</small>
                    {x}
                  </div>
                ))}
              </div>
              <div className="between">
                <small>
                  {i === 19
                    ? 'שתי צורות מקובלות'
                    : i === 6
                      ? 'בעבר מבטאים כמו red'
                      : i === 16
                        ? 'עם I משתמשים ב־am ועם רבים ב־are'
                        : v[1].endsWith('ed') && v[1] === v[2]
                          ? 'רגיל'
                          : 'חריג'}
                </small>
                <button
                  className="textlink"
                  onClick={() => start('תרגול פעלים', verbQs([i]))}
                >
                  תרגול ←
                </button>
                <To to={'lab/verb' + i} cls="btn outline full">
                  כל ההטיות של <bdi>{v[0]}</bdi>
                </To>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
export function Practice() {
  const { state: s, questions, data, start, due, wrong } = useGrammar(),
    bank = data.questions.filter((q) => q.id.startsWith('v1:'));
  const games: [string, string[]][] = [
    [
      'תרגול מעורב',
      shuffle(bank)
        .slice(0, 10)
        .map((q) => q.id),
    ],
    ['סידור מילים', bank.filter((q) => q.type === 'order').map((q) => q.id)],
    [
      'שינוי ותיקון משפטים',
      bank.filter((q) => q.type === 'input').map((q) => q.id),
    ],
    ['זיהוי חלקי דיבר', shuffle(parts.map((_, i) => 'part:' + i))],
    [
      'השלמת משפטים',
      shuffle(bank.filter((q) => q.text.includes('___')))
        .slice(0, 8)
        .map((q) => q.id),
    ],
  ];
  const all = verbs.map((_, i) => i),
    groups = [
      all,
      all.filter((i) => s.marks[i] === 'known'),
      all.filter((i) => s.marks[i] === 'unknown'),
      all.filter((i) => wrong.some((k) => questions.get(k)?.verb === i)),
    ];
  return (
    <>
      <Back />
      <Heading title="תרגול אישי" sub="בחרו מה לחזק היום." />
      <div className="links">
        <To to="times" cls="btn outline">
          12 הזמנים
        </To>
        <To to="people" cls="btn outline">
          גופים ושייכות
        </To>
        <button
          className="btn"
          onClick={() =>
            start(
              'כל הזמנים',
              shuffle(tenses.map((_, i) => shuffle(drill(i))[0])),
            )
          }
        >
          משפט מכל זמן
        </button>
      </div>
      <div className="stack block">
        {Object.keys(s.active).length > 0 && <h3>תרגולים ששמרתי</h3>}
        {Object.entries(s.active).map(([k, r]) => (
          <To key={k} to={'quiz/' + k} cls="listitem between current">
            המשך {r.title} · שאלה {r.answers.length + 1} מתוך {r.ids.length} ←
          </To>
        ))}
      </div>
      <div className="dual">
        <To to="review" cls="card lift">
          <h3>חזרה על טעויות</h3>
          {wrong.length} שאלות
        </To>
        <To to="daily" cls="card lift">
          <h3>החזרה היומית</h3>
          {due.length} שאלות להיום
        </To>
      </div>
      <h2 className="section">משחקי דקדוק</h2>
      <div className="dual">
        {games.map(([t, ids]) => (
          <button key={t} className="btn outline" onClick={() => start(t, ids)}>
            {t}
          </button>
        ))}
        <To to="match" cls="btn outline">
          התאמת פעלים
        </To>
      </div>
      <div className="between section">
        <h2>תרגול לפי המילים שלי</h2>
        <To to="verbs" cls="textlink">
          עריכת סימונים
        </To>
      </div>
      <div className="card stack">
        <p>לכל 100 הפעלים יש תרגילי הטיה וכתיבת משפטים.</p>
        <div className="chips">
          {['כל הפעלים', 'יודע/ת', 'לא יודע/ת', 'פעלים שטעיתי בהם'].map(
            (x, i) =>
              groups[i].length ? (
                <button
                  key={i}
                  onClick={() => start('תרגול פעלים', verbQs(groups[i]))}
                >
                  {x} · {groups[i].length}
                </button>
              ) : i === 3 ? (
                <small key={i}>עדיין אין טעויות בפעלים</small>
              ) : (
                <To key={i} to="verbs" cls="">
                  {x} · לסימון במילון
                </To>
              ),
          )}
        </div>
      </div>
      <div className="stack block">
        {data.custom.map((c) => (
          <To key={c.id} to={'custom/' + c.id} cls="listitem">
            {c.title}
          </To>
        ))}
      </div>
    </>
  );
}
export function Review() {
  const { state: s, view, due, review, wrong, questions, start } = useGrammar(),
    a = view === 'daily' ? due : wrong;
  return (
    <>
      <Back to="practice" text="לתרגול" />
      <Heading
        title={view === 'daily' ? 'החזרה היומית' : 'חזרה על טעויות'}
        sub={
          a.length
            ? a.length + ' שאלות לתרגול'
            : 'אין כרגע שאלות שממתינות לחזרה'
        }
      >
        {a.length ? (
          <button
            className="btn"
            onClick={() => start('חזרה אישית', shuffle(a).slice(0, 20))}
          >
            התחלת חזרה
          </button>
        ) : (
          <To to="practice">תרגול חדש</To>
        )}
      </Heading>
      <div className="stack">
        {a.map((k) => (
          <div key={k} className="listitem between">
            <strong>{questions.get(k)?.skill}</strong>
            <bdi>{questions.get(k)?.text}</bdi>
            <button className="textlink" onClick={() => start('חזרה', [k])}>
              תרגול
            </button>
          </div>
        ))}
      </div>
      <h2 className="section">החזרות הבאות</h2>
      <p>
        אחרי הצלחה חוזרים כעבור יום, 3 ימים, שבוע, שבועיים ואז כל 30 יום. טעות
        מחזירה את השאלה לתרגול מיידי.
      </p>
      {review
        .filter((k) => !due.includes(k))
        .sort((a, b) => s.review[a].time - s.review[b].time)
        .map((k) => (
          <div key={k} className="between listitem block">
            <bdi>{questions.get(k)?.text}</bdi>
            <small>{new Date(s.review[k].time).toLocaleString('he-IL')}</small>
          </div>
        ))}
    </>
  );
}
export function Stats() {
  const { state: s, due, start, data } = useGrammar(),
    rec = [
      ...new Set(
        s.history
          .filter((x) => !x.guided)
          .slice(0, 20)
          .map((x) => x.id),
      ),
    ],
    kept = rec.filter((k) => s.review[k].step >= 2).length,
    counts = Object.entries(s.counts),
    total = counts.reduce((t, [, v]) => t + v.total, 0),
    right = counts.reduce((t, [, v]) => t + v.right, 0);
  return (
    <>
      <Back />
      <Heading
        title="ההתקדמות שלי"
        sub="הנתונים מחושבים לפי הפעילות בחשבון שלך."
      >
        <To to="review">לחזרה על טעויות</To>
      </Heading>
      <div className="tiles">
        {[
          ['השלמת המסלול', Math.round((100 * s.done.length) / 12) + '%'],
          ['דיוק כללי', total ? Math.round((100 * right) / total) + '%' : '—'],
          ['תשובות שנבדקו', total],
          ['לחזרה היום', due.length],
        ].map(([t, n], i) => (
          <div
            key={i}
            className="tile"
            style={{ '--tone': colors[i], minHeight: 0 } as CSSProperties}
          >
            <b>{t}</b>
            <div className="metric">{n}</div>
          </div>
        ))}
      </div>
      <h2 className="section">מה נשאר בזיכרון?</h2>
      <div className="card stack">
        <b>
          {rec.length
            ? kept +
              ' מתוך ' +
              rec.length +
              ' שאלות שונות נענו נכון גם בחזרה מאוחרת.'
            : 'עוד אין מספיק תרגול עצמאי.'}
        </b>
        <Bar value={rec.length ? (100 * kept) / rec.length : 0} />
        <p>
          המדד מתייחס לשאלות שונות ב־20 הניסיונות העצמאיים האחרונים. חזרה מיידית
          על אותה שאלה לא מעלה את רמת השליטה.
        </p>
      </div>
      <h2 className="section">מיומנויות</h2>
      <div className="dual">
        {!counts.length && <To to="path">מתחילים ללמוד</To>}
        {counts.map(([k, v]) => {
          const skill = k.slice(6),
            p = Math.round((100 * v.right) / v.total),
            ids = tenses.includes(skill)
              ? drill(tenses.indexOf(skill))
              : data.questions
                  .filter((q) => q.skill === skill)
                  .map((q) => q.id);
          return (
            <div key={k} className="card stack">
              <div className="between">
                <b>{skill}</b>
                <b>{p}%</b>
              </div>
              <Bar value={p} />
              <div className="between">
                <small>{v.total} ניסיונות</small>
                {!!ids.length && (
                  <button
                    className="textlink"
                    onClick={() =>
                      start('תרגול ממוקד', shuffle(ids).slice(0, 12))
                    }
                  >
                    חיזוק הנושא
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <h2 className="section">היסטוריית תשובות · 100 האחרונות</h2>
      <div className="stack">
        {s.history.map((x, i) => (
          <details key={i}>
            <summary>
              {x.ok ? '✓' : '✗'} {x.skill} ·{' '}
              {new Date(x.at).toLocaleDateString('he-IL')}{' '}
              {x.guided ? '· מודרך' : ''}
            </summary>
            <div>
              <bdi>{x.prompt}</bdi> · <bdi>{x.value}</bdi>
            </div>
            <b>{x.solution}</b>
            <p>{x.why}</p>
          </details>
        ))}
      </div>
    </>
  );
}
export function Match() {
  const { state, send, busy } = useGrammar(),
    [finished, finish] = useState(false),
    [initial] = useState(() =>
      shuffle([3, 5, 7, 8, 9, 10, 11, 12, 15, 17, 18, 21, 22, 24]).slice(0, 5),
    ),
    pairs =
      state.board && (state.board.done.length < 5 || finished)
        ? state.board.pairs
        : initial,
    [order] = useState(() => shuffle([0, 1, 2, 3, 4])),
    right = order.map((i) => pairs[i]),
    [choice, set] = useState<number>(),
    done = finished
      ? pairs
      : state.board && state.board.done.length < 5
        ? state.board.done
        : [],
    [msg, say] = useState('התאימו זוגות');
  async function pair(i: number, j: number) {
    if (!j) {
      set(i);
      say('בחרו צורת עבר');
      return;
    }
    if (choice === undefined) return say('בחרו קודם פועל בצד שמאל');
    if (done.includes(choice)) return set(undefined);
    const saved = await send({
      action: 'answer',
      event: crypto.randomUUID(),
      question: 'verb:' + choice + ':1',
      value: verbs[i][1],
      board: pairs,
    });
    const res = saved?.history[0];
    if (!res) return;
    if (saved?.board?.done.length === 5) finish(true);
    set(undefined);
    say(res.ok ? 'התאמה נכונה!' : 'נסו שוב');
  }
  return (
    <>
      <Back to="practice" text="לתרגול" />
      <Heading
        title="התאמת פעלים"
        sub="בחרו פועל משמאל ואז את צורת העבר שלו מימין."
      />
      <div className="card">
        <div
          className="dual"
          dir="ltr"
          style={{ gridTemplateColumns: '1fr 1fr' }}
        >
          {[pairs, right].map((list, j) => (
            <div className="stack center" key={j}>
              <b>V{j + 1}</b>
              {list.map((i) => (
                <button
                  key={i}
                  className={
                    'opt ' +
                    (done.includes(i) ? 'good' : !j && i === choice ? 'on' : '')
                  }
                  onClick={() => void pair(i, j)}
                  disabled={busy || done.includes(i)}
                >
                  {verbs[i][j]}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="center block" aria-live="polite">
          {msg} · {done.length} מתוך 5
        </div>
        {done.length === 5 && <To to="practice">לתרגול נוסף</To>}
      </div>
    </>
  );
}
