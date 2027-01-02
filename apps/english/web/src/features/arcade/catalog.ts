import {
  Layers,
  Stamp,
  Rocket,
  ScanSearch,
  Radar,
  Gavel,
  Radio,
  LockKeyhole,
  Fingerprint,
  ChartNoAxesColumnIncreasing,
  Puzzle,
  TextCursorInput,
} from 'lucide-react';
export const catalog = {
  memory: { icon: Layers, description: 'חשפו זוגות באנגלית ובעברית' },
  customs: { icon: Stamp, description: 'אשרו תרגומים נכונים ועצרו זיופים' },
  rescue: { icon: Rocket, description: 'גלו את האותיות לפני שהדלק נגמר' },
  hunt: { icon: ScanSearch, description: 'מצאו מילה שמסתתרת בלוח' },
  radar: { icon: Radar, description: 'זכרו איפה נחתה כל מילה' },
  auction: { icon: Gavel, description: 'בחרו תרגום והחליטו כמה להשקיע' },
  echo: { icon: Radio, description: 'כוונו לתדר שמשמיע את המילה' },
  vault: { icon: LockKeyhole, description: 'פענחו קוד מספרי לפי האותיות' },
  clues: { icon: Fingerprint, description: 'חשפו רמזים ופתרו את התעלומה' },
  ladder: {
    icon: ChartNoAxesColumnIncreasing,
    description: 'בנו מגדל מהקצר לארוך',
  },
  sentenceBuilder: {
    icon: Puzzle,
    description: 'סדרו את המילים כדי לבנות משפט שלם',
  },
  fillBlank: {
    icon: TextCursorInput,
    description: 'גלו איזו מילה חסרה במשפט',
  },
} as const;

export const skillGroups = [
  {
    title: 'משפטים וקריאה',
    description: 'השתמשו במילים בתוך משפטים אמיתיים.',
    games: ['sentenceBuilder', 'fillBlank'],
  },
  {
    title: 'אוצר מילים וזיכרון',
    description: 'הכירו מילים, זכרו אותן וחברו אותן למשמעות.',
    games: ['memory', 'customs', 'radar', 'auction'],
  },
  {
    title: 'אותיות ואיות',
    description: 'תרגלו את האותיות ואת המבנה של המילים.',
    games: ['rescue', 'hunt', 'vault', 'clues', 'ladder'],
  },
  {
    title: 'הקשבה',
    description: 'זהו מילים בעזרת הצליל שלהן.',
    games: ['echo'],
  },
] as const satisfies readonly {
  title: string;
  description: string;
  games: readonly (keyof typeof catalog)[];
}[];
