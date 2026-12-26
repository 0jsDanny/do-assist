import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { registerServiceWorker } from '@/lib/registerServiceWorker';

export function UpdateNotice() {
  const [update, setUpdate] = useState<{ apply: () => void } | null>(null);

  useEffect(() => {
    registerServiceWorker((apply) => setUpdate({ apply }));
  }, []);

  if (!update) return null;

  return (
    <div
      role="status"
      className="no-print flex flex-wrap items-center justify-center gap-3 border-b bg-muted px-4 py-2 text-sm"
    >
      <span>Há uma versão nova do DO-Assist. Atualizar descarta a ficha preenchida.</span>
      <Button type="button" size="sm" onClick={update.apply}>
        Atualizar
      </Button>
    </div>
  );
}
