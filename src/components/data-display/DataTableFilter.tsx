import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface FilterOption<TValue extends string> {
  value: TValue;
  label: string;
}

interface DataTableFilterProps<TValue extends string> {
  /** Read by screen readers, for example "Filter by role". */
  label: string;
  /** The choice that removes the filter, for example "All roles". */
  allLabel: string;
  options: readonly FilterOption<TValue>[];
  value: TValue | undefined;
  onValueChange: (value: TValue | undefined) => void;
}

/** Radix Select does not allow an empty value, so "no filter" needs a name of its own. */
const ALL = 'all';

export function DataTableFilter<TValue extends string>({
  label,
  allLabel,
  options,
  value,
  onValueChange,
}: DataTableFilterProps<TValue>) {
  function handleValueChange(nextValue: string) {
    onValueChange(options.find((option) => option.value === nextValue)?.value);
  }

  return (
    <Select value={value ?? ALL} onValueChange={handleValueChange}>
      <SelectTrigger aria-label={label} className="min-w-32 flex-1 sm:flex-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
