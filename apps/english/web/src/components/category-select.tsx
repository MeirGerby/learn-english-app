import type { GameCategory } from '../lib/words';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learn-english/ui/components/ui/select';
import { WordListDialog } from './word-list-dialog';
import {
  getBandLabel,
  getCategoryBand,
  getCategoryLabel,
} from '@learn-english/english-contract';
import type { CategoryKey } from '@learn-english/english-contract';

interface CategorySelectProps {
  categories: readonly CategoryKey[];
  value: GameCategory;
  onChange: (value: GameCategory) => void;
  // If provided, categories not in this list render disabled/locked
  // instead of being selectable (band-gating).
  unlockedCategories?: CategoryKey[];
  onWordListChange?: (open: boolean) => void;
}

export function CategorySelect({
  categories,
  value,
  onChange,
  unlockedCategories,
  onWordListChange,
}: CategorySelectProps) {
  return (
    <div className="flex items-center gap-2 mb-5 text-sm text-muted-foreground">
      <label htmlFor="category">קטגוריה:</label>
      <Select
        value={value}
        onValueChange={(v: string) => onChange(v as GameCategory)}
      >
        <SelectTrigger
          id="category"
          className="flex-1 data-[size=default]:h-11"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="mixed">כל הקטגוריות</SelectItem>
          {categories.map((key) => {
            const locked =
              !!unlockedCategories && !unlockedCategories.includes(key);
            return (
              <SelectItem key={key} value={key} disabled={locked}>
                {locked
                  ? `🔒 ${getCategoryLabel(key)} (${getBandLabel(getCategoryBand(key))})`
                  : getCategoryLabel(key)}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      <WordListDialog category={value} onOpenChange={onWordListChange} />
    </div>
  );
}
