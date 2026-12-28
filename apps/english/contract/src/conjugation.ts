import { tenses, verbs } from './grammar-library.js';
import type { GrammarQuestion } from './grammar.js';
// הסדר נשמר כדי שבחירות מהגרסה הקודמת ימשיכו להצביע לאותו גוף וזמן.
export const people = [
  ['I', 'אני', 'me', 'my', 'mine', 'myself'],
  [
    'You',
    'אתה / את / אתם / אתן',
    'you',
    'your',
    'yours',
    'yourself / yourselves',
  ],
  ['She', 'היא', 'her', 'her', 'hers', 'herself'],
  ['He', 'הוא', 'him', 'his', 'his', 'himself'],
  ['It', 'דבר או בעל חיים', 'it', 'its', '—', 'itself'],
  ['We', 'אנחנו', 'us', 'our', 'ours', 'ourselves'],
  ['They', 'הם / הן', 'them', 'their', 'theirs', 'themselves'],
];
export const modes = ['חיוב', 'שלילה', 'שאלה'];
export const tenseGroups = [
  [0, 1, 4, 8],
  [2, 5, 6, 9],
  [3, 7, 10, 11],
];
export const periods = ['הווה', 'עבר', 'עתיד'];
export const tenseInfo = [
  [
    'הווה פשוט',
    'הרגלים ועובדות. בגוף שלישי יחיד מוסיפים בדרך כלל s לפועל בחיוב.',
    'every day',
  ],
  ['הווה ממושך', 'פעולה שמתרחשת עכשיו או בתקופה הנוכחית.', 'right now'],
  [
    'עבר פשוט',
    'פעולה שהסתיימה בזמן מוגדר בעבר. אחרי did הפועל חוזר לצורת הבסיס.',
    'yesterday',
  ],
  [
    'עתיד פשוט',
    'תחזית, הבטחה או החלטה לגבי העתיד. אחרי will משתמשים בצורת הבסיס.',
    'tomorrow',
  ],
  ['הווה מושלם', 'ניסיון עד היום או פעולה בעבר שיש לה תוצאה בהווה.', 'before'],
  [
    'עבר ממושך',
    'פעולה שהייתה בעיצומה בנקודה מסוימת בעבר.',
    'at five yesterday',
  ],
  [
    'עבר מושלם',
    'פעולה שהסתיימה לפני אירוע אחר בעבר.',
    'before the meeting started',
  ],
  ['עתיד ממושך', 'פעולה שתהיה בעיצומה בנקודה בעתיד.', 'at five tomorrow'],
  [
    'הווה מושלם ממושך',
    'פעולה שהחלה בעבר ונמשכה עד עכשיו או עד ממש לאחרונה. הדגש על משך הפעולה.',
    'for two hours',
  ],
  [
    'עבר מושלם ממושך',
    'פעולה שנמשכה עד נקודת ייחוס בעבר.',
    'for an hour before the break',
  ],
  ['עתיד מושלם', 'פעולה שתושלם עד נקודה מסוימת בעתיד.', 'by Friday'],
  [
    'עתיד מושלם ממושך',
    'משך הפעולה שיצטבר עד נקודת ייחוס בעתיד.',
    'for two hours by noon',
  ],
];
const complements =
  `tennis|at home|English|to school|TV|fruit|books|stories|in the park|rice|tea
photos|lessons|bread|chores|lunch|ready|a doctor|here|Spanish
at home|ready|hello|English|about the plan|math|fish|food|on stage|in the pool
to Rome|to work|a bike|friends|the answer|new ideas|better|behind|the rope|music
the office|money|the bills|by the window|near the door|a coat|a new project|houses|records|colors
paper|pictures|names|tomatoes|a diary|books on the shelf|flowers|messages|photos|stories
a ball|the rules|races|to school|to friends|to music|the shop|the shop|over the rope|on stage
at the library|friends|the kitchen|dinner|dishes|work|the report|a break|help|the song
the music|boxes|in London|the museum|for the bus|questions|emails|the schedule|the music|new recipes
at home|bags|at the stars|at the station|at the camera|trips|walls|the name|a computer|the ball`.split(
    /\n|\|/,
  );
export const isContinuous = (t: number) => [1, 5, 7, 8, 9, 11].includes(t);
export const uncommon = (v: number, t: number) =>
  isContinuous(t) && [16, 34, 39, 61, 77, 78, 79, 80, 97].includes(v);
export const subjectForm = (s: number, t: number, v: number, f: number) =>
  `sentence:${s}:${t}:${v}:${f}`;
export function parseForm(id: string) {
  if (
    !/^(?:sentence|gap):[0-6]:(?:[0-9]|1[01]):(?:[0-9]|[1-9][0-9]):[0-2]$/.test(
      id,
    )
  )
    return;
  const [, s, t, v, f] = id.split(':').map(Number);
  const gap = id.startsWith('gap:');
  if (gap && f !== 0) return;
  return { s, t, v, f, gap };
}
export function buildSentence(
  s: number,
  t: number,
  v: number,
  f: number,
  variant = 0,
) {
  const w = verbs[v],
    subject = people[s][0],
    third = s >= 2 && s <= 4,
    be = v === 16;
  const now = s === 0 ? 'am' : third ? 'is' : 'are',
    past = s === 0 || third ? 'was' : 'were',
    have = third ? 'has' : 'have';
  const simple = t === 0 || t === 2;
  let aux = [
    '',
    now,
    '',
    'will',
    have,
    past,
    'had',
    'will',
    have,
    'had',
    'will',
    'will',
  ][t];
  const prefix = [
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'be',
    'been',
    'been',
    'have',
    'have been',
  ][t];
  let form = isContinuous(t)
    ? 4
    : [4, 6, 10].includes(t)
      ? 2
      : t === 2 && !f
        ? 1
        : t === 0 && third && !f
          ? 3
          : 0;
  if (simple && be) {
    aux = t === 0 ? now : past;
    form = -1;
  } else if (simple && f) aux = t === 2 ? 'did' : third ? 'does' : 'do';
  const choices = form < 0 ? [] : w[form].split('/');
  const verb = choices[variant] ?? choices[0] ?? '';
  const baseTemplate =
    [
      'V1',
      'V2',
      'V3',
      w[0] === 'have'
        ? 'has'
        : /[^aeiou]y$/.test(w[0])
          ? 'V1 (y → ies)'
          : 'V1 + s/es',
      'V-ing',
    ][form] ?? '';
  const head = f === 2 ? aux[0].toUpperCase() + aux.slice(1) : aux;
  const main = [prefix, verb].filter(Boolean).join(' ');
  const tail = be && isContinuous(t) ? 'careful' : complements[v];
  const time = tenseInfo[t][2];
  const parts = [
    f === 2 ? head : '',
    f === 2 && s !== 0 ? subject.toLowerCase() : subject,
    f === 2 ? '' : aux,
    f === 1 ? 'not' : '',
    main,
    tail,
    time,
  ];
  const end = f === 2 ? '?' : '.';
  const clause = parts.slice(0, 5).filter(Boolean).join(' ');
  const text = parts.filter(Boolean).join(' ') + end;
  const template =
    [
      f === 2 ? head : '',
      'Subject',
      f === 2 ? '' : aux,
      f === 1 ? 'not' : '',
      prefix,
      baseTemplate,
      '…',
    ]
      .filter(Boolean)
      .join(' + ') + end;
  const note = uncommon(v, t)
    ? be
      ? 'עם being מתארים התנהגות זמנית. בצורות מושלמות ממושכות השימוש הזה נדיר במיוחד.'
      : 'זהו בדרך כלל פועל מצב. הצורה הממושכת מוצגת להמחשה בלבד. בשימוש רגיל עדיף לרוב זמן שאינו ממושך.'
    : simple && be
      ? 'הפועל be משתנה לפי הגוף. בשלילה מוסיפים not ובשאלה מקדימים אותו לנושא. אין צורך ב־do.'
      : simple && f
        ? 'פועל העזר מסמן את הזמן והגוף. הפועל הראשי נשאר בצורת הבסיס.'
        : t === 0 && third
          ? /[^aeiou]y$/.test(w[0])
            ? 'אחרי עיצור מחליפים y ב־ies.'
            : w[0] === 'have'
              ? 'הצורה של have בגוף שלישי יחיד היא has.'
              : 'בגוף שלישי יחיד משתמשים בצורה ' + w[3] + '.'
          : tenseInfo[t][1];
  return { parts, tail, time, clause, template, text, note, end, verb, form };
}
const contexts =
  `chess|in a café|biology|home|the birds|bread|the news|poems|along the river|breakfast
water|notes|advice|coffee|the dishes|a snack|on time|a friend|to class|French
in a tent|a message|thank you|Italian|about the trip|music|the bus|flowers|in a choir|in the sea
to Paris|a taxi|a horse|the team|the way|a solution|tired|asleep|a meeting|a noise
the house|a game|rent|outside|by the gate|a hat|a lesson|a bridge|a rule|a book
the grass|maps|the password|flowers|a secret|the keys on the table|books|a letter|the photos|a joke
the dice|the question|a prize|in the woods|about music|the radio|the window|the door|on the bed|with friends
at home|the office|the room|soup|the car|a course|work|a new bike|a pen|chocolate
animals|the chairs|near the sea|family|for the train|for help|the phone|the plan|the show|a new sport
during the film|the box|at the sky|at the lights|for the camera|a holiday|pictures|the address|the new app|the test`.split(
    /\n|\|/,
  );
export function gapId(s: number, t: number, v: number) {
  return 'gap:' + s + ':' + t + ':' + v + ':0';
}
export function sentencePrompt(id: string): GrammarQuestion | undefined {
  const spec = parseForm(id);
  if (!spec) return;
  const { s, t, v, f } = spec,
    x = buildSentence(s, t, v, f);
  return {
    id,
    skill: tenses[t],
    verb: v,
    type: 'input',
    options: [],
    hint: spec.gap
      ? 'השלימו רק את צורת הפועל, כולל פועלי העזר הנדרשים.'
      : modes[f] + ' · כתבו משפט מלא לפי הסדר הנתון, כולל ביטוי הזמן.',
    text: spec.gap
      ? people[s][0] +
        ' ___ ' +
        (v === 16 && isContinuous(t) ? 'careful' : contexts[v]) +
        ' ' +
        x.time +
        ' (' +
        verbs[v][0] +
        ').'
      : [people[s][0], verbs[v][0], x.tail, x.time].join(' / '),
  };
}
