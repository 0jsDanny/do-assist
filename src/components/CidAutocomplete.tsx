import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Search, X } from 'lucide-react';
import type { CausalLine, CidEntry, Sexo } from '../types/sim';
import type { IndexedCidEntry } from '../lib/cidSearch';
import { searchCid10 } from '../lib/cidSearch';
import { findGarbageCode } from '../lib/simRules';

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
  placeholder = 'Ex.: IAM, AVC, DPOC, sepse, pneumonia ou I21.9...',
  value,
  onChange,
  index,
  sexo,
  isUnderlying = false,
  onRemove,
}: CidAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const blurTimer = useRef<number | null>(null);

  const results = useMemo(() => {
    const term = open ? query || value.cid || value.descricao : '';
    if (!term.trim()) return [];
    return searchCid10(index, term, { limit: 10, sexo });
  }, [index, open, query, value.cid, value.descricao, sexo]);

  const garbage = isUnderlying && value.cid ? findGarbageCode(value.cid) : null;

  const handleSelect = (entry: CidEntry) => {
    onChange({
      ...value,
      cid: entry.c,
      descricao: entry.d,
    });
    setQuery('');
    setOpen(false);
  };

  const handleClear = () => {
    onChange({ cid: '', descricao: '', tempo: '' });
    setQuery('');
  };

  const displayText = open ? query : value.cid ? `${value.cid} — ${value.descricao}` : value.descricao;

  return (
    <div
      className={`rounded-xl border p-3.5 transition-colors ${
        isUnderlying
          ? 'border-teal-500 bg-teal-50/40 ring-1 ring-teal-500/30'
          : 'border-slate-200 bg-white'
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor={id} className="text-sm font-semibold text-slate-800">
            {label}
          </label>
          {sublabel && <span className="text-xs text-slate-500">{sublabel}</span>}
          {isUnderlying && (
            <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[11px] font-medium text-white">
              Causa básica provável
            </span>
          )}
          {garbage && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
              <AlertTriangle className="h-3 w-3" />
              Revisar
            </span>
          )}
        </div>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs text-slate-400 hover:text-rose-600"
            aria-label={`Remover ${label}`}
          >
            Remover
          </button>
        )}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[1fr_140px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            id={id}
            type="text"
            autoComplete="off"
            value={displayText}
            placeholder={placeholder}
            onFocus={() => {
              if (blurTimer.current) window.clearTimeout(blurTimer.current);
              setQuery(value.cid ? value.cid : value.descricao);
              setOpen(true);
            }}
            onBlur={() => {
              blurTimer.current = window.setTimeout(() => {
                setOpen(false);
                if (query.trim() && !value.cid) {
                  onChange({ ...value, descricao: query.trim() });
                }
              }, 160);
            }}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              setOpen(true);
              if (!next.trim()) {
                onChange({ ...value, cid: '', descricao: '' });
              } else if (value.cid && next !== value.cid) {
                onChange({ ...value, cid: '', descricao: next });
              }
            }}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
          />
          {(value.cid || value.descricao || query) && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-700"
              aria-label="Limpar linha"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {open && results.length > 0 && (
            <ul
              role="listbox"
              className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg"
            >
              {results.map((entry) => {
                const sexConflict = (sexo === 'M' || sexo === 'F') && entry.s && entry.s !== sexo;
                const entryGarbage = findGarbageCode(entry.c);
                return (
                  <li key={entry.c}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(entry);
                      }}
                      className="flex w-full items-start justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-teal-50"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-teal-700">{entry.c}</span>
                        <span className="ml-2 text-slate-700">{entry.d}</span>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {entry.dep && (
                          <span
                            title={`Substituído na CID-10 2019 por ${entry.dep}`}
                            className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                          >
                            Subst. → {entry.dep}
                          </span>
                        )}
                        {sexConflict && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-medium text-rose-700">
                            Restr. {entry.s}
                          </span>
                        )}
                        {entry.o === 'N' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                            Não básica
                          </span>
                        )}
                        {entryGarbage && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-200">
                            Garbage
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <input
          type="text"
          value={value.tempo}
          onChange={(e) => onChange({ ...value, tempo: e.target.value })}
          placeholder="Tempo (ex: 2 dias)"
          aria-label={`Tempo aproximado para ${label}`}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
        />
      </div>

      {garbage && (
        <p className="mt-2 text-xs text-amber-800">
          <strong>{garbage.label}:</strong> {garbage.suggestion}
        </p>
      )}
    </div>
  );
}
