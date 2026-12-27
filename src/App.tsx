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
  CidDataset,
  CidEntry,
  DoFormState,
  PartILineKey,
  PerfilUsuario,
} from '@/types/sim';
import { buildCidIndex, type IndexedCidEntry } from '@/lib/cidSearch';
import { validateDoForm } from '@/lib/simRules';
import { downloadSimJson, toLocalIsoDate } from '@/lib/simExport';
import { createExampleForm, createInitialForm, isDisposable } from '@/lib/forms';
import { fromChronological, toChronological } from '@/lib/causalChain';
import {
  CAMPO37_OPTIONS,
  CIRCUNSTANCIA_OPTIONS,
  FONTE_OPTIONS,
  IDADE_UNIDADE_OPTIONS,
  LOCAL_ACIDENTE_OPTIONS,
  LOCAL_OCORRENCIA_OPTIONS,
  MORTE_PARTO_OPTIONS,
  SEXO_OPTIONS,
  SIM_NAO_OPTIONS,
  TIPO_GRAVIDEZ_OPTIONS,
  TIPO_OBITO_OPTIONS,
  TIPO_PARTO_OPTIONS,
  UF_OPTIONS,
} from '@/lib/options';
import { fetchMunicipiosByUf, type IbgeMunicipio } from '@/lib/ibge';
import { CidAutocomplete } from '@/components/CidAutocomplete';
import { ConfirmDiscardDialog } from '@/components/ConfirmDiscardDialog';
import { ModeToggle } from '@/components/mode-toggle';
import { MunicipioCombobox } from '@/components/MunicipioCombobox';
import { OptionSelect } from '@/components/OptionSelect';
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
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

const DIRECT_LINE_META: Array<{ key: PartILineKey; label: string; sublabel: string }> = [
  { key: 'a', label: 'Linha (a)', sublabel: 'Causa terminal (imediata)' },
  { key: 'b', label: 'Linha (b)', sublabel: 'Devido a (consequência de)' },
  { key: 'c', label: 'Linha (c)', sublabel: 'Devido a (consequência de)' },
  { key: 'd', label: 'Linha (d)', sublabel: 'Devido a (causa básica inicial)' },
];

const GUIDED_QUESTIONS = [
  '1. O que iniciou o quadro?',
  '2. O que isso provocou?',
  '3. E depois?',
  '4. Qual foi o evento final?',
];

/** Municipalities of `uf`; empty while loading or offline, never another UF's list. */
function useMunicipios(uf: string): IbgeMunicipio[] {
  const [loaded, setLoaded] = useState<{ uf: string; list: IbgeMunicipio[] }>({ uf: '', list: [] });

  useEffect(() => {
    let active = true;
    fetchMunicipiosByUf(uf).then((list) => {
      if (active && list) setLoaded({ uf, list });
    });
    return () => {
      active = false;
    };
  }, [uf]);

  return loaded.uf === uf ? loaded.list : [];
}

export default function App() {
  const [form, setForm] = useState<DoFormState>(createInitialForm);
  const [mode, setMode] = useState<'direto' | 'guiado'>('direto');
  const [cidDataset, setCidDataset] = useState<CidDataset | null>(null);
  const [cidIndex, setCidIndex] = useState<IndexedCidEntry[]>([]);
  const [cidMap, setCidMap] = useState<Map<string, CidEntry>>(new Map());
  const [cidError, setCidError] = useState<string | null>(null);
  const munOcorList = useMunicipios(form.ufOcorrencia);
  const munResList = useMunicipios(form.ufResidencia);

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

  // `kind` outlives `open` so the dialog keeps its wording while it fades out.
  const [confirm, setConfirm] = useState<{ open: boolean; kind: 'limpar' | 'exemplo' }>({
    open: false,
    kind: 'limpar',
  });
  const hasUnsavedInput = !isDisposable(form);

  // Nothing is stored (LGPD), so ask the browser to confirm before a reload or tab close.
  useEffect(() => {
    if (!hasUnsavedInput) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsavedInput]);

  const replaceForm = (kind: 'limpar' | 'exemplo') => {
    setForm((prev) => (kind === 'limpar' ? createInitialForm() : createExampleForm(prev.perfilUsuario)));
    setConfirm({ open: false, kind });
  };
  const requestReplace = (kind: 'limpar' | 'exemplo') =>
    hasUnsavedInput ? setConfirm({ open: true, kind }) : replaceForm(kind);

  const summary = useMemo(() => validateDoForm(form, cidMap), [form, cidMap]);

  const updateField = <K extends keyof DoFormState>(key: K, val: DoFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  // Guided mode: the events told so far, oldest first, plus one blank slot for the next.
  const events = toChronological(form.parteI);
  const guidedSlots = events.length < 4 ? [...events, { cid: '', descricao: '', tempo: '' }] : events;

  const changeMode = (next: 'direto' | 'guiado') => {
    // Guided mode has no notion of blank lines in between, so close any gap on entry.
    if (next === 'guiado') {
      setForm((prev) => ({ ...prev, parteI: fromChronological(toChronological(prev.parteI)) }));
    }
    setMode(next);
  };

  return (
    <div className="min-h-screen bg-background text-foreground print:min-h-0">
      <PrintMirror form={form} summary={summary} />
      <ConfirmDiscardDialog
        open={confirm.open}
        title={confirm.kind === 'exemplo' ? 'Substituir a ficha pelo exemplo?' : 'Limpar a ficha?'}
        confirmLabel={confirm.kind === 'exemplo' ? 'Carregar exemplo' : 'Limpar ficha'}
        onCancel={() => setConfirm((prev) => ({ ...prev, open: false }))}
        onConfirm={() => replaceForm(confirm.kind)}
      />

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
                    ? `${cidDataset.count.toLocaleString('pt-BR')} subcategorias (${cidDataset.version})`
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
                onClick={() => requestReplace('exemplo')}
              >
                <Sparkles className="size-3.5" />
                Exemplo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => requestReplace('limpar')}
              >
                <RotateCcw className="size-3.5" />
                Limpar
              </Button>
              <Button type="button" size="sm" onClick={() => window.print()}>
                <Printer className="size-3.5" />
                Imprimir / PDF
              </Button>
              <ModeToggle />
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-5">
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
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="tipo-obito">Tipo de óbito</Label>
                  <OptionSelect
                    value={form.tipoObito}
                    options={TIPO_OBITO_OPTIONS}
                    onChange={(tipoObito) =>
                      // Age and DNV are disabled for fetal deaths, so a typed value could not be erased.
                      setForm((prev) => ({
                        ...prev,
                        tipoObito,
                        numeroDnv: tipoObito === 'fetal' ? '' : prev.numeroDnv,
                        idadeValor: tipoObito === 'fetal' ? '' : prev.idadeValor,
                      }))
                    }
                    id="tipo-obito"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="data-obito">Data do óbito *</Label>
                  <Input
                    id="data-obito"
                    type="date"
                    max={toLocalIsoDate()}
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
                  <OptionSelect
                    value={form.sexo}
                    options={SEXO_OPTIONS}
                    onChange={(v) => updateField('sexo', v)}
                    id="sexo"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="idade-valor">Idade</Label>
                  <div className="grid grid-cols-[minmax(0,1fr)_130px] gap-2">
                    <Input
                      id="idade-valor"
                      disabled={form.tipoObito === 'fetal'}
                      type="number"
                      min="0"
                      value={form.idadeValor}
                      onChange={(e) => updateField('idadeValor', e.target.value)}
                      placeholder={form.tipoObito === 'fetal' ? 'Não se aplica a óbito fetal' : 'Ex.: 68'}
                      className="h-9"
                    />
                    <OptionSelect
                      value={form.idadeUnidade}
                      options={IDADE_UNIDADE_OPTIONS}
                      onChange={(v) => updateField('idadeUnidade', v)}
                      aria-label="Unidade da idade"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="local-ocor">Local de ocorrência</Label>
                  <OptionSelect
                    value={form.localOcorrencia}
                    options={LOCAL_OCORRENCIA_OPTIONS}
                    onChange={(v) => updateField('localOcorrencia', v)}
                    id="local-ocor"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="mun-ocor">UF e Município de ocorrência *</Label>
                  <div className="flex gap-2">
                    <OptionSelect
                      value={form.ufOcorrencia}
                      options={UF_OPTIONS}
                      onChange={(v) =>
                        setForm((prev) =>
                          v === prev.ufOcorrencia ? prev : { ...prev, ufOcorrencia: v, municipioOcorrencia: '', codMunOcorrencia: '' },
                        )
                      }
                      aria-label="UF de ocorrência"
                      className="w-20 shrink-0"
                    />
                    <MunicipioCombobox
                      id="mun-ocor"
                      value={form.municipioOcorrencia}
                      municipios={munOcorList}
                      placeholder="Ex.: Belém"
                      onSelect={(nome, id) =>
                        setForm((prev) => ({
                          ...prev,
                          municipioOcorrencia: nome,
                          codMunOcorrencia: id,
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
                    <Label htmlFor="mun-res">
                      {form.tipoObito === 'fetal'
                        ? 'UF e Município de residência (da mãe)'
                        : 'UF e Município de residência'}
                    </Label>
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
                    <OptionSelect
                      value={form.ufResidencia}
                      options={UF_OPTIONS}
                      onChange={(v) =>
                        setForm((prev) =>
                          v === prev.ufResidencia ? prev : { ...prev, ufResidencia: v, municipioResidencia: '', codMunResidencia: '' },
                        )
                      }
                      aria-label="UF de residência"
                      className="w-20 shrink-0"
                    />
                    <MunicipioCombobox
                      id="mun-res"
                      value={form.municipioResidencia}
                      municipios={munResList}
                      placeholder="Ex.: Ananindeua"
                      onSelect={(nome, id) =>
                        setForm((prev) => ({
                          ...prev,
                          municipioResidencia: nome,
                          codMunResidencia: id,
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
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="gest-sem">[31] Semanas de gestação</Label>
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        className="h-auto p-0 text-xs"
                        onClick={() => updateField('gestacaoSemanas', '99')}
                      >
                        Ignorado (99)
                      </Button>
                    </div>
                    <Input
                      id="gest-sem"
                      type="number"
                      min="1"
                      max="99"
                      value={form.gestacaoSemanas}
                      onChange={(e) => updateField('gestacaoSemanas', e.target.value)}
                      placeholder="Ex.: 38 (ou 99 se ignorado)"
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tipo-grav">[32] Tipo de gravidez</Label>
                    <OptionSelect
                      value={form.tipoGravidez}
                      options={TIPO_GRAVIDEZ_OPTIONS}
                      onChange={(v) => updateField('tipoGravidez', v)}
                      id="tipo-grav"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tipo-parto">[33] Tipo de parto</Label>
                    <OptionSelect
                      value={form.tipoParto}
                      options={TIPO_PARTO_OPTIONS}
                      onChange={(v) => updateField('tipoParto', v)}
                      id="tipo-parto"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="morte-parto">[34] Morte em relação ao parto</Label>
                    <OptionSelect
                      value={form.morteRelacaoParto}
                      options={MORTE_PARTO_OPTIONS}
                      onChange={(v) => updateField('morteRelacaoParto', v)}
                      id="morte-parto"
                    />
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

                <Tabs value={mode} onValueChange={(v) => changeMode(v as 'direto' | 'guiado')}>
                  <TabsList>
                    <TabsTrigger value="direto">Ordem DO (a → d)</TabsTrigger>
                    <TabsTrigger value="guiado">Modo Guiado</TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>

              <CardContent className="space-y-4">
                <Card size="sm" className="bg-muted/40">
                  <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {summary.adaptive.showMif && (
                      <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                        <Label htmlFor="campo-37">
                          [37] A morte ocorreu em relação à gestação? (MIF 10–49 anos) *
                        </Label>
                        <OptionSelect
                          value={form.campo37Mif}
                          options={CAMPO37_OPTIONS}
                          onChange={(v) => updateField('campo37Mif', v)}
                          id="campo-37"
                          className="bg-background"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="campo-38">[38] Assistência médica?</Label>
                      <OptionSelect
                        value={form.assistenciaMedica}
                        options={SIM_NAO_OPTIONS}
                        onChange={(v) => updateField('assistenciaMedica', v)}
                        id="campo-38"
                        className="bg-background"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="campo-39">[39] Confirmado por necrópsia?</Label>
                      <OptionSelect
                        value={form.necropsia}
                        options={SIM_NAO_OPTIONS}
                        onChange={(v) => updateField('necropsia', v)}
                        id="campo-39"
                        className="bg-background"
                      />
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
                        <TabsList className="w-full" aria-label="Natureza do óbito">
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
                  {mode === 'direto'
                    ? DIRECT_LINE_META.map((meta) => (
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
                      ))
                    : guidedSlots.map((slot, idx) => {
                        const line = idx < events.length ? DIRECT_LINE_META[events.length - 1 - idx].key : null;
                        return (
                          <CidAutocomplete
                            key={`guided-${idx}`}
                            id={`parte-i-guiado-${idx}`}
                            label={GUIDED_QUESTIONS[idx]}
                            sublabel={line ? `Vai para a linha (${line})` : 'Deixe em branco se não houver'}
                            value={slot}
                            onChange={(next) =>
                              setForm((prev) => {
                                const chain = toChronological(prev.parteI);
                                chain[idx] = next;
                                return { ...prev, parteI: fromChronological(chain) };
                              })
                            }
                            index={cidIndex}
                            sexo={form.sexo}
                            isUnderlying={line !== null && summary.underlyingCause.line === line}
                          />
                        );
                      })}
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
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-48">[48] Tipo / Circunstância provável *</Label>
                    <OptionSelect
                      value={form.circObito}
                      options={CIRCUNSTANCIA_OPTIONS}
                      onChange={(v) => updateField('circObito', v)}
                      id="campo-48"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-49">[49] Acidente de trabalho?</Label>
                    <OptionSelect
                      value={form.acidenteTrabalho}
                      options={SIM_NAO_OPTIONS}
                      onChange={(v) => updateField('acidenteTrabalho', v)}
                      id="campo-49"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-50">[50] Fonte da informação</Label>
                    <OptionSelect
                      value={form.fonteInfo}
                      options={FONTE_OPTIONS}
                      onChange={(v) => updateField('fonteInfo', v)}
                      id="campo-50"
                    />
                  </div>
                  {form.fonteInfo === '1' && (
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="campo-50-bo">[50] Nº da ocorrência policial</Label>
                      <Input
                        id="campo-50-bo"
                        type="text"
                        value={form.numeroOcorrenciaPolicial}
                        onChange={(e) => updateField('numeroOcorrenciaPolicial', e.target.value)}
                        placeholder="Ex.: 2026/001234-5"
                        className="h-9"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="campo-51-local">[51] Tipo de local do evento</Label>
                    <OptionSelect
                      value={form.localAcidente}
                      options={LOCAL_ACIDENTE_OPTIONS}
                      onChange={(v) => updateField('localAcidente', v)}
                      id="campo-51-local"
                    />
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
          <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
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
