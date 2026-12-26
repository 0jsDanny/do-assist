import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronsUpDown, X } from 'lucide-react';
import type { CausalLine, CidEntry, Sexo } from '@/types/sim';
import type { IndexedCidEntry } from '@/lib/cidSearch';
import { searchCid10 } from '@/lib/cidSearch';
import { findGarbageCode } from '@/lib/simRules';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface CidAutocompleteProps {
  id: string;
  label: string;
  sublabel?: string;
  placeholder?: string;
  value: CausalLine;
  onChange: (next: CausalLine) => void;
  index: IndexedCidEntry[];
  sexo: Sexo;
  isUnderlying?: boolean;
  onRemove?: () => void;
}

export function CidAutocomplete({
  id,
  label,
  sublabel,
  placeholder = 'Buscar CID-10, termo ou sigla (IAM, AVC, DPOC)...',
  value,
  onChange,
  index,
  sexo,
  isUnderlying = false,
  onRemove,
}: CidAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const results = useMemo(() => {
    const term = search.trim() || value.cid || value.descricao;
    if (!term.trim()) return [];
    return searchCid10(index, term, { limit: 12, sexo });
  }, [index, search, value.cid, value.descricao, sexo]);

  const garbage = isUnderlying && value.cid ? findGarbageCode(value.cid) : null;

  const handleSelectEntry = (entry: CidEntry) => {
    onChange({
      ...value,
      cid: entry.c,
      descricao: entry.d,
    });
    setSearch('');
    setOpen(false);
  };

  const handleSelectFreeText = (text: string) => {
    onChange({
      ...value,
      cid: '',
      descricao: text.trim(),
    });
    setSearch('');
    setOpen(false);
  };

  const handleClear = () => {
    onChange({ cid: '', descricao: '', tempo: '' });
    setSearch('');
  };

  const triggerText = value.cid
    ? `${value.cid} — ${value.descricao}`
    : value.descricao || placeholder;

  return (
    <Card size="sm" className={isUnderlying ? 'ring-2 ring-primary/40' : undefined}>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor={id} className="font-semibold">
              {label}
            </Label>
            {sublabel && <span className="text-xs text-muted-foreground">{sublabel}</span>}
            {isUnderlying && <Badge variant="default">Causa básica provável</Badge>}
            {garbage && (
              <Badge variant="outline">
                <AlertTriangle className="size-3" />
                Revisar
              </Badge>
            )}
          </div>
          {onRemove && (
            <Button type="button" variant="ghost" size="xs" onClick={onRemove}>
              Remover
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_160px]">
          <div className="flex items-center gap-1.5">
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
                <span className={`truncate ${!value.cid && !value.descricao ? 'text-muted-foreground' : ''}`}>
                  {triggerText}
                </span>
                <ChevronsUpDown className="ml-2 size-4 shrink-0 text-muted-foreground" />
              </PopoverTrigger>
              <PopoverContent align="start" className="w-[min(560px,calc(100vw-2rem))] p-0">
                <Command shouldFilter={false}>
                  <CommandInput
                    value={search}
                    onValueChange={setSearch}
                    placeholder="Código (I21.9), doença ou sigla (IAM, AVCH, DHEG)..."
                  />
                  <CommandList>
                    <CommandEmpty>
                      {search.trim()
                        ? 'Nenhuma subcategoria CID-10 encontrada.'
                        : 'Digite um código, diagnóstico ou sigla clínica.'}
                    </CommandEmpty>

                    {search.trim() && (
                      <CommandGroup heading="Texto clínico livre">
                        <CommandItem
                          value={`__free__:${search.trim()}`}
                          onSelect={() => handleSelectFreeText(search)}
                        >
                          <span className="truncate">
                            Usar texto livre: <strong>{search.trim()}</strong>
                          </span>
                        </CommandItem>
                      </CommandGroup>
                    )}

                    {results.length > 0 && (
                      <CommandGroup heading="CID-10 oficial (DATASUS / MS 2019+)">
                        {results.map((entry) => {
                          const sexConflict = (sexo === 'M' || sexo === 'F') && entry.s && entry.s !== sexo;
                          const entryGarbage = findGarbageCode(entry.c);
                          return (
                            <CommandItem
                              key={entry.c}
                              value={entry.c}
                              onSelect={() => handleSelectEntry(entry)}
                              data-checked={value.cid === entry.c || undefined}
                            >
                              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <span className="font-mono font-semibold">{entry.c}</span>
                                  <span className="ml-2 text-muted-foreground">{entry.d}</span>
                                </div>
                                <div className="flex shrink-0 gap-1">
                                  {entry.dep !== undefined && (
                                    <Badge variant="secondary">{entry.dep ? `→ ${entry.dep}` : 'Excluído 2019'}</Badge>
                                  )}
                                  {sexConflict && (
                                    <Badge variant="destructive">Restr. {entry.s}</Badge>
                                  )}
                                  {entry.o === 'N' && (
                                    <Badge variant="outline">Não básica</Badge>
                                  )}
                                  {entryGarbage && (
                                    <Badge variant="outline">Garbage</Badge>
                                  )}
                                </div>
                              </div>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {(value.cid || value.descricao) && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleClear}
                aria-label="Limpar linha"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>

          <Input
            type="text"
            value={value.tempo}
            onChange={(e) => onChange({ ...value, tempo: e.target.value })}
            placeholder="Tempo (ex: 2 dias)"
            aria-label={`Tempo aproximado para ${label}`}
            className="h-9"
          />
        </div>

        {garbage && (
          <Alert>
            <AlertTriangle />
            <AlertTitle>{garbage.label}</AlertTitle>
            <AlertDescription>{garbage.suggestion}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
