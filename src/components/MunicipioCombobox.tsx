import { useMemo, useState } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import type { IbgeMunicipio } from '@/lib/ibge';
import { normalizeText } from '@/lib/cidSearch';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface MunicipioComboboxProps {
  id: string;
  value: string;
  municipios: IbgeMunicipio[];
  placeholder?: string;
  onSelect: (nome: string, id: string) => void;
}

export function MunicipioCombobox({
  id,
  value,
  municipios,
  placeholder = 'Selecionar município...',
  onSelect,
}: MunicipioComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = normalizeText(search);
    if (!q) return municipios.slice(0, 40);
    return municipios.filter((m) => normalizeText(m.nome).includes(q)).slice(0, 40);
  }, [municipios, search]);

  if (municipios.length === 0) {
    return (
      <Input
        id={id}
        value={value}
        onChange={(e) => onSelect(e.target.value, '')}
        placeholder={placeholder}
        className="h-9 min-w-0 flex-1"
      />
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="h-9 min-w-0 flex-1 justify-between font-normal"
          />
        }
      >
        <span className={`truncate ${!value ? 'text-muted-foreground' : ''}`}>
          {value || placeholder}
        </span>
        <ChevronsUpDown className="ml-2 size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(360px,calc(100vw-2rem))] p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={search}
            onValueChange={setSearch}
            placeholder="Buscar município..."
          />
          <CommandList>
            <CommandEmpty>Nenhum município encontrado.</CommandEmpty>
            <CommandGroup>
              {filtered.map((m) => (
                <CommandItem
                  key={m.id}
                  value={m.id}
                  data-checked={value.toLowerCase() === m.nome.toLowerCase() || undefined}
                  onSelect={() => {
                    onSelect(m.nome, m.id);
                    setSearch('');
                    setOpen(false);
                  }}
                >
                  <span className="truncate">{m.nome}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
