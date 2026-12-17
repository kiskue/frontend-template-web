import { SearchIcon, XIcon } from 'lucide-react';
import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebouncedDraft } from '@/hooks/useDebouncedDraft';
import { cn } from '@/lib/utils/cn';

interface SearchInputProps {
  /** Read by screen readers. The placeholder alone is not a label. */
  label: string;
  value: string;
  /** Called when someone stops typing, not for every key. */
  onSearch: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({ label, value, onSearch, placeholder, className }: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useDebouncedDraft({ value, onCommit: onSearch });

  function clear() {
    setDraft('');
    // The button is about to disappear, and the focus with it.
    inputRef.current?.focus();
  }

  return (
    <div role="search" className={cn('relative', className)}>
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={inputRef}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="px-8.5 [&::-webkit-search-cancel-button]:hidden"
      />
      {draft !== '' && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Clear search"
          className="absolute top-1/2 right-0.5 -translate-y-1/2 text-muted-foreground active:not-aria-[haspopup]:-translate-y-1/2"
          onClick={clear}
        >
          <XIcon />
        </Button>
      )}
    </div>
  );
}
