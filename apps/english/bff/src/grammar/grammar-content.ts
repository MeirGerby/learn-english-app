import {
  people,
  parseForm,
  buildSentence,
  sentencePrompt,
} from '@learn-english/english-contract';
import {
  verbs,
  parts,
  tails,
  tenses,
  type GrammarQuestion,
} from '@learn-english/english-contract';
const lessons = [
  [
    'הרגלים ועובדות',
    'הווה פשוט מתאר שגרה או עובדה כללית. חפשו רמזים כמו every day או usually. לפעולה שמתרחשת ממש עכשיו מתאים בדרך כלל הווה ממושך.',
    'I walk to school every day.',
    'אני הולך לבית הספר בכל יום.',
    'איזה משפט מתאר הרגל?|I swim every Friday.|I am swimming now.|I swam yesterday.',
    'Water ___ at 100°C at sea level.|boils|is boiling|boil',
    'איזה ביטוי מציין הרגל?|every morning|yesterday|right now',
  ],
  [
    'משפט חיובי',
    'עם I, you, we, they משתמשים בצורת הבסיס של הפועל (V1). קודם כותבים מי עושה את הפעולה, אחר כך מה הוא עושה.',
    'They play football on Sundays.',
    'הם משחקים כדורגל בימי ראשון.',
    'We ___ in Haifa.|live|lives|living',
    'I ___ tea every morning.|drink|drinks|drinking',
    '@They read books every day.',
  ],
  [
    'גוף שלישי יחיד',
    'במשפט חיובי עם he, she, it או שם של אדם אחד, מוסיפים לרוב s לפועל. גם Maya היא כמו she.',
    'Maya reads before bed.',
    'מאיה קוראת לפני השינה.',
    'She ___ the piano.|plays|play|playing',
    'My brother ___ early.|runs|run|running',
    'The dog ___ here.|sleeps|sleep|sleeping',
  ],
  [
    'סיומות s, es ו־ies',
    'אחרי צלילים כמו sh או ch מוסיפים es. אחרי עיצור ו־y מחליפים את ה־y ב־ies. אחרי תנועה ו־y מוסיפים רק s. שימו לב גם ל־goes ול־has.',
    'She studies English.',
    'היא לומדת אנגלית.',
    'He ___ TV every night.|watches|watchs|watch',
    'Maya ___ math.|studies|studys|study',
    'Tom ___ tennis.|plays|plaies|play',
  ],
  [
    'משפטי שלילה',
    "עם he, she, it משתמשים ב־doesn't. עם שאר כינויי הגוף משתמשים ב־don't. אחריהם הפועל חוזר לצורת הבסיס.",
    "She doesn't drink coffee.",
    'היא לא שותה קפה.',
    "He ___ eat meat.|doesn't|don't|isn't",
    "They don't ___ here.|work|works|working",
    '!הפכו לשלילה · He plays tennis.|He does not play tennis.',
  ],
  [
    'שאלות כן ולא',
    'מתחילים ב־Does עבור he, she, it וב־Do עבור האחרים. אחר כך מוסיפים נושא ופועל בצורת הבסיס. אפשר לענות בקצרה Yes, she does.',
    'Does she play tennis?',
    'האם היא משחקת טניס?',
    '___ he live here?|Does|Do|Is',
    'Does Ron ___ coffee?|like|likes|liking',
    '@Do they play football?',
  ],
  [
    'שאלות מידע',
    'כשמבקשים מידע, מציבים מילת שאלה כמו Where, When או Why לפני Do או Does. כאשר Who הוא הנושא, אפשר לשאול ישירות Who lives here?',
    'Where does Maya work?',
    'איפה מאיה עובדת?',
    'Where ___ Ben study?|does|do|is',
    '___ do you live? · איפה|Where|When|Why',
    '@When does he wake up?',
  ],
  [
    'הפועל To Be',
    'עם I משתמשים ב־am, עם he, she, it ב־is ועם you, we, they ב־are. בשלילה מוסיפים not. בשאלה מעבירים את הפועל להתחלה בלי Do.',
    'Is she happy?',
    'האם היא שמחה?',
    'I ___ ready.|am|is|are',
    'They ___ at home.|are|is|am',
    '!הפכו לשאלה · She is happy.|Is she happy?',
  ],
  [
    'תדירות ומיקום במשפט',
    'מילים כמו usually, always ו־often באות בדרך כלל לפני פועל רגיל ואחרי am, is, are. ביטוי כמו every day יכול לבוא בסוף המשפט.',
    'He is often busy.',
    'הוא עסוק לעיתים קרובות.',
    'She ___ walks to school. · בדרך כלל|usually|never|rarely',
    '@He is always happy.',
    '@We often drink tea.',
  ],
  [
    'תיקון טעויות',
    'בדקו מי הנושא, האם יש פועל עזר ואיזו צורת פועל מתאימה. אם כבר יש does או doesn’t, אל תוסיפו עוד s לפועל הראשי.',
    "He doesn't play tennis.",
    'הוא לא משחק טניס.',
    'מה נכון?|Does he play?|Does he plays?|Do he play?',
    '!תקנו את הטעות · She go home.|She goes home.',
    "!תקנו את הטעות · He don't read.|He does not read.",
  ],
  [
    'תרגול משולב',
    'עכשיו נשלב בין הרגלים, שאלות ושלילה. קראו את כל המשפט לפני שבוחרים את הצורה המתאימה.',
    'When does Tom study?',
    'מתי טום לומד?',
    'My friends ___ English.|study|studies|studys',
    "She doesn't ___ to school.|walk|walks|walking",
    '@Where do they work?',
    '!הפכו לשאלה · He likes tea.|Does he like tea?',
  ],
  [
    'מבחן מסכם',
    'עשר שאלות ללא רמזים. בסיום יופיעו התוצאות והמלצות לחזרה. אפשר לחזור על המבחן בכל עת.',
    '',
    '',
    'My sister ___ in a bank.|works|work|working',
    'They ___ tired.|are|is|am',
    'Tom ___ his hands before lunch.|washes|wash|washs',
    "We ___ eat fish.|don't|doesn't|aren't",
    '___ your mother work here?|Does|Do|Is',
    '@Where does he live?',
    'The baby ___ a lot.|cries|crys|cry',
    '!הפכו לשלילה · She reads books.|She does not read books.',
    '@They are usually early.',
    '!תקנו את הטעות · Does he runs?|Does he run?',
  ],
];
const topics = [
  'הרגלים',
  'צורת הבסיס',
  'גוף שלישי',
  'כללי כתיב',
  'שלילה',
  'שאלות',
  'מילות שאלה',
  'הפועל To Be',
  'תדירות',
  'תיקון שגיאות',
  'תרגול משולב',
  'מבחן מסכם',
];
const extra: [string, string, string[], string][] = [
  [
    'She ___ now.',
    'is reading',
    ['reads', 'read'],
    'עכשיו היא באמצע הקריאה. משתמשים ב־is ובפועל עם ing.',
  ],
  [
    'They ___ football yesterday.',
    'played',
    ['play', 'playing'],
    'אתמול מציין עבר. משתמשים ב־V2.',
  ],
  [
    'We ___ tomorrow.',
    'will travel',
    ['traveled', 'travels'],
    'בעתיד עם will הפועל נשאר בצורת הבסיס.',
  ],
  [
    'He has ___ his keys.',
    'lost',
    ['lose', 'losing'],
    'אחרי has בהווה מושלם באה צורת V3.',
  ],
];

export type Keyed = GrammarQuestion & { accepted: string[]; why: string };
export const questions = new Map<string, Keyed>();
export const course = lessons.map(
  ([title, body, example, translation, ...items], i) => ({
    title,
    body,
    example,
    translation,
    ids: items.map((entry, j) => {
      const id = 'v1:' + i + ':' + j;
      const skill =
        i === 11
          ? [2, 7, 3, 4, 5, 6, 3, 4, 8, 5][j]
          : i === 10
            ? [1, 4, 6, 5][j]
            : i;
      const [prompt, answer, ...other] = entry.split('|');
      const order = prompt.startsWith('@'),
        input = prompt.startsWith('!');
      const solution = order ? prompt.slice(1) : answer;
      const accepted = [solution];
      if (solution === 'They read books every day.')
        accepted.push('Every day they read books.');
      if (solution === 'We often drink tea.')
        accepted.push('Often we drink tea.', 'We drink tea often.');
      questions.set(id, {
        id,
        skill: topics[skill],
        text: order ? 'סדרו את המילים למשפט' : prompt.replace(/^!/, ''),
        type: order ? 'order' : input ? 'input' : 'choice',
        options: order ? solution.split(' ') : input ? [] : [answer, ...other],
        accepted,
        why: lessons[skill][1],
      });
      return id;
    }),
  }),
);
parts.forEach(([skill, , why, text, word], i) => {
  const id = 'part:' + i;
  questions.set(id, {
    id,
    skill,
    text,
    type: 'choice',
    accepted: [word],
    why,
    options: text.replace('.', '').split(' '),
    hint: 'בחרו את המילה המתאימה לתפקיד המבוקש',
  });
});
extra.forEach(([text, answer, other, why], i) => {
  const id = 'time:' + i;
  questions.set(id, {
    id,
    skill: tenses[i + 1],
    text,
    type: 'choice',
    options: [answer, ...other],
    accepted: [answer],
    why,
  });
});
verbs.forEach((v, i) => {
  for (let j = 0; j <= 4; j++) {
    const id = 'verb:' + i + ':' + j;
    questions.set(id, {
      id,
      skill: 'צורות הפועל · ' + v[0],
      text:
        j === 0
          ? v[1] + ' → V1 (' + v[5] + ')'
          : v[0] + ' → ' + ['', 'V2', 'V3', 'he / she / it', 'ING'][j],
      accepted: v[j].split('/'),
      why: v[5] + ' · ' + v.slice(0, 5).join(' / '),
      verb: i,
      type: 'input',
      options: [],
    });
  }
  if (tails[i]) {
    const id = 'use:' + i;
    questions.set(id, {
      id,
      skill: 'גוף שלישי',
      text: 'She ___ ' + tails[i] + ' every day. (' + v[0] + ')',
      accepted: [v[3]],
      why: 'עם She בחיוב נשתמש ב־' + v[3],
      verb: i,
      type: 'choice',
      options: [v[0], v[3], v[4]],
    });
  }
});
export function studentQuestion(q: Keyed): GrammarQuestion {
  const options = [...q.options];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    id: q.id,
    skill: q.skill,
    type: q.type,
    text: q.text,
    verb: q.verb,
    options,
    hint: q.hint,
  };
}

export function sentenceKey(id: string): Keyed | undefined {
  const p = parseForm(id),
    prompt = sentencePrompt(id);
  if (!p || !prompt) return;
  const { s, t, v, f } = p,
    x = buildSentence(s, t, v, f);
  const accepted = [
    ...new Set(
      [x, buildSentence(s, t, v, f, 1)].map((y) =>
        p.gap ? y.parts.slice(2, 5).filter(Boolean).join(' ') : y.text,
      ),
    ),
  ];
  return { ...prompt, accepted, why: x.template + ' · ' + x.note };
}
const examples = [
  [
    'My name is Dan. Please help ___.',
    '___ book is here. (I)',
    'This book is ___. (I)',
    'I did it ___.',
  ],
  [
    'I can see ___. (you)',
    'Is this ___ bag? (you)',
    'This seat is ___. (you)',
    'You did it ___. (one person)',
  ],
  [
    'We saw ___. (she)',
    '___ dog is friendly. (she)',
    'The bike is ___. (she)',
    'She made it ___.',
  ],
  [
    'I called ___. (he)',
    '___ sister is here. (he)',
    'This pen is ___. (he)',
    'He cut ___ while cooking.',
  ],
  [
    'The box is heavy. Lift ___.',
    'The dog wagged ___ tail.',
    '',
    'The door closed by ___.',
  ],
  [
    'Please join ___. (we)',
    '___ teacher is kind. (we)',
    'The house is ___. (we)',
    'We made it ___.',
  ],
  [
    'Look at ___. (they)',
    '___ car is new. (they)',
    'These keys are ___. (they)',
    'They introduced ___.',
  ],
];
examples.forEach((row, s) =>
  row.forEach((text, k) => {
    if (!text) return;
    const id = 'person:' + s + ':' + k;
    const accepted = [people[s][k + 2].split(' / ')[0]];
    const options = [
      ...new Set([
        accepted[0],
        ...people[s].slice(0, 5),
        people[(s + 2) % 7][k + 2],
      ]),
    ]
      .filter((x) => x !== '—' && !x.includes('/') && x !== people[s][1])
      .slice(0, 4);
    questions.set(id, {
      id,
      skill: [
        'כינויי מושא',
        'שייכות לפני שם עצם',
        'שייכות עצמאית',
        'כינוי חוזר',
      ][k],
      text,
      type: 'choice',
      options,
      accepted,
      why: [
        'המילה מקבלת את הפעולה או באה אחרי מילת יחס.',
        'לפני שם עצם צריך צורת שייכות שמתאימה לבעלים.',
        'צורת השייכות מחליפה את שם העצם, ולכן היא עומדת לבדה.',
        'הכינוי מתייחס בחזרה לנושא או מדגיש מי ביצע את הפעולה.',
      ][k],
    });
  }),
);
