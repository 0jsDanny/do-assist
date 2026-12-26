export const BRAZIL_UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export interface IbgeMunicipio {
  id: string;
  nome: string;
}

const ufCache = new Map<string, IbgeMunicipio[]>();

/**
 * Fetches municipalities for a Brazilian UF from the public CORS-enabled IBGE API.
 * Returns null gracefully when offline or rate-limited so the form remains usable.
 */
export async function fetchMunicipiosByUf(uf: string): Promise<IbgeMunicipio[] | null> {
  const key = uf.trim().toUpperCase();
  if (!key) return [];
  if (ufCache.has(key)) return ufCache.get(key)!;

  try {
    const resp = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(key)}/municipios?orderBy=nome`,
    );
    if (!resp.ok) return null;
    const raw = (await resp.json()) as Array<{ id: number; nome: string }>;
    const list = raw.map((item) => ({ id: String(item.id), nome: item.nome }));
    ufCache.set(key, list);
    return list;
  } catch {
    return null;
  }
}
