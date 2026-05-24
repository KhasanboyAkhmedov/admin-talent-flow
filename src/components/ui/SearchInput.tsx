import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDebounce } from '../../utils/useDebounce';
import { Input } from './Input';

interface SearchInputProps {
  value?: string;
  onDebouncedChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
}

export function SearchInput({
  value,
  onDebouncedChange,
  placeholder = 'Search…',
  debounceMs = 300,
}: SearchInputProps) {
  const [local, setLocal] = useState(value ?? '');
  const debounced = useDebounce(local, debounceMs);

  useEffect(() => {
    onDebouncedChange(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    if (value !== undefined && value !== local) setLocal(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <Input
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      placeholder={placeholder}
      leftIcon={<Search className="h-4 w-4" />}
      rightIcon={
        local ? (
          <button
            type="button"
            className="text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)]"
            onClick={() => setLocal('')}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null
      }
    />
  );
}
