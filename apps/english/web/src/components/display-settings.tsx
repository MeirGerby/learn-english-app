import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@learn-english/ui/components/ui/dialog';
import { Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '../context/theme-context';

const palettes = [
  { id: 'forest', label: 'HighTalk' },
  { id: 'sunset', label: 'שקיעה' },
  { id: 'ocean', label: 'ים' },
];

function useDisplayChoice(key: string, fallback: string) {
  const root = document.documentElement;
  const [value, setValue] = useState(root.dataset[key] || fallback);
  function select(choice: string) {
    setValue(choice);
    root.dataset[key] = choice;
    try {
      localStorage.setItem('hightalk-' + key, choice);
    } catch {
      // במצב גלישה מוגבל הבחירה נשמרת עד לרענון.
    }
  }
  return [value, select] as const;
}

export function DisplaySettings() {
  const { theme, toggleTheme } = useTheme();
  const [palette, changePalette] = useDisplayChoice('palette', 'forest');
  const [size, changeSize] = useDisplayChoice('size', 'normal');
  return (
    <Dialog>
      <DialogTrigger aria-label="התאמת תצוגה" title="התאמת תצוגה">
        <SlidersHorizontal />
      </DialogTrigger>
      <DialogContent className="display-options" aria-describedby={undefined}>
        <DialogTitle>התאמת תצוגה</DialogTitle>
        <fieldset>
          <legend>צבעי האתר</legend>
          <div>
            {palettes.map(({ id, label }) => (
              <button
                key={id}
                aria-pressed={palette === id}
                onClick={() => changePalette(id)}
              >
                <span className={'swatch ' + id} />
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>גודל הטקסט</legend>
          <div>
            <button
              aria-pressed={size === 'normal'}
              onClick={() => changeSize('normal')}
            >
              רגיל
            </button>
            <button
              aria-pressed={size === 'large'}
              onClick={() => changeSize('large')}
            >
              גדול
            </button>
          </div>
        </fieldset>
        <button className="night-switch" onClick={toggleTheme}>
          {theme === 'dark' ? (
            <>
              <Sun />
              מעבר למצב בהיר
            </>
          ) : (
            <>
              <Moon />
              מעבר למצב כהה
            </>
          )}
        </button>
      </DialogContent>
    </Dialog>
  );
}
