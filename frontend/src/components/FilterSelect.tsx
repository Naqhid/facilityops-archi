import type { Option } from '../types/common';

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  /** Text of the "no filter" entry, for example "All buildings". */
  placeholder: string;
  disabled?: boolean;
}

/** Compact dropdown for the filter row above a table. An empty value means "no filter". */
export default function FilterSelect({ value, onChange, options, placeholder, disabled }: Props) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      aria-label={placeholder}
      className="input w-full sm:w-auto sm:min-w-[11rem]"
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
