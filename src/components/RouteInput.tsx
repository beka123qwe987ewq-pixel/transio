import { useTranslation } from '@/locales';

interface RouteInputProps {
  labelKey: string;
  placeholderKey: string;
  value: string;
  onChange: (value: string) => void;
}

export function RouteInput({ labelKey, placeholderKey, value, onChange }: RouteInputProps) {
  const { t } = useTranslation();

  return (
    <div className="route-input">
      <label className="route-label">{t(labelKey)}</label>
      <input
        type="text"
        className="route-input-field"
        placeholder={t(placeholderKey)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
