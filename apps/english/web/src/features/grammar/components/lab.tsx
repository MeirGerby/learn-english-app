import { useState } from 'react';
import {
  parts,
  verbs,
  tails,
  tenses,
  type GrammarState,
} from '@learn-english/english-contract';
import { Back, Heading, To, useGrammar, colors } from '../use-grammar';
type Combo = GrammarState['lab'];
const subjects = ['I', 'You', 'She', 'He', 'It', 'We', 'They'],
  forms = ['חיוב', 'שלילה', 'שאלה'],
  pron = ['אני', 'אתם', 'היא', 'הוא', 'הוא / היא', 'אנחנו', 'הם'];
export function sentence([s, v, f, t]: Combo) {
  const sub = subjects[s],
    third = [2, 3, 4].includes(s),
    be = s === 0 ? 'am' : third ? 'is' : 'are',
    w = verbs[v];
  const pastBe = s === 0 || third ? 'was' : 'were';
  let time = ['every day', 'right now', 'yesterday', 'tomorrow', 'many times'][
      t
    ],
    aux = [third ? 'does' : 'do', be, 'did', 'will', third ? 'has' : 'have'][t],
    verb = [!f && third ? w[3] : w[0], w[4], f ? w[0] : w[1], w[0], w[2]][t],
    rest = tails[v],
    why = [
      'בחיוב רק גוף שלישי יחיד משנה את צורת הפועל.',
      'בפעולה שמתרחשת עכשיו משתמשים ב־am, is או are ובסיומת ing.',
      'במשפט חיובי בעבר משתמשים ב־V2. בשלילה ובשאלה באים did וצורת הבסיס.',
      'אחרי will משתמשים בצורת הבסיס של הפועל.',
      'אחרי have או has משתמשים ב־V3. כאן מספרים על ניסיון עד היום.',
    ][t];
  if (t === 0) {
    if (f)
      why = `עם ${sub} משתמשים ב־${aux}. הפועל הראשי נשאר בצורת הבסיס ${w[0]}.`;
    else if (third)
      why =
        v === 2
          ? 'לפני y יש עיצור, לכן מחליפים את y ב־ies.'
          : v === 3 || v === 4
            ? 'לפועל הזה מוסיפים es בגוף שלישי יחיד.'
            : 'עם he, she, it מוסיפים כאן s לפועל.';
  }
  if (v === 16) {
    aux = t === 2 ? pastBe : be;
    rest = 'happy';
    verb = '';
    why = 'עם To Be לא מוסיפים do או does. בשאלה מעבירים את הפועל להתחלה.';
    time = t === 0 ? 'at home' : 'yesterday';
  } else if (!f && (t === 0 || t === 2)) aux = '';
  const pieces: [string, number][] = [];
  const add = (x: string, k: number) => {
    if (x) pieces.push([x, k]);
  };
  if (f === 2) add(aux[0].toUpperCase() + aux.slice(1), 4);
  add(f === 2 && s !== 0 ? sub.toLowerCase() : sub, 0);
  if (f !== 2)
    add(
      f === 1
        ? aux === 'am'
          ? 'am not'
          : aux === 'will'
            ? "won't"
            : aux + "n't"
        : aux,
      4,
    );
  add(verb, 1);
  add(rest, 2);
  add(time + (f === 2 ? '?' : '.'), 3);
  return { pieces, why, text: pieces.map((p) => p[0]).join(' ') };
}

function Choices({
  items,
  selected,
  onPick,
  rtl = false,
}: {
  items: string[];
  selected: number;
  onPick: (i: number) => void;
  rtl?: boolean;
}) {
  return (
    <div className="chips" dir={rtl ? 'rtl' : 'ltr'}>
      {items.map((s, i) => (
        <button
          key={s}
          aria-pressed={selected === i}
          className={selected === i ? 'on' : ''}
          onClick={() => onPick(i)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
export function Lab() {
  const { state, view, user, send, busy } = useGrammar(),
    idx = Number(view.split('/')[1]);
  const [local, set] = useState<Combo | undefined>(
      view.startsWith('lab/time')
        ? [2, 0, 0, Math.min(4, Number(view.slice(-1)) || 0)]
        : Number.isInteger(idx)
          ? [
              idx === 1 ? 6 : 2,
              idx === 7 ? 16 : idx === 3 ? 2 : 0,
              idx === 4 ? 1 : [5, 6].includes(idx) ? 2 : 0,
              0,
            ]
          : undefined,
    ),
    [role, explain] = useState<number>();
  const combo = local ?? state.lab,
    [s, v, f, t] = combo,
    z = sentence(combo),
    be = v === 16;
  const labels = [
    'נושא',
    'פועל',
    'השלמה',
    'תיאור זמן',
    be ? 'פועל' : 'פועל עזר',
  ];
  const explanations = [
    'מי מבצע את הפעולה? כאן הנושא הוא ' + pron[s],
    'הפעולה במשפט · ' + verbs[v][5],
    be
      ? 'תואר המתאר את הנושא'
      : 'מידע שמשלים את הפעולה, למשל מה עושים או איפה.',
    'מתי או באיזו תדירות הפעולה מתרחשת?',
    be
      ? 'הפועל To Be מקשר את הנושא לתיאור שלו.'
      : 'פועל העזר מסמן את הזמן או את צורת המשפט.',
  ];
  async function change(i: number, n: number) {
    const lab: Combo = [...combo];
    lab[i] = n;
    if (i === 1 && n === 16) lab[3] = 0;
    explain(undefined);
    set(lab);
    if (user && (await send({ action: 'lab', lab }))) set(undefined);
  }
  return (
    <>
      {Number.isInteger(idx) ? (
        <Back to={'lesson/' + idx} text="חזרה לשיעור" />
      ) : (
        <Back />
      )}
      <Heading
        title="מעבדת משפטים"
        sub="שנו רכיב ובדקו מה קורה למשפט. לחיצה על חלק צבעוני תגלה את התפקיד שלו."
      />
      <fieldset className="card stack lab" disabled={busy}>
        <Choices
          items={be ? [tenses[0], tenses[2]] : tenses}
          selected={be ? t / 2 : t}
          onPick={(n) => void change(3, be ? n * 2 : n)}
        />
        <div className="focus">
          <div className="tokens" dir="ltr">
            {z.pieces.map(([x, k]) => (
              <button
                key={k}
                style={{
                  background: [
                    '#d4e7fa',
                    '#dbedbb',
                    '#ffe2a9',
                    '#e8def7',
                    '#ffddcd',
                  ][k],
                }}
                onClick={() => explain(k)}
              >
                {x}
                <small dir="rtl">{labels[k]}</small>
              </button>
            ))}
          </div>
          <p aria-live="polite">{role == null ? z.why : explanations[role]}</p>
        </div>
        <div className="dual stack">
          <div>
            <h3>מי הנושא?</h3>
            <Choices
              items={subjects}
              selected={s}
              onPick={(i) => void change(0, i)}
            />
          </div>
          <div>
            <h3>צורת המשפט</h3>
            <Choices
              rtl
              items={forms}
              selected={f}
              onPick={(i) => void change(2, i)}
            />
          </div>
        </div>
        <div>
          <h3>בחירת פועל</h3>
          <Choices
            items={[...verbs.slice(0, 11).map((w) => w[0]), 'be']}
            selected={be ? 11 : v}
            onPick={(i) => void change(1, i === 11 ? 16 : i)}
          />
        </div>
      </fieldset>
      <h2 className="section">אותו רעיון בצורות שונות</h2>
      <div className="stack">
        {forms.map((x, i) => (
          <div key={x} className="between listitem">
            <b>{x}</b>
            <bdi>{sentence([s, v, i, t]).text}</bdi>
          </div>
        ))}
      </div>
    </>
  );
}
export function Times() {
  const { start, user, send, go } = useGrammar();
  return (
    <>
      <Back />
      <Heading
        title="זמנים באנגלית"
        sub="מסלול מלא בהווה פשוט וארבע טעימות להשוואה."
      />
      <div className="stack">
        <To to="path" cls="listitem between current">
          <b>Present Simple</b>הווה פשוט · 12 שיעורים ←
        </To>
        {tenses.slice(1).map((name, i) => (
          <section className="card stack" key={name}>
            <div className="between">
              <h2>{name}</h2>
              <span className="tag">
                {['הווה ממושך', 'עבר פשוט', 'עתיד פשוט', 'הווה מושלם'][i]}
              </span>
            </div>
            <p>{sentence([2, 0, 0, i + 1]).why}</p>
            {forms.map((x, f) => (
              <div dir="ltr" key={x}>
                {sentence([2, 0, f, i + 1]).text}
              </div>
            ))}
            <div className="links">
              <button
                className="btn"
                onClick={() => start(name, ['time:' + i])}
              >
                שאלת תרגול
              </button>
              <button
                className="btn outline"
                onClick={() => {
                  if (user)
                    void send({ action: 'lab', lab: [2, 0, 0, i + 1] }).then(
                      (ok) => {
                        if (ok) void go('lab');
                      },
                    );
                  else void go('lab/time' + (i + 1));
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
              style={{ background: colors[i] }}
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
