import { useEffect, useState } from 'react';
import { shuffle } from '@learn-english/english-contract';
import { Rocket, Volume2, Eye, Check, X, HelpCircle } from 'lucide-react';
import type { WordEntryWithId as Word } from '../../lib/words';
import type { catalog } from './catalog';
import {
  adjacent,
  board,
  encode,
  keypad,
  letters,
  normal,
  options,
  sentenceGap,
  sentenceOrderMatches,
  sentenceTokens,
} from './engine';
type Props = {
  word: Word;
  pool: Word[];
  game: keyof typeof catalog;
  answer: (right: boolean, points?: number, solution?: string) => void;
};
export function Puzzle({ word, pool, game, answer }: Props) {
  const [choices] = useState(() =>
    options(word, pool, game === 'radar' ? 6 : 4),
  );
  const [other] = useState(() =>
    Math.random() < 0.5 ? word : (choices.find((w) => w !== word) ?? word),
  );
  const [hidden, setHidden] = useState(false),
    [pick, setPick] = useState(-1),
    [bet, setBet] = useState(0);
  const [muted, setMuted] = useState(false);
  useEffect(
    () => () => {
      if (game === 'echo') window.speechSynthesis?.cancel();
    },
    [game],
  );
  const cue = <b className="arc-cue">{word.translation}</b>;
  const english = (
    <b className="arc-cue" dir="ltr" lang="en">
      {word.word}
    </b>
  );
  if (game === 'sentenceBuilder')
    return <SentenceBuilder word={word} answer={answer} />;
  if (game === 'fillBlank') return <FillBlank word={word} answer={answer} />;
  if (game === 'memory')
    return <Memory choices={choices} word={word} answer={answer} />;
  if (game === 'rescue') return <Rescue word={word} answer={answer} />;
  if (game === 'hunt') return <Hunt word={word} answer={answer} />;
  if (game === 'vault') return <Vault word={word} answer={answer} />;
  if (game === 'clues') return <Clues word={word} answer={answer} />;
  if (game === 'ladder')
    return <Ladder choices={choices} word={word} answer={answer} />;
  if (game === 'customs')
    return (
      <>
        <p>האם התרגום בדרכון נכון?</p>
        <div className="arc-pass">
          <small>HIGH TALK　✈　PASSPORT</small>
          {english}
          <strong>{other.translation}</strong>
        </div>
        <div className="arc-options">
          <button onClick={() => answer(other === word)}>
            <Check /> לאשר
          </button>
          <button onClick={() => answer(other !== word)}>
            <X /> לעצור
          </button>
        </div>
      </>
    );
  if (game === 'radar')
    return (
      <>
        <p>
          {hidden
            ? 'איפה הסתתרה המילה המתאימה?'
            : 'זכרו את המיקום של כל מילה, ואז כסו את הלוח.'}
        </p>
        {hidden && cue}
        <div className="arc-options">
          {choices.map((w, i) => (
            <button
              dir="ltr"
              key={w.word}
              aria-disabled={!hidden}
              onClick={() => hidden && answer(w === word)}
            >
              {hidden ? i + 1 : w.word}
            </button>
          ))}
        </div>
        {!hidden && (
          <button className="arc-primary" onClick={() => setHidden(true)}>
            זכרתי, כסו את הלוח
          </button>
        )}
      </>
    );
  if (game === 'echo') {
    function play(w: Word, i: number) {
      setPick(i);
      if (muted) return;
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        setMuted(true);
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(w.word);
      u.lang = 'en-US';
      u.rate = 0.85;
      u.onerror = (e) => {
        if (!['canceled', 'interrupted'].includes(e.error)) setMuted(true);
      };
      window.speechSynthesis.speak(u);
    }
    return (
      <>
        <p>האזינו לתחנות ובחרו את זו שמשדרת את המילה</p>
        {cue}
        <div aria-hidden="true" className="arc-wave">
          {[2, 4, 6, 3, 1, 5, 7, 4, 2, 6, 3, 4, 1, 3, 6, 4, 1, 2, 4, 6, 2].map(
            (h, i) => (
              <i
                key={i}
                style={{
                  height: h * 5 + 'px',
                  animationDelay: i * 0.035 + 's',
                }}
              />
            ),
          )}
        </div>
        <div className="arc-options">
          {choices.map((w, i) => (
            <button
              aria-pressed={pick === i}
              key={w.word}
              onClick={() => play(w, i)}
            >
              <Volume2 />
              {muted ? w.word : 'תחנה ' + (i + 1)}
            </button>
          ))}
        </div>
        <button className="arc-secondary" onClick={() => setMuted(!muted)}>
          {muted ? 'חזרה להאזנה' : 'לא שומעים? הציגו כתוביות'}
        </button>
        <button
          className="arc-primary"
          disabled={pick < 0}
          onClick={() => answer(choices[pick] === word)}
        >
          בחירת התחנה
        </button>
      </>
    );
  }
  return (
    <>
      {!bet ? (
        <>
          <p>
            בחרו כמה תרגומים יתחרו על הזכייה. יותר אפשרויות שוות יותר נקודות.
          </p>
          <div className="arc-bids">
            {[5, 10, 20].map((n, i) => (
              <button key={n} onClick={() => setBet(n)}>
                <strong>{n} נק׳</strong> {i + 2} תרגומים
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>העסקה שווה {bet} נקודות. איזה תרגום נכון?</p>
          {english}
          <div className="arc-options">
            {choices.map((w, i) =>
              w === word ||
              choices.slice(0, i).filter((x) => x !== word).length <
                (bet === 5 ? 1 : bet === 10 ? 2 : 3) ? (
                <button
                  aria-pressed={pick === i}
                  key={w.word}
                  onClick={() => setPick(i)}
                >
                  {w.translation}
                </button>
              ) : null,
            )}
          </div>
          <button
            className="arc-primary"
            disabled={pick < 0}
            onClick={() => answer(choices[pick] === word, bet)}
          >
            סגירת העסקה
          </button>
        </>
      )}
    </>
  );
}
type Task = Pick<Props, 'word' | 'answer'>;
type Multi = Task & { choices: Word[] };
function Memory({ choices, word, answer }: Multi) {
  const [tiles] = useState(() =>
    shuffle(
      choices.slice(0, 3).includes(word)
        ? choices.slice(0, 3)
        : [word, ...choices.slice(0, 2)],
    ).flatMap((w) => [w.word, w.translation]),
  );
  const [order] = useState(() => shuffle(tiles.map((_, i) => i)));
  const [opened, setOpened] = useState<number[]>([]),
    [tries, setTries] = useState(0);
  const target = tiles.indexOf(word.word);
  function flip(id: number) {
    if (opened.includes(id) || opened.length === 2) return;
    setOpened([...opened, id]);
    if (opened.length === 1) {
      if ([opened[0], id].every((x) => x === target || x === target + 1))
        answer(true, Math.max(4, 16 - tries * 2));
      else if (tries === 5) answer(false);
    }
  }
  return (
    <>
      <p>
        מצאו את הזוג המתאים לרמז — קלף בעברית וקלף באנגלית. נותרו {6 - tries}{' '}
        ניסיונות.
      </p>
      <b className="arc-cue">{word.translation}</b>
      <div className="arc-options">
        {order.map((id, i) => (
          <button
            key={id}
            aria-pressed={opened.includes(id)}
            onClick={() => flip(id)}
          >
            {opened.includes(id) ? (
              <bdi>{tiles[id]}</bdi>
            ) : (
              <>
                <HelpCircle />
                קלף {i + 1}
              </>
            )}
          </button>
        ))}
      </div>
      {opened.length === 2 && (
        <button
          className="arc-primary"
          onClick={() => {
            setTries(tries + 1);
            setOpened([]);
          }}
        >
          נסו זוג אחר
        </button>
      )}
    </>
  );
}
function Rescue({ word, answer }: Task) {
  const [used, setUsed] = useState(''),
    key = letters(word.word);
  const fuel = 5 - used.split('').filter((c) => !key.includes(c)).length;
  function guess(c: string) {
    const next = used + c;
    setUsed(next);
    if (key.split('').every((x) => next.includes(x)))
      answer(true, 5 + fuel * 2);
    else if (!key.includes(c) && fuel === 1) answer(false);
  }
  return (
    <>
      <div className="arc-flight" aria-hidden="true">
        <Rocket style={{ left: fuel * 14 + 3 + '%' }} />
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} className={n <= fuel ? 'lit' : ''} />
        ))}
      </div>
      <p>גלו את המילה. כל אות שגויה עולה ביחידת דלק.</p>
      <strong>
        {word.translation} · דלק {fuel}/5
      </strong>
      <b className="arc-cue" dir="ltr">
        {word.word
          .toUpperCase()
          .split('')
          .map((c) => (/[A-Z]/.test(c) && !used.includes(c) ? '＿' : c))
          .join('')}
      </b>
      <div className="arc-keys" dir="ltr">
        {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => (
          <button key={c} disabled={used.includes(c)} onClick={() => guess(c)}>
            {c}
          </button>
        ))}
      </div>
    </>
  );
}
function Hunt({ word, answer }: Task) {
  const [{ size, cells, answer: path }] = useState(() => board(word.word));
  const [trail, setTrail] = useState<number[]>([]),
    [hint, setHint] = useState(false);
  const key = letters(word.word),
    value = trail.map((i) => cells[i]).join('');
  function step(i: number) {
    if (hint && path[trail.length] !== i) return;
    if (
      trail.includes(i) ||
      (trail.length && !adjacent(trail[trail.length - 1], i, size))
    )
      return;
    setTrail([...trail, i]);
    if (value.length + 1 === key.length)
      answer(value + cells[i] === key, hint ? 6 : 15);
  }
  return (
    <>
      <p>
        חברו אותיות שכנות למעלה, למטה או לצדדים. כל משבצת פעם אחת, בלי רווחים.
      </p>
      <strong>{word.translation}</strong>
      <b className="arc-cue" dir="ltr">
        {value || '·'} / {key.length}
      </b>
      <div
        dir="ltr"
        className="arc-keys"
        style={{ gridTemplateColumns: 'repeat(' + size + ', minmax(0,1fr))' }}
      >
        {cells.map((c, i) => (
          <button
            key={i}
            aria-pressed={trail.includes(i)}
            className={hint && path[trail.length] === i ? 'hint' : ''}
            onClick={() => step(i)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="arc-options">
        <button onClick={() => setTrail(trail.slice(0, -1))}>ביטול צעד</button>
        <button
          onClick={() => {
            setHint(true);
            setTrail([]);
          }}
        >
          הראו את השביל
        </button>
      </div>
    </>
  );
}
function Vault({ word, answer }: Task) {
  const [digits, setDigits] = useState(''),
    [hint, setHint] = useState(false);
  const code = encode(word.word).slice(0, 4);
  return (
    <>
      <p>
        חשבו על המילה באנגלית. הקישו את הספרות של {code.length} האותיות הראשונות
        לפי המקשים.
      </p>
      <strong>{word.translation}</strong>
      {hint && <p dir="ltr">{word.word}</p>}
      <b className="arc-cue" dir="ltr">
        {digits.padEnd(code.length, '·')}
      </b>
      <div className="arc-keys pad" dir="ltr">
        {keypad.map((row, i) => (
          <button
            key={row}
            onClick={() => {
              const next = digits + (i + 2);
              setDigits(next);
              if (next.length === code.length)
                answer(next === code, hint ? 5 : 15);
            }}
          >
            {i + 2}
            <small>{row}</small>
          </button>
        ))}
        <button
          onClick={() => setDigits(digits.slice(0, -1))}
          aria-label="מחיקת ספרה"
        >
          ⌫
        </button>
      </div>
      <button className="arc-secondary" onClick={() => setHint(true)}>
        גילוי המילה
      </button>
    </>
  );
}
function Clues({ word, answer }: Task) {
  const [count, setCount] = useState(0),
    [guess, setGuess] = useState('');
  const mask = word.word.replace(/[a-z]/gi, '_');
  return (
    <>
      <p>מצאו את המילה באנגלית. כל רמז מוריד 3 נקודות מהפרס.</p>
      <strong>
        {word.translation} · {15 - count * 3} נק׳
      </strong>
      <b className="arc-cue" dir="ltr">
        {mask
          .split('')
          .map((c, i) => (i < count ? word.word[i] : c))
          .join(' ')}
      </b>
      {count >= 2 && (
        <p dir="ltr">
          {word.example
            .split(
              new RegExp(
                word.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                'ig',
              ),
            )
            .join('_____')}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (guess.trim())
            answer(normal(guess) === normal(word.word), 15 - count * 3);
        }}
      >
        <input
          dir="ltr"
          aria-label="הפתרון באנגלית"
          autoComplete="off"
          spellCheck={false}
          placeholder="Your answer"
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
        />
        <button
          className="arc-secondary"
          type="button"
          disabled={count >= 3}
          onClick={() => setCount(count + 1)}
        >
          <Eye /> עוד רמז
        </button>
        <button className="arc-primary" disabled={!guess.trim()}>
          בדיקת הפתרון
        </button>
      </form>
    </>
  );
}
function Ladder({ word, choices, answer }: Multi) {
  const [picked, setPicked] = useState<Word[]>([]);
  const remaining = choices.filter((w) => !picked.includes(w));
  function add(w: Word) {
    const next = [...picked, w];
    setPicked(next);
    if (next.length === choices.length)
      answer(
        next.every(
          (a, i) =>
            !i || letters(next[i - 1].word).length <= letters(a.word).length,
        ),
        15,
        choices
          .map((w) => w.word)
          .sort((a, b) => letters(a).length - letters(b).length)
          .join(' → '),
      );
  }
  return (
    <>
      <p>
        סדרו לפי מספר האותיות באנגלית, מהקצר לארוך. אורכים שווים מתקבלים בכל
        סדר.
      </p>
      <strong>
        אחת המילים היא <bdi>{word.word}</bdi>
      </strong>
      <div className="arc-tower">
        {picked.map((w) => (
          <button
            key={w.word}
            onClick={() => setPicked(picked.filter((x) => x !== w))}
          >
            {w.word} · {letters(w.word).length} ×
          </button>
        ))}
      </div>
      <div className="arc-options">
        {remaining.map((w) => (
          <button key={w.word} onClick={() => add(w)}>
            {w.translation}
          </button>
        ))}
      </div>
    </>
  );
}

function SentenceBuilder({ word, answer }: Task) {
  const [tokens] = useState(() => sentenceTokens(word.example));
  const [bank] = useState(() => {
    const order = shuffle(tokens.map((_, index) => index));
    // Never start with an already solved bank.
    return sentenceOrderMatches(tokens, order)
      ? [...order.slice(1), order[0]]
      : order;
  });
  const [preview, setPreview] = useState(true);
  const [placed, setPlaced] = useState<number[]>([]);
  const [hinted, setHinted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const remaining = bank.filter((id) => !placed.includes(id));
  const next = tokens[placed.length];

  function add(id: number) {
    setPlaced((current) => (current.includes(id) ? current : [...current, id]));
    setShowHint(false);
  }

  if (preview)
    return (
      <>
        <p>קִרְאוּ אֶת הַמִּשְׁפָּט וְאַחַר כָּךְ בְּנוּ אוֹתוֹ מֵחָדָשׁ.</p>
        <strong>{word.translation}</strong>
        <b className="arc-cue" lang="en" dir="ltr">
          {word.example}
        </b>
        <button className="arc-primary" onClick={() => setPreview(false)}>
          מוכנים לבנות
        </button>
      </>
    );
  return (
    <>
      <p>לַחֲצוּ עַל הַמִּלִּים לְפִי הַסֵּדֶר. לְתִקּוּן, לַחֲצוּ עַל מִלָּה שֶׁכְּבָר הוּנְחָה.</p>
      <div className="arc-sentence" dir="ltr" lang="en" aria-label="המשפט שלכם">
        {placed.length ? (
          placed.map((id) => (
            <button
              key={id}
              onClick={() => {
                setPlaced((current) => current.filter((x) => x !== id));
                setShowHint(false);
              }}
            >
              {tokens[id]} <span aria-hidden="true">×</span>
            </button>
          ))
        ) : (
          <span dir="rtl" lang="he">
            המשפט יופיע כאן
          </span>
        )}
      </div>
      <div
        className="arc-sentence arc-bank"
        dir="ltr"
        lang="en"
        aria-label="מילים לבחירה"
      >
        {remaining.map((id) => (
          <button key={id} onClick={() => add(id)}>
            {tokens[id]}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm">
        {showHint ? (
          placed.every((id, i) => tokens[id] === tokens[i]) ? (
            next ? (
              <>
                המילה הבאה: <bdi lang="en">{next}</bdi>
              </>
            ) : (
              'כל המילים בסדר הנכון'
            )
          ) : (
            'בדקו שוב את סדר המילים שכבר בחרתם.'
          )
        ) : (
          placed.length + ' מתוך ' + tokens.length + ' מילים'
        )}
      </p>
      <div className="arc-options">
        <button
          type="button"
          onClick={() => {
            setHinted(true);
            setShowHint(true);
          }}
        >
          רמז
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaced([]);
            setShowHint(false);
          }}
          disabled={!placed.length}
        >
          התחלה מחדש
        </button>
      </div>
      <button
        className="arc-primary"
        disabled={placed.length !== tokens.length}
        onClick={() =>
          answer(sentenceOrderMatches(tokens, placed), hinted ? 6 : 10)
        }
      >
        בִּדְקוּ אֶת הַמִּשְׁפָּט
      </button>
    </>
  );
}

function FillBlank({ word, answer }: Task) {
  const [guess, setGuess] = useState('');
  const [hint, setHint] = useState(false);
  return (
    <>
      <p>מִצְאוּ אֶת הַמִּלָּה הַחֲסֵרָה בַּמִּשְׁפָּט.</p>
      <strong>רמז בעברית: {word.translation}</strong>
      <b className="arc-cue" dir="ltr" lang="en">
        {sentenceGap(word)}
      </b>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (guess.trim())
            answer(normal(guess) === normal(word.word), hint ? 6 : 10);
        }}
      >
        <input
          dir="ltr"
          lang="en"
          aria-label="המילה החסרה באנגלית"
          autoComplete="off"
          spellCheck={false}
          value={guess}
          onChange={(event) => setGuess(event.target.value)}
          placeholder="Your answer"
        />
        {hint && (
          <p role="status">
            האות הראשונה: <bdi lang="en">{word.word.trim()[0]}</bdi>
          </p>
        )}
        <button
          type="button"
          className="arc-secondary"
          disabled={hint}
          onClick={() => setHint(true)}
        >
          רמז
        </button>
        <button className="arc-primary" disabled={!guess.trim()}>
          בִּדְקוּ תְּשׁוּבָה
        </button>
      </form>
    </>
  );
}
