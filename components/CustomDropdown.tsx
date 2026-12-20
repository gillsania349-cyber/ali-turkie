'use client';

import ThemedSelect from '@/components/ui/ThemedSelect';

interface DropdownOption {
  value: string;
  label: string;
}

interface CustomDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/** Kept for existing callers; renders the site-themed select. */
export default function CustomDropdown({ options, value, onChange, placeholder, className = '' }: CustomDropdownProps) {
  return (
    <ThemedSelect
      options={options}
      value={options.some((o) => o.value === value) ? value : options[0]?.value ?? ''}
      onChange={onChange}
      placeholder={placeholder}
      className={className}
    />
  );
}
