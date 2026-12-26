import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Info,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import type { CidDataset, CidEntry, DoFormState, PartILineKey, PerfilUsuario } from './types/sim';
import { buildCidIndex, type IndexedCidEntry } from './lib/cidSearch';
import { validateDoForm } from './lib/simRules';
import { downloadSimJson } from './lib/simExport';
import { BRAZIL_UFS, fetchMunicipiosByUf, type IbgeMunicipio } from './lib/ibge';
import { CidAutocomplete } from './components/CidAutocomplete';
import { PrintMirror } from './components/PrintMirror';

function createInitialForm(): DoFormState {
  return {
    perfilUsuario: 'medico',
    tipoObito: 'nao_fetal',
    dataObito: new Date().toISOString().slice(0, 10),
    horaObito: '',
    sexo: '',
    idadeValor: '',
    idadeUnidade: 'anos',
    localOcorrencia: '1',
    ufOcorrencia: 'PA',
    municipioOcorrencia: '',
    codMunOcorrencia: '',
    ufResidencia: 'PA',
    municipioResidencia: '',
    codMunResidencia: '',
    gestacaoSemanas: '',
    tipoGravidez: '',
    tipoParto: '',
    morteRelacaoParto: '',
    pesoGramas: '',
    numeroDnv: '',
    campo37Mif: '',
    assistenciaMedica: '',
    necropsia: '',
    parteI: {
      a: { cid: '', descricao: '', tempo: '' },
      b: { cid: '', descricao: '', tempo: '' },
      c: { cid: '', descricao: '', tempo: '' },
      d: { cid: '', descricao: '', tempo: '' },
    },
    parteII: [],
    circunstanciaTipo: 'natural',
    circObito: '',
    acidenteTrabalho: '',
    fonteInfo: '',
    localAcidente: '',
    descricaoSumaria: '',
  };
}

function createExampleForm(perfil: PerfilUsuario): DoFormState {
  return {
    ...createInitialForm(),
    perfilUsuario: perfil,
    tipoObito: 'nao_fetal',
    dataObito: '2026-12-26',
    horaObito: '08:15',
    sexo: 'M',
    idadeValor: '72',
    idadeUnidade: 'anos',
    localOcorrencia: '1',
    ufOcorrencia: 'PA',
    municipioOcorrencia: 'Belém',
    codMunOcorrencia: '1501402',
    ufResidencia: 'PA',
    municipioResidencia: 'Belém',
    codMunResidencia: '1501402',
    assistenciaMedica: '1',
    necropsia: '2',
    parteI: {
      a: { cid: 'I46.9', descricao: 'Parada cardíaca não especificada', tempo: 'minutos' },
      b: { cid: 'J96.0', descricao: 'Insuficiência respiratória aguda', tempo: '6 horas' },
      c: { cid: 'J18.9', descricao: 'Pneumonia não especificada', tempo: '5 dias' },
      d: { cid: '', descricao: '', tempo: '' },
    },
    parteII: [
      { cid: 'E11.9', descricao: 'Diabetes mellitus não-insulino-dependente - sem complicações', tempo: '10 anos' },
    ],
    circunstanciaTipo: 'natural',
  };
}

const DIRECT_LINE_META: Array<{ key: PartILineKey; label: string; sublabel: string }> = [
  { key: 'a', label: 'Linha (a)', sublabel: 'Causa terminal (imediata)' },
  { key: 'b', label: 'Linha (b)', sublabel: 'Devido a (consequência de)' },
  { key: 'c', label: 'Linha (c)', sublabel: 'Devido a (consequência de)' },
  { key: 'd', label: 'Linha (d)', sublabel: 'Devido a (causa básica inicial)' },
];

const GUIDED_LINE_META: Array<{ key: PartILineKey; label: string; sublabel: string }> = [
  { key: 'd', label: '1. O que iniciou o quadro?', sublabel: 'Mapeia para linha (d)' },
  { key: 'c', label: '2. Que complicação surgiu?', sublabel: 'Mapeia para linha (c)' },
  { key: 'b', label: '3. Qual evolução intermediária?', sublabel: 'Mapeia para linha (b)' },
  { key: 'a', label: '4. Evento final do óbito', sublabel: 'Mapeia para linha (a)' },
];

export default function App() {
  const [form, setForm] = useState<DoFormState>(createInitialForm);
  const [mode, setMode] = useState<'direto' | 'guiado'>('direto');
  const [showCfmGuide, setShowCfmGuide] = useState(false);
  const [cidDataset, setCidDataset] = useState<CidDataset | null>(null);
  const [cidIndex, setCidIndex] = useState<IndexedCidEntry[]>([]);
  const [cidMap, setCidMap] = useState<Map<string, CidEntry>>(new Map());
  const [cidError, setCidError] = useState<string | null>(null);
  const [munOcorList, setMunOcorList] = useState<IbgeMunicipio[]>([]);
  const [munResList, setMunResList] = useState<IbgeMunicipio[]>([]);

  useEffect(() => {
    const url = `${import.meta.env.BASE_URL}data/cid10.json`;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<CidDataset>;
      })
      .then((data) => {
        setCidDataset(data);
        setCidIndex(buildCidIndex(data.items));
        setCidMap(new Map(data.items.map((e) => [e.c, e])));
      })
      .catch((err) => {
        setCidError(`Não foi possível carregar a tabela CID-10 local (${String(err)}).`);
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetchMunicipiosByUf(form.ufOcorrencia).then((list) => {
      if (active && list) setMunOcorList(list);
    });
    return () => {
      active = false;
    };
  }, [form.ufOcorrencia]);

  useEffect(() => {
    let active = true;
    fetchMunicipiosByUf(form.ufResidencia).then((list) => {
      if (active && list) setMunResList(list);
    });
    return () => {
      active = false;
    };
  }, [form.ufResidencia]);

  const summary = useMemo(() => validateDoForm(form, cidMap), [form, cidMap]);

  const updateField = <K extends keyof DoFormState>(key: K, val: DoFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleMunSelect = (kind: 'ocor' | 'res', nome: string) => {
    const list = kind === 'ocor' ? munOcorList : munResList;
    const match = list.find((m) => m.nome.toLowerCase() === nome.trim().toLowerCase());
    if (kind === 'ocor') {
      setForm((prev) => ({
        ...prev,
        municipioOcorrencia: nome,
        codMunOcorrencia: match?.id ?? prev.codMunOcorrencia,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        municipioResidencia: nome,
        codMunResidencia: match?.id ?? prev.codMunResidencia,
      }));
    }
  };

  const scoreColor =
    summary.score >= 85
      ? 'bg-emerald-500'
      : summary.score >= 60
        ? 'bg-amber-500'
        : 'bg-rose-500';

  const scoreTextColor =
    summary.score >= 85
      ? 'text-emerald-700'
      : summary.score >= 60
        ? 'text-amber-700'
        : 'text-rose-700';

  const lineMeta = mode === 'direto' ? DIRECT_LINE_META : GUIDED_LINE_META;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PrintMirror form={form} summary={summary} />

      <div className="no-print">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-bold tracking-tight text-slate-900">
                    DO-Assist <span className="font-normal text-slate-500">· SIM / DATASUS</span>
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    LGPD 100% Local
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {cidDataset
                    ? `${cidDataset.count.toLocaleString('pt-BR')} subcategorias (${cidDataset.version}) carregadas offline`
                    : cidError
                      ? cidError
                      : 'Carregando tabela oficial CID-10...'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => updateField('perfilUsuario', 'medico')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                    form.perfilUsuario === 'medico'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Stethoscope className="h-3.5 w-3.5" />
                  Médico
                </button>
                <button
                  type="button"
                  onClick={() => updateField('perfilUsuario', 'codificador')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    form.perfilUsuario === 'codificador'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Codificador SIM
                </button>
              </div>

              <button
                type="button"
                onClick={() => setForm((prev) => createExampleForm(prev.perfilUsuario))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Exemplo
              </button>
              <button
                type="button"
                onClick={() => setForm(createInitialForm())}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-teal-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir / PDF
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {/* Collapsible CFM 1.779/2005 decision card */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setShowCfmGuide((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-3 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Scale className="h-4 w-4 text-teal-600" />
                  Quem deve emitir a DO? (Resolução CFM nº 1.779/2005)
                </span>
                {showCfmGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showCfmGuide && (
                <div className="grid gap-3 border-t border-slate-100 px-5 py-4 text-xs text-slate-700 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="font-bold text-slate-900">Natural c/ assistência</p>
                    <p className="mt-0.5">Médico assistente ou, na sua falta, médico substituto / plantonista.</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="font-bold text-slate-900">Natural s/ assistência</p>
                    <p className="mt-0.5">SVO (se houver na localidade) ou médico do serviço público de saúde mais próximo.</p>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-2.5">
                    <p className="font-bold text-amber-900">Não natural / Violenta</p>
                    <p className="mt-0.5 text-amber-800">Encaminhamento obrigatório ao <strong>IML</strong> (serviço médico-legal).</p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-2.5">
                    <p className="font-bold text-indigo-900">Óbito fetal</p>
                    <p className="mt-0.5 text-indigo-800">Obrigatório se gestação ≥ 20 semanas, peso ≥ 500 g ou estatura ≥ 25 cm.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Bloco I, II & III */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Blocos I, II e III — Identificação, Residência e Ocorrência
                </h2>
                <p className="text-xs text-slate-500">
                  Os campos de óbito fetal/infantil (Bloco IV), MIF (Campo 37) e causas externas (Bloco VII) abrem automaticamente.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tipo de óbito</label>
                  <select
                    value={form.tipoObito}
                    onChange={(e) => updateField('tipoObito', e.target.value as DoFormState['tipoObito'])}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  >
                    <option value="nao_fetal">2 — Não fetal</option>
                    <option value="fetal">1 — Fetal</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Data do óbito *</label>
                  <input
                    type="date"
                    value={form.dataObito}
                    onChange={(e) => updateField('dataObito', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Hora</label>
                  <input
                    type="time"
                    value={form.horaObito}
                    onChange={(e) => updateField('horaObito', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Sexo *</label>
                  <select
                    value={form.sexo}
                    onChange={(e) => updateField('sexo', e.target.value as DoFormState['sexo'])}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  >
                    <option value="">Selecione...</option>
                    <option value="M">1 — Masculino</option>
                    <option value="F">2 — Feminino</option>
                    <option value="I">0 — Ignorado</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Idade</label>
                  <div className="grid grid-cols-[1fr_130px] gap-2">
                    <input
                      type="number"
                      min="0"
                      value={form.idadeValor}
                      onChange={(e) => updateField('idadeValor', e.target.value)}
                      placeholder="Ex.: 68"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                    <select
                      value={form.idadeUnidade}
                      onChange={(e) => updateField('idadeUnidade', e.target.value as DoFormState['idadeUnidade'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    >
                      <option value="anos">Anos</option>
                      <option value="meses">Meses</option>
                      <option value="dias">Dias</option>
                      <option value="horas">Horas</option>
                      <option value="minutos">Minutos</option>
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Local de ocorrência</label>
                  <select
                    value={form.localOcorrencia}
                    onChange={(e) => updateField('localOcorrencia', e.target.value as DoFormState['localOcorrencia'])}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                  >
                    <option value="1">1 — Hospital</option>
                    <option value="2">2 — Outro estabelecimento de saúde</option>
                    <option value="3">3 — Domicílio</option>
                    <option value="4">4 — Via pública</option>
                    <option value="5">5 — Outros</option>
                    <option value="6">6 — Aldeia indígena</option>
                    <option value="9">9 — Ignorado</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    UF e Município de ocorrência *
                  </label>
                  <div className="grid grid-cols-[80px_1fr] gap-2">
                    <select
                      value={form.ufOcorrencia}
                      onChange={(e) => updateField('ufOcorrencia', e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm focus:border-teal-600 focus:outline-none"
                    >
                      {BRAZIL_UFS.map((uf) => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                    <input
                      list="mun-ocor-list"
                      value={form.municipioOcorrencia}
                      onChange={(e) => handleMunSelect('ocor', e.target.value)}
                      placeholder="Ex.: Belém"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                    <datalist id="mun-ocor-list">
                      {munOcorList.map((m) => (
                        <option key={m.id} value={m.nome} />
                      ))}
                    </datalist>
                  </div>
                  {form.codMunOcorrencia && (
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      CODMUNOCOR (IBGE): {form.codMunOcorrencia}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      UF e Município de residência
                    </label>
                    {form.municipioOcorrencia && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            ufResidencia: prev.ufOcorrencia,
                            municipioResidencia: prev.municipioOcorrencia,
                            codMunResidencia: prev.codMunOcorrencia,
                          }))
                        }
                        className="text-[11px] font-medium text-teal-700 hover:underline"
                      >
                        Igual ao de ocorrência
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-[80px_1fr] gap-2">
                    <select
                      value={form.ufResidencia}
                      onChange={(e) => updateField('ufResidencia', e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm focus:border-teal-600 focus:outline-none"
                    >
                      {BRAZIL_UFS.map((uf) => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                    <input
                      list="mun-res-list"
                      value={form.municipioResidencia}
                      onChange={(e) => handleMunSelect('res', e.target.value)}
                      placeholder="Ex.: Ananindeua"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
                    />
                    <datalist id="mun-res-list">
                      {munResList.map((m) => (
                        <option key={m.id} value={m.nome} />
                      ))}
                    </datalist>
                  </div>
                  {form.codMunResidencia && (
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      CODMUNRES (IBGE): {form.codMunResidencia}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Bloco IV — Adaptativo Fetal / < 1 ano */}
            {summary.adaptive.showFetalInfant && (
              <section className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-sm">
                <h2 className="mb-1 text-base font-bold text-indigo-950">
                  Bloco IV — Fetal ou Menor de 1 Ano
                </h2>
                <p className="mb-4 text-xs text-indigo-700">
                  Exibido automaticamente para óbito fetal ou menor de 1 ano (Campos 31–36 do Manual MS 2022).
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">[31] Semanas de gestação</label>
                    <input
                      type="number"
                      min="1"
                      max="45"
                      value={form.gestacaoSemanas}
                      onChange={(e) => updateField('gestacaoSemanas', e.target.value)}
                      placeholder="Ex.: 38"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">[32] Tipo de gravidez</label>
                    <select
                      value={form.tipoGravidez}
                      onChange={(e) => updateField('tipoGravidez', e.target.value as DoFormState['tipoGravidez'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Única</option>
                      <option value="2">2 — Dupla</option>
                      <option value="3">3 — Tripla ou mais</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">[33] Tipo de parto</label>
                    <select
                      value={form.tipoParto}
                      onChange={(e) => updateField('tipoParto', e.target.value as DoFormState['tipoParto'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Vaginal</option>
                      <option value="2">2 — Cesáreo</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">[34] Morte em relação ao parto</label>
                    <select
                      value={form.morteRelacaoParto}
                      onChange={(e) => updateField('morteRelacaoParto', e.target.value as DoFormState['morteRelacaoParto'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Antes</option>
                      <option value="2">2 — Durante</option>
                      <option value="3">3 — Depois</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">[35] Peso ao nascer (g)</label>
                    <input
                      type="number"
                      min="100"
                      value={form.pesoGramas}
                      onChange={(e) => updateField('pesoGramas', e.target.value)}
                      placeholder="Ex.: 2850"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      [36] Nº da DNV {form.tipoObito === 'fetal' && <span className="font-normal text-slate-500">(não fetal)</span>}
                    </label>
                    <input
                      type="text"
                      disabled={form.tipoObito === 'fetal'}
                      value={form.tipoObito === 'fetal' ? '' : form.numeroDnv}
                      onChange={(e) => updateField('numeroDnv', e.target.value)}
                      placeholder={form.tipoObito === 'fetal' ? 'Não se aplica a óbito fetal' : 'Ex.: 12345678-9'}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Bloco V — Condições e Causas do Óbito */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Bloco V — Condições e Causas do Óbito
                  </h2>
                  <p className="text-xs text-slate-500">
                    {form.perfilUsuario === 'medico'
                      ? 'Modo Médico: descreva clinicamente (o espelho impresso deixa a coluna CID para o codificador do SIM).'
                      : 'Modo Codificador: atribua subcategorias CID-10 oficiais (MS/SVSA 2019+) e revise a causa básica.'}
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setMode('direto')}
                    className={`rounded-md px-3 py-1.5 transition ${
                      mode === 'direto' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Ordem DO (a → d)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('guiado')}
                    className={`rounded-md px-3 py-1.5 transition ${
                      mode === 'guiado' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Modo Guiado (cronológico)
                  </button>
                </div>
              </div>

              {/* Official Campos 37, 38, 39 */}
              <div className="mb-4 grid gap-3 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {summary.adaptive.showMif && (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-rose-900">
                      [37] A morte ocorreu em relação à gestação? (MIF 10–49 anos) *
                    </label>
                    <select
                      value={form.campo37Mif}
                      onChange={(e) => updateField('campo37Mif', e.target.value as DoFormState['campo37Mif'])}
                      className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Na gravidez</option>
                      <option value="2">2 — No parto</option>
                      <option value="3">3 — No abortamento</option>
                      <option value="4">4 — Até 42 dias após o término da gestação</option>
                      <option value="5">5 — De 43 dias a 1 ano após o término da gestação</option>
                      <option value="8">8 — Não ocorreu nesses períodos</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    [38] Assistência médica durante a doença?
                  </label>
                  <select
                    value={form.assistenciaMedica}
                    onChange={(e) => updateField('assistenciaMedica', e.target.value as DoFormState['assistenciaMedica'])}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Selecione...</option>
                    <option value="1">1 — Sim</option>
                    <option value="2">2 — Não</option>
                    <option value="9">9 — Ignorado</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    [39] Diagnóstico confirmado por necrópsia?
                  </label>
                  <select
                    value={form.necropsia}
                    onChange={(e) => updateField('necropsia', e.target.value as DoFormState['necropsia'])}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Selecione...</option>
                    <option value="1">1 — Sim</option>
                    <option value="2">2 — Não</option>
                    <option value="9">9 — Ignorado</option>
                  </select>
                  <p className="mt-1 text-[10px] text-slate-500">Autópsia verbal não conta como necrópsia.</p>
                </div>

                <div className="flex items-end">
                  <div className="w-full">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Natureza do óbito
                    </label>
                    <div className="flex gap-1.5">
                      {[
                        { value: 'natural', label: 'Natural' },
                        { value: 'nao_natural', label: 'Causa externa' },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            updateField('circunstanciaTipo', opt.value as DoFormState['circunstanciaTipo'])
                          }
                          className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                            form.circunstanciaTipo === opt.value
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {lineMeta.map((meta) => (
                  <CidAutocomplete
                    key={meta.key}
                    id={`parte-i-${meta.key}`}
                    label={meta.label}
                    sublabel={meta.sublabel}
                    value={form.parteI[meta.key]}
                    onChange={(next) =>
                      setForm((prev) => ({
                        ...prev,
                        parteI: { ...prev.parteI, [meta.key]: next },
                      }))
                    }
                    index={cidIndex}
                    sexo={form.sexo}
                    isUnderlying={summary.underlyingCause.line === meta.key}
                  />
                ))}
              </div>

              {/* Parte II */}
              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Parte II — Outras condições significativas</h3>
                    <p className="text-xs text-slate-500">
                      Doenças que contribuíram para o óbito, mas não entraram na cadeia da Parte I (ex.: DM, HAS, tabagismo).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        parteII: [...prev.parteII, { cid: '', descricao: '', tempo: '' }],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar condição
                  </button>
                </div>

                <div className="space-y-3">
                  {form.parteII.map((item, idx) => (
                    <CidAutocomplete
                      key={idx}
                      id={`parte-ii-${idx}`}
                      label={`Parte II · #${idx + 1}`}
                      value={item}
                      onChange={(next) =>
                        setForm((prev) => ({
                          ...prev,
                          parteII: prev.parteII.map((cur, i) => (i === idx ? next : cur)),
                        }))
                      }
                      onRemove={() =>
                        setForm((prev) => ({
                          ...prev,
                          parteII: prev.parteII.filter((_, i) => i !== idx),
                        }))
                      }
                      index={cidIndex}
                      sexo={form.sexo}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Bloco VII — Causas Externas */}
            {summary.adaptive.showExternalCauses && (
              <section className="rounded-2xl border border-amber-300 bg-amber-50/40 p-5 shadow-sm">
                <h2 className="mb-1 text-base font-bold text-amber-950">
                  Bloco VII — Causas Externas (Acidente / Violência)
                </h2>
                <p className="mb-4 text-xs text-amber-800">
                  Exibido automaticamente por causa não natural ou CID dos capítulos S, T, V, W, X ou Y (Campos 48–51).
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      [48] Tipo / Circunstância provável *
                    </label>
                    <select
                      value={form.circObito}
                      onChange={(e) => updateField('circObito', e.target.value as DoFormState['circObito'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Acidente</option>
                      <option value="2">2 — Suicídio</option>
                      <option value="3">3 — Homicídio</option>
                      <option value="4">4 — Outros</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      [49] Acidente de trabalho?
                    </label>
                    <select
                      value={form.acidenteTrabalho}
                      onChange={(e) => updateField('acidenteTrabalho', e.target.value as DoFormState['acidenteTrabalho'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Sim</option>
                      <option value="2">2 — Não</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">[50] Fonte da informação</label>
                    <select
                      value={form.fonteInfo}
                      onChange={(e) => updateField('fonteInfo', e.target.value as DoFormState['fonteInfo'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Ocorrência policial</option>
                      <option value="2">2 — Hospital</option>
                      <option value="3">3 — Família</option>
                      <option value="4">4 — Outra</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      [51] Tipo de local do evento
                    </label>
                    <select
                      value={form.localAcidente}
                      onChange={(e) => updateField('localAcidente', e.target.value as DoFormState['localAcidente'])}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    >
                      <option value="">Selecione...</option>
                      <option value="1">1 — Via pública</option>
                      <option value="2">2 — Endereço de residência</option>
                      <option value="3">3 — Outro domicílio</option>
                      <option value="4">4 — Estabelecimento comercial</option>
                      <option value="5">5 — Outros</option>
                      <option value="9">9 — Ignorado</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      [51] Descrição sumária do evento
                    </label>
                    <textarea
                      rows={2}
                      value={form.descricaoSumaria}
                      onChange={(e) => updateField('descricaoSumaria', e.target.value)}
                      placeholder="Ex.: Colisão motocicleta x automóvel em via urbana..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Right Sticky Quality Panel */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="text-sm font-bold text-slate-900">Qualidade da Ficha</h2>
                <span className={`text-2xl font-extrabold tabular-nums ${scoreTextColor}`}>
                  {summary.score}
                  <span className="text-sm font-medium text-slate-400">/100</span>
                </span>
              </div>
              <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${scoreColor}`}
                  style={{ width: `${summary.score}%` }}
                />
              </div>

              <div className="mb-4 rounded-xl bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-600">Causa básica provável (CAUSABAS)</p>
                {summary.underlyingCause.cid || summary.underlyingCause.descricao ? (
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {summary.underlyingCause.cid && (
                      <span className="mr-1.5 font-mono text-teal-700">{summary.underlyingCause.cid}</span>
                    )}
                    <span className="font-medium text-slate-700">{summary.underlyingCause.descricao}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-slate-400">Preencha ao menos a linha (a) da Parte I.</p>
                )}
              </div>

              <div className="space-y-2.5">
                {summary.errors.map((issue) => (
                  <div key={issue.id} className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <div>
                        <p className="font-semibold text-rose-900">{issue.title}</p>
                        <p className="mt-0.5 text-rose-800">{issue.message}</p>
                        {issue.suggestion && <p className="mt-1 font-medium text-rose-900">{issue.suggestion}</p>}
                      </div>
                    </div>
                  </div>
                ))}

                {summary.warnings.map((issue) => (
                  <div key={issue.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div>
                        <p className="font-semibold text-amber-900">{issue.title}</p>
                        <p className="mt-0.5 text-amber-800">{issue.message}</p>
                        {issue.suggestion && <p className="mt-1 font-medium text-amber-900">{issue.suggestion}</p>}
                      </div>
                    </div>
                  </div>
                ))}

                {summary.infos.map((issue) => (
                  <div key={issue.id} className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs">
                    <div className="flex items-start gap-2">
                      {issue.id === 'clean-chain' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      ) : (
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      )}
                      <div>
                        <p className="font-semibold text-teal-900">{issue.title}</p>
                        <p className="mt-0.5 text-teal-800">{issue.message}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
                >
                  <Printer className="h-4 w-4" />
                  Imprimir Espelho DO / PDF
                </button>
                <button
                  type="button"
                  onClick={() => downloadSimJson(form, summary.score)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Exportar JSON (Schema SIM)
                </button>
              </div>
            </div>
          </aside>
        </main>

        {/* Footer Disclaimer */}
        <footer className="mt-8 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-5 text-xs text-slate-500 sm:px-6">
            <p>
              <strong className="text-slate-700">Aviso legal e privacidade (LGPD):</strong> o{' '}
              <strong>DO-Assist</strong> é uma ferramenta aberta de apoio educacional, rascunho e validação
              determinística de preenchimento. Nenhum dado sai do navegador (sem backend, sem cookies, sem analytics).
              <strong> Não substitui a Declaração de Óbito oficial numerada nem o SIM Web do Ministério da Saúde.</strong>
            </p>
            <p className="mt-1">
              Base normativa: Manual de Instruções da DO (MS, 2022), Curso de Capacitação em Codificação da Causa Básica — CID-10 (MS/SVSA, 2024), Protocolos de Codificações Especiais (MS), Resolução CFM nº 1.779/2005 e tabela oficial <code>CID10CSV.zip</code> (DATASUS) + atualização MS/SVSA 2019/COVID.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
