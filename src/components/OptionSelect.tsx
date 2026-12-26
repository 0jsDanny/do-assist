import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from 'cn';

interface OptionSelectProps<T extends string> {
  id?: string;
  value: T;
  options: Record<string, string>;
  onChange: (value: T) => void;
  className?: string;
  'aria-label'?: string;
}

/** Select over a code → label map: the closed field shows the label, not the stored code. */
export function OptionSelect<T extends string>({
  id,
  value,
  options,
  onChange,
  className,
  'aria-label': ariaLabel,
}: OptionSelectProps<T>) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next as T);
      }}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          'h-9 w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:truncate',
          className,
        )}
      >
        <SelectValue placeholder="Selecione..." />
      </SelectTrigger>
      <SelectContent className="w-auto max-w-(--available-width) min-w-(--anchor-width)">
        {Object.entries(options).map(([code, label]) => (
          <SelectItem key={code} value={code} className="*:whitespace-normal">
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
