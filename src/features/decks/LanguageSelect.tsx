import { useTranslation } from 'react-i18next';
import { COMMON_LANGUAGES, languageName } from '@/domain/languages';
import { Select } from '@/shared/ui/Field';

export function LanguageSelect({
  id,
  value,
  onChange,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (lang: string) => void;
  describedBy?: string | undefined;
}) {
  const { i18n } = useTranslation();
  const options = COMMON_LANGUAGES.includes(value)
    ? COMMON_LANGUAGES
    : [value, ...COMMON_LANGUAGES];
  return (
    <Select
      id={id}
      value={value}
      aria-describedby={describedBy}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((code) => (
        <option key={code} value={code}>
          {languageName(code, i18n.language)}
        </option>
      ))}
    </Select>
  );
}
