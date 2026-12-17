import { FormField } from '@/components/forms/FormField';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DATE_FORMATS, formatDate } from '@/lib/utils/formatDate';
import { PAGE_SIZES, TABLE_DENSITIES } from '@/stores/preferences.store';

import { usePreferences } from '../hooks/usePreferences';

import { SettingsSection } from './SettingsSection';

const DENSITY_LABELS = { comfortable: 'Comfortable', compact: 'Compact' } as const;

/** Day, month and year differ, so that the example shows their order. */
const EXAMPLE_DATE = '2026-03-28';

const DENSITY_OPTIONS = TABLE_DENSITIES.map((density) => ({
  value: density,
  text: DENSITY_LABELS[density],
}));
const PAGE_SIZE_OPTIONS = PAGE_SIZES.map((size) => ({ value: size, text: String(size) }));
const DATE_FORMAT_OPTIONS = DATE_FORMATS.map((format) => ({
  value: format,
  text: formatDate(EXAMPLE_DATE, format),
}));

export function PreferenceSettings() {
  const { dateFormat, pageSize, tableDensity, updatePreferences } = usePreferences();

  return (
    <>
      <SettingsSection title="Tables">
        <PreferenceSelect
          label="Row height"
          options={DENSITY_OPTIONS}
          value={tableDensity}
          onValueChange={(nextDensity) => updatePreferences({ tableDensity: nextDensity })}
        />
        <PreferenceSelect
          label="Rows per page"
          options={PAGE_SIZE_OPTIONS}
          value={pageSize}
          onValueChange={(nextPageSize) => updatePreferences({ pageSize: nextPageSize })}
        />
      </SettingsSection>

      <SettingsSection title="Dates">
        <PreferenceSelect
          label="Date format"
          options={DATE_FORMAT_OPTIONS}
          value={dateFormat}
          onValueChange={(nextFormat) => updatePreferences({ dateFormat: nextFormat })}
        />
      </SettingsSection>
    </>
  );
}

interface PreferenceSelectProps<TValue extends string | number> {
  label: string;
  options: readonly { value: TValue; text: string }[];
  value: TValue;
  onValueChange: (value: TValue) => void;
}

/** A select for a setting that applies at once. Forms that are submitted use SelectField. */
function PreferenceSelect<TValue extends string | number>({
  label,
  options,
  value,
  onValueChange,
}: PreferenceSelectProps<TValue>) {
  function handleValueChange(nextValue: string) {
    const option = options.find((candidate) => String(candidate.value) === nextValue);
    if (option) onValueChange(option.value);
  }

  return (
    <FormField label={label}>
      {(controlProps) => (
        <Select value={String(value)} onValueChange={handleValueChange}>
          <SelectTrigger className="w-full sm:w-64" {...controlProps}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={String(option.value)}>
                {option.text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
