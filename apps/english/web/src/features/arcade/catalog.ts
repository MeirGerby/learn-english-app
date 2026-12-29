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
} as const;
