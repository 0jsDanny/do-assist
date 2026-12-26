import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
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
import type {
  Campo37Mif,
  CidDataset,
  CidEntry,
  CircunstanciaObito,
  DoFormState,
  FonteInfo,
  IdadeUnidade,
  LocalAcidente,
  LocalOcorrencia,
  MorteRelacaoParto,
  PartILineKey,
  PerfilUsuario,
  Sexo,
  SimNaoIgnorado,
  TipoGravidez,
  TipoObito,
  TipoParto,
} from '@/types/sim';
import { buildCidIndex, type IndexedCidEntry } from '@/lib/cidSearch';
import { validateDoForm } from '@/lib/simRules';
import { downloadSimJson } from '@/lib/simExport';
import { BRAZIL_UFS, fetchMunicipiosByUf, type IbgeMunicipio } from '@/lib/ibge';
import { CidAutocomplete } from '@/components/CidAutocomplete';
import { MunicipioCombobox } from '@/components/MunicipioCombobox';
import { PrintMirror } from '@/components/PrintMirror';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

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

  const lineMeta = mode === 'direto' ? DIRECT_LINE_META : GUIDED_LINE_META;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PrintMirror form={form} summary={summary} />

      <div className="no-print">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <FileText className="size-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-semibold tracking-tight">
                    DO-Assist <span className="font-normal text-muted-foreground">· SIM / DATASUS</span>
                  </h1>
                  <Badge variant="secondary">
                    <ShieldCheck className="size-3" />
                    LGPD 100% Local
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {cidDataset
                    ? `${cidDataset.count.toLocaleString('pt-BR')} subcategorias (${cidDataset.version}) offline`
                    : cidError
                      ? cidError
                      : 'Carregando tabela oficial CID-10...'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Tabs
                value={form.perfilUsuario}
                onValueChange={(v) => updateField('perfilUsuario', v as PerfilUsuario)}
              >
                <TabsList>
                  <TabsTrigger value="medico">
                    <Stethoscope className="size-3.5" />
                    Médico
                  </TabsTrigger>
                  <TabsTrigger value="codificador">Codificador SIM</TabsTrigger>
                </TabsList>
              </Tabs>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setForm((prev) => createExampleForm(prev.perfilUsuario))}
              >
                <Sparkles className="size-3.5" />
                Exemplo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setForm(createInitialForm())}
              >
                <RotateCcw className="size-3.5" />
                Limpar
              </Button>
              <Button type="button" size="sm" onClick={() => window.print()}>
                <Printer className="size-3.5" />
                Imprimir / PDF
              </Button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {/* CFM 1.779/2005 Accordion */}
            <Card size="sm">
              <CardContent>
                <Accordion>
                  <AccordionItem value="cfm">
                    <AccordionTrigger className="py-1 text-xs font-medium hover:no-underline">
                      <span className="inline-flex items-center gap-2">
                        <Scale className="size-4 text-muted-foreground" />
                        Quem deve emitir a DO? (Resolução CFM nº 1.779/2005)
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pt-3">
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Card size="sm">
                          <CardHeader>
                            <CardTitle className="text-xs">Natural c/ assistência</CardTitle>
                            <CardDescription className="text-xs">
                              Médico assistente ou, na sua falta, substituto / plantonista.
                            </CardDescription>
                          </CardHeader>
                        </Card>
                        <Card size="sm">
                          <CardHeader>
                            <CardTitle className="text-xs">Natural s/ assistência</CardTitle>
                            <CardDescription className="text-xs">
                              SVO (se houver) ou médico do serviço público de saúde mais próximo.
                            </CardDescription>
                          </CardHeader>
                        </Card>
                        <Card size="sm">
                          <CardHeader>
                            <CardTitle className="text-xs">Não natural / Violenta</CardTitle>
                            <CardDescription className="text-xs">
                              Encaminhamento obrigatório ao IML (serviço médico-legal).
                            </CardDescription>
                          </CardHeader>
                        </Card>
                        <Card size="sm">
                          <CardHeader>
                            <CardTitle className="text-xs">Óbito fetal</CardTitle>
                            <CardDescription className="text-xs">
                              Obrigatório se gestação ≥ 20 sem, peso ≥ 500 g ou estatura ≥ 25 cm.
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>

            {/* Blocos I, II e III */}
            <Card>
              <CardHeader>
                <CardTitle>Blocos I, II e III — Identificação, Residência e Ocorrência</CardTitle>
                <CardDescription>
                  Os campos de óbito fetal/infantil (Bloco IV), MIF (Campo 37) e causas externas (Bloco VII) abrem automaticamente.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tipo-obito">Tipo de óbito</Label>
                  <Select
                    value={form.tipoObito}
                    onValueChange={(v) => updateField('tipoObito', (v ?? 'nao_fetal') as TipoObito)}
                  >
                    <SelectTrigger id="tipo-obito" className="h-9 w-full">
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nao_fetal">2 — Não fetal</SelectItem>
                      <SelectItem value="fetal">1 — Fetal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="data-obito">Data do óbito *</Label>
                  <Input
                    id="data-obito"
                    type="date"
                    value={form.dataObito}
                    onChange={(e) => updateField('dataObito', e.target.value)}
                    className="h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="hora-obito">Hora</Label>
                  <Input
                    id="hora-obito"
                    type="time"
                    value={form.horaObito}
                    onChange={(e) => updateField('horaObito', e.target.value)}
                    className="h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sexo">Sexo *</Label>
                  <Select
                    value={form.sexo}
                    onValueChange={(v) => updateField('sexo', (v ?? '') as Sexo)}
                  >
                    <SelectTrigger id="sexo" className="h-9 w-full">
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">1 — Masculino</SelectItem>
                      <SelectItem value="F">2 — Feminino</SelectItem>
                      <SelectItem value="I">0 — Ignorado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="idade-valor">Idade</Label>
                  <div className="grid grid-cols-[1fr_130px] gap-2">
                    <Input
                      id="idade-valor"
                      type="number"
                      min="0"
                      value={form.idadeValor}
                      onChange={(e) => updateField('idadeValor', e.target.value)}
                      placeholder="Ex.: 68"
                      className="h-9"
                    />
                    <Select
                      value={form.idadeUnidade}
                      onValueChange={(v) => updateField('idadeUnidade', (v ?? 'anos') as IdadeUnidade)}
                    >
                      <SelectTrigger className="h-9 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="anos">Anos</SelectItem>
                        <SelectItem value="meses">Meses</SelectItem>
                        <SelectItem value="dias">Dias</SelectItem>
                        <SelectItem value="horas">Horas</SelectItem>
                        <SelectItem value="minutos">Minutos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="local-ocor">Local de ocorrência</Label>
                  <Select
                    value={form.localOcorrencia}
                    onValueChange={(v) => updateField('localOcorrencia', (v ?? '1') as LocalOcorrencia)}
                  >
                    <SelectTrigger id="local-ocor" className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 — Hospital</SelectItem>
                      <SelectItem value="2">2 — Outro estabelecimento de saúde</SelectItem>
                      <SelectItem value="3">3 — Domicílio</SelectItem>
                      <SelectItem value="4">4 — Via pública</SelectItem>
                      <SelectItem value="5">5 — Outros</SelectItem>
                      <SelectItem value="6">6 — Aldeia indígena</SelectItem>
                      <SelectItem value="9">9 — Ignorado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="mun-ocor">UF e Município de ocorrência *</Label>
                  <div className="flex gap-2">
                    <Select
                      value={form.ufOcorrencia}
                      onValueChange={(v) => updateField('ufOcorrencia', v ?? 'PA')}
                    >
                      <SelectTrigger className="h-9 w-20 shrink-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BRAZIL_UFS.map((uf) => (
                          <SelectItem key={uf} value={uf}>
                            {uf}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <MunicipioCombobox
                      id="mun-ocor"
                      value={form.municipioOcorrencia}
                      municipios={munOcorList}
                      placeholder="Ex.: Belém"
                      onSelect={(nome, id) =>
                        setForm((prev) => ({
                          ...prev,
                          municipioOcorrencia: nome,
                          codMunOcorrencia: id || prev.codMunOcorrencia,
                        }))
                      }
                    />
                  </div>
                  {form.codMunOcorrencia && (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      CODMUNOCOR (IBGE): {form.codMunOcorrencia}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="mun-res">UF e Município de residência</Label>
                    {form.municipioOcorrencia && (
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        className="h-auto p-0 text-xs"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            ufResidencia: prev.ufOcorrencia,
                            municipioResidencia: prev.municipioOcorrencia,
                            codMunResidencia: prev.codMunOcorrencia,
                          }))
                        }
                      >
                        Igual ao de ocorrência
                      </Button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Select
                      value={form.ufResidencia}
                      onValueChange={(v) => updateField('ufResidencia', v ?? 'PA')}
                    >
                      <SelectTrigger className="h-9 w-20 shrink-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BRAZIL_UFS.map((uf) => (
                          <SelectItem key={uf} value={uf}>
                            {uf}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <MunicipioCombobox
                      id="mun-res"
                      value={form.municipioResidencia}
                      municipios={munResList}
                      placeholder="Ex.: Ananindeua"
                      onSelect={(nome, id) =>
                        setForm((prev) => ({
                          ...prev,
                          municipioResidencia: nome,
                          codMunResidencia: id || prev.codMunResidencia,
                        }))
                      }
                    />
                  </div>
                  {form.codMunResidencia && (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      CODMUNRES (IBGE): {form.codMunResidencia}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Bloco IV — Adaptativo Fetal / < 1 ano */}
            {summary.adaptive.showFetalInfant && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>Bloco IV — Fetal ou Menor de 1 Ano</CardTitle>
                    <Badge variant="secondary">Adaptativo</Badge>
                  </div>
                  <CardDescription>
                    Exibido automaticamente para óbito fetal ou menor de 1 ano (Campos 31–36 do Manual MS 2022).
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="gest-sem">[31] Semanas de gestação</Label>
                    <Input
                      id="gest-sem"
                      type="number"
                      min="1"
                      max="45"
                      value={form.gestacaoSemanas}
                      onChange={(e) => updateField('gestacaoSemanas', e.target.value)}
                      placeholder="Ex.: 38"
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tipo-grav">[32] Tipo de gravidez</Label>
                    <Select
                      value={form.tipoGravidez}
                      onValueChange={(v) => updateField('tipoGravidez', (v ?? '') as TipoGravidez)}
                    >
                      <SelectTrigger id="tipo-grav" className="h-9 w-full">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Única</SelectItem>
                        <SelectItem value="2">2 — Dupla</SelectItem>
                        <SelectItem value="3">3 — Tripla ou mais</SelectItem>
                        <SelectItem value="9">9 — Ignorado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tipo-parto">[33] Tipo de parto</Label>
                    <Select
                      value={form.tipoParto}
                      onValueChange={(v) => updateField('tipoParto', (v ?? '') as TipoParto)}
                    >
                      <SelectTrigger id="tipo-parto" className="h-9 w-full">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Vaginal</SelectItem>
                        <SelectItem value="2">2 — Cesáreo</SelectItem>
                        <SelectItem value="9">9 — Ignorado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="morte-parto">[34] Morte em relação ao parto</Label>
                    <Select
                      value={form.morteRelacaoParto}
                      onValueChange={(v) => updateField('morteRelacaoParto', (v ?? '') as MorteRelacaoParto)}
                    >
                      <SelectTrigger id="morte-parto" className="h-9 w-full">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Antes</SelectItem>
                        <SelectItem value="2">2 — Durante</SelectItem>
                        <SelectItem value="3">3 — Depois</SelectItem>
                        <SelectItem value="9">9 — Ignorado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="peso-gramas">[35] Peso ao nascer (g)</Label>
                    <Input
                      id="peso-gramas"
                      type="number"
                      min="100"
                      value={form.pesoGramas}
                      onChange={(e) => updateField('pesoGramas', e.target.value)}
                      placeholder="Ex.: 2850"
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="numero-dnv">
                      [36] Nº da DNV{' '}
                      {form.tipoObito === 'fetal' && (
                        <span className="font-normal text-muted-foreground">(não fetal)</span>
                      )}
                    </Label>
                    <Input
                      id="numero-dnv"
                      type="text"
                      disabled={form.tipoObito === 'fetal'}
                      value={form.tipoObito === 'fetal' ? '' : form.numeroDnv}
                      onChange={(e) => updateField('numeroDnv', e.target.value)}
                      placeholder={
                        form.tipoObito === 'fetal' ? 'Não se aplica a óbito fetal' : 'Ex.: 12345678-9'
                      }
                      className="h-9"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Bloco V — Condições e Causas do Óbito */}
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle>Bloco V — Condições e Causas do Óbito</CardTitle>
                  <CardDescription>
                    {form.perfilUsuario === 'medico'
                      ? 'Modo Médico: descreva clinicamente (o espelho impresso deixa a coluna CID para o codificador).'
                      : 'Modo Codificador: atribua subcategorias CID-10 oficiais (MS/SVSA 2019+) e revise a causa básica.'}
                  </CardDescription>
                </div>

                <Tabs value={mode} onValueChange={(v) => setMode(v as 'direto' | 'guiado')}>
                  <TabsList>
                    <TabsTrigger value="direto">Ordem DO (a → d)</TabsTrigger>
                    <TabsTrigger value="guiado">Modo Guiado</TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>

              <CardContent className="space-y-4">
                <Card size="sm" className="bg-muted/40">
                  <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {summary.adaptive.showMif && (
                      <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                        <Label htmlFor="campo-37">
                          [37] A morte ocorreu em relação à gestação? (MIF 10–49 anos) *
                        </Label>
                        <Select
                          value={form.campo37Mif}
                          onValueChange={(v) => updateField('campo37Mif', (v ?? '') as Campo37Mif)}
                        >
                          <SelectTrigger id="campo-37" className="h-9 w-full bg-background">
                            <SelectValue placeholder="Selecione..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1 — Na gravidez</SelectItem>
                            <SelectItem value="2">2 — No parto</SelectItem>
                            <SelectItem value="3">3 — No abortamento</SelectItem>
                            <SelectItem value="4">4 — Até 42 dias após o término da gestação</SelectItem>
                            <SelectItem value="5">5 — De 43 dias a 1 ano após o término da gestação</SelectItem>
                            <SelectItem value="8">8 — Não ocorreu nesses períodos</SelectItem>
                            <SelectItem value="9">9 — Ignorado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="campo-38">[38] Assistência médica?</Label>
                      <Select
                        value={form.assistenciaMedica}
                        onValueChange={(v) => updateField('assistenciaMedica', (v ?? '') as SimNaoIgnorado)}
                      >
                        <SelectTrigger id="campo-38" className="h-9 w-full bg-background">
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 — Sim</SelectItem>
                          <SelectItem value="2">2 — Não</SelectItem>
                          <SelectItem value="9">9 — Ignorado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="campo-39">[39] Confirmado por necrópsia?</Label>
                      <Select
                        value={form.necropsia}
                        onValueChange={(v) => updateField('necropsia', (v ?? '') as SimNaoIgnorado)}
                      >
                        <SelectTrigger id="campo-39" className="h-9 w-full bg-background">
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 — Sim</SelectItem>
                          <SelectItem value="2">2 — Não</SelectItem>
                          <SelectItem value="9">9 — Ignorado</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-[11px] text-muted-foreground">
                        Autópsia verbal não conta como necrópsia.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Natureza do óbito</Label>
                      <Tabs
                        value={form.circunstanciaTipo || 'natural'}
                        onValueChange={(v) =>
                          updateField('circunstanciaTipo', v as DoFormState['circunstanciaTipo'])
                        }
                      >
                        <TabsList className="w-full">
                          <TabsTrigger value="natural" className="flex-1">
                            Natural
                          </TabsTrigger>
                          <TabsTrigger value="nao_natural" className="flex-1">
                            Causa externa
                          </TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                  </CardContent>
                </Card>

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

                <Separator />

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold">Parte II — Outras condições significativas</h3>
                      <p className="text-xs text-muted-foreground">
                        Doenças que contribuíram para o óbito, mas não entraram na cadeia da Parte I (ex.: DM, HAS).
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          parteII: [...prev.parteII, { cid: '', descricao: '', tempo: '' }],
                        }))
                      }
                    >
                      <Plus className="size-3.5" />
                      Adicionar condição
                    </Button>
                  </div>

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
              </CardContent>
            </Card>

            {/* Bloco VII — Causas Externas */}
            {summary.adaptive.showExternalCauses && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CardTitle>Bloco VII — Causas Externas (Acidente / Violência)</CardTitle>
                    <Badge variant="outline">Adaptativo</Badge>
                  </div>
                  <CardDescription>
                    Exibido automaticamente por causa não natural ou CID dos capítulos S, T, V, W, X ou Y (Campos 48–51).
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-48">[48] Tipo / Circunstância provável *</Label>
                    <Select
                      value={form.circObito}
                      onValueChange={(v) => updateField('circObito', (v ?? '') as CircunstanciaObito)}
                    >
                      <SelectTrigger id="campo-48" className="h-9 w-full">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Acidente</SelectItem>
                        <SelectItem value="2">2 — Suicídio</SelectItem>
                        <SelectItem value="3">3 — Homicídio</SelectItem>
                        <SelectItem value="4">4 — Outros</SelectItem>
                        <SelectItem value="9">9 — Ignorado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-49">[49] Acidente de trabalho?</Label>
                    <Select
                      value={form.acidenteTrabalho}
                      onValueChange={(v) => updateField('acidenteTrabalho', (v ?? '') as SimNaoIgnorado)}
                    >
                      <SelectTrigger id="campo-49" className="h-9 w-full">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Sim</SelectItem>
                        <SelectItem value="2">2 — Não</SelectItem>
                        <SelectItem value="9">9 — Ignorado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-50">[50] Fonte da informação</Label>
                    <Select
                      value={form.fonteInfo}
                      onValueChange={(v) => updateField('fonteInfo', (v ?? '') as FonteInfo)}
                    >
                      <SelectTrigger id="campo-50" className="h-9 w-full">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Ocorrência policial</SelectItem>
                        <SelectItem value="2">2 — Hospital</SelectItem>
                        <SelectItem value="3">3 — Família</SelectItem>
                        <SelectItem value="4">4 — Outra</SelectItem>
                        <SelectItem value="9">9 — Ignorado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-51-local">[51] Tipo de local do evento</Label>
                    <Select
                      value={form.localAcidente}
                      onValueChange={(v) => updateField('localAcidente', (v ?? '') as LocalAcidente)}
                    >
                      <SelectTrigger id="campo-51-local" className="h-9 w-full">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Via pública</SelectItem>
                        <SelectItem value="2">2 — Endereço de residência</SelectItem>
                        <SelectItem value="3">3 — Outro domicílio</SelectItem>
                        <SelectItem value="4">4 — Estabelecimento comercial</SelectItem>
                        <SelectItem value="5">5 — Outros</SelectItem>
                        <SelectItem value="9">9 — Ignorado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="campo-51-desc">[51] Descrição sumária do evento</Label>
                    <Textarea
                      id="campo-51-desc"
                      rows={2}
                      value={form.descricaoSumaria}
                      onChange={(e) => updateField('descricaoSumaria', e.target.value)}
                      placeholder="Ex.: Colisão motocicleta x automóvel em via urbana..."
                    />
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Sticky Quality Panel */}
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <Card>
              <CardHeader>
                <div className="flex items-baseline justify-between gap-2">
                  <CardTitle>Qualidade da Ficha</CardTitle>
                  <Badge variant={summary.score >= 85 ? 'default' : summary.score >= 60 ? 'secondary' : 'destructive'}>
                    {summary.score}/100
                  </Badge>
                </div>
                <Progress value={summary.score} className="pt-2" />
              </CardHeader>

              <CardContent className="space-y-4">
                <Card size="sm" className="bg-muted/40">
                  <CardContent className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      Causa básica provável (CAUSABAS)
                    </p>
                    {summary.underlyingCause.cid || summary.underlyingCause.descricao ? (
                      <p className="text-sm font-semibold">
                        {summary.underlyingCause.cid && (
                          <span className="mr-1.5 font-mono">{summary.underlyingCause.cid}</span>
                        )}
                        <span className="font-normal text-muted-foreground">
                          {summary.underlyingCause.descricao}
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Preencha ao menos a linha (a) da Parte I.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <div className="space-y-2.5">
                  {summary.errors.map((issue) => (
                    <Alert key={issue.id} variant="destructive">
                      <AlertCircle />
                      <AlertTitle>{issue.title}</AlertTitle>
                      <AlertDescription className="text-xs">
                        <p>{issue.message}</p>
                        {issue.suggestion && <p className="mt-1 font-medium">{issue.suggestion}</p>}
                      </AlertDescription>
                    </Alert>
                  ))}

                  {summary.warnings.map((issue) => (
                    <Alert key={issue.id}>
                      <AlertTriangle />
                      <AlertTitle>{issue.title}</AlertTitle>
                      <AlertDescription className="text-xs">
                        <p>{issue.message}</p>
                        {issue.suggestion && (
                          <p className="mt-1 font-medium text-foreground">{issue.suggestion}</p>
                        )}
                      </AlertDescription>
                    </Alert>
                  ))}

                  {summary.infos.map((issue) => (
                    <Alert key={issue.id}>
                      {issue.id === 'clean-chain' ? <CheckCircle2 /> : <Info />}
                      <AlertTitle>{issue.title}</AlertTitle>
                      <AlertDescription className="text-xs">{issue.message}</AlertDescription>
                    </Alert>
                  ))}
                </div>
              </CardContent>

              <CardFooter className="flex flex-col gap-2">
                <Button type="button" className="w-full" onClick={() => window.print()}>
                  <Printer className="size-4" />
                  Imprimir Espelho DO / PDF
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => downloadSimJson(form, summary.score)}
                >
                  <Download className="size-4" />
                  Exportar JSON (Schema SIM)
                </Button>
              </CardFooter>
            </Card>
          </aside>
        </main>

        {/* Footer */}
        <footer className="mt-8">
          <Separator />
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-5 text-xs text-muted-foreground sm:px-6">
            <p>
              <strong className="text-foreground">Aviso legal e privacidade (LGPD):</strong> o{' '}
              <strong className="text-foreground">DO-Assist</strong> é uma ferramenta aberta de apoio
              educacional, rascunho e validação determinística de preenchimento. Nenhum dado sai do
              navegador (sem backend, sem cookies, sem analytics).{' '}
              <strong className="text-foreground">
                Não substitui a Declaração de Óbito oficial numerada nem o SIM Web do Ministério da Saúde.
              </strong>
            </p>
            <p>
              Base normativa: Manual de Instruções da DO (MS, 2022), Curso de Capacitação em Codificação da Causa Básica — CID-10 (MS/SVSA, 2024), Protocolos de Codificações Especiais (MS), Resolução CFM nº 1.779/2005 e tabela oficial <code>CID10CSV.zip</code> (DATASUS) + atualização MS/SVSA 2019/COVID.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
