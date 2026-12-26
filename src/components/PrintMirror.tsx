import type { DoFormState, ValidationSummary } from '@/types/sim';
import { formatSimDate, formatSimIdade } from '@/lib/simExport';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface PrintMirrorProps {
  form: DoFormState;
  summary: ValidationSummary;
}

const SEXO_LABEL: Record<string, string> = {
  M: '1 - Masculino',
  F: '2 - Feminino',
  I: '0 - Ignorado',
};

const LOCAL_LABEL: Record<string, string> = {
  '1': '1 - Hospital',
  '2': '2 - Outro estab. saúde',
  '3': '3 - Domicílio',
  '4': '4 - Via pública',
  '5': '5 - Outros',
  '6': '6 - Aldeia indígena',
  '9': '9 - Ignorado',
};

const CAMPO37_LABEL: Record<string, string> = {
  '1': '1 - Na gravidez',
  '2': '2 - No parto',
  '3': '3 - No abortamento',
  '4': '4 - Até 42 dias após o término da gestação',
  '5': '5 - De 43 dias a 1 ano após o término da gestação',
  '8': '8 - Não ocorreu nesses períodos',
  '9': '9 - Ignorado',
};

const SNI_LABEL: Record<string, string> = {
  '1': '1 - Sim',
  '2': '2 - Não',
  '9': '9 - Ignorado',
};

const PARTO_REL_LABEL: Record<string, string> = {
  '1': '1 - Antes',
  '2': '2 - Durante',
  '3': '3 - Depois',
  '9': '9 - Ignorado',
};

const CIRC_LABEL: Record<string, string> = {
  '1': '1 - Acidente',
  '2': '2 - Suicídio',
  '3': '3 - Homicídio',
  '4': '4 - Outros',
  '9': '9 - Ignorado',
};

const LOCAL_ACID_LABEL: Record<string, string> = {
  '1': '1 - Via pública',
  '2': '2 - Endereço de residência',
  '3': '3 - Outro domicílio',
  '4': '4 - Estabelecimento comercial',
  '5': '5 - Outros',
  '9': '9 - Ignorado',
};

export function PrintMirror({ form, summary }: PrintMirrorProps) {
  const isMedico = form.perfilUsuario === 'medico';

  return (
    <div className="print-only space-y-4">
      <div className="space-y-2">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Espelho de Conferência · Modelo DO (MS 2022) · {isMedico ? 'Modo Médico' : 'Modo Codificador'}
            </p>
            <h1 className="text-xl font-bold">Rascunho — Declaração de Óbito (DO)</h1>
          </div>
          <Badge variant="outline">Score: {summary.score}/100</Badge>
        </div>
        <Alert>
          <AlertDescription className="text-xs font-medium">
            RASCUNHO DE APOIO CLÍNICO — NÃO SUBSTITUI A DECLARAÇÃO DE ÓBITO OFICIAL NUMERADA OU O SIM WEB DO MINISTÉRIO DA SAÚDE.
          </AlertDescription>
        </Alert>
      </div>

      <Separator />

      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-xs uppercase">
            Blocos I, II e III — Identificação, Residência e Ocorrência
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-2 text-xs">
          <div><strong>Tipo de óbito:</strong> {form.tipoObito === 'fetal' ? '1 - Fetal' : '2 - Não fetal'}</div>
          <div><strong>Data (DTOBITO):</strong> {formatSimDate(form.dataObito) || '—'}</div>
          <div><strong>Hora:</strong> {form.horaObito || '—'}</div>
          <div><strong>Sexo:</strong> {SEXO_LABEL[form.sexo] || '—'}</div>
          <div>
            <strong>Idade:</strong> {form.idadeValor ? `${form.idadeValor} ${form.idadeUnidade}` : '—'}{' '}
            {form.idadeValor && (
              <span className="font-mono text-muted-foreground">
                ({formatSimIdade(form.idadeValor, form.idadeUnidade)})
              </span>
            )}
          </div>
          <div><strong>Local:</strong> {LOCAL_LABEL[form.localOcorrencia] || '—'}</div>
          <div className="col-span-2">
            <strong>Ocorrência:</strong> {form.municipioOcorrencia || '—'}/{form.ufOcorrencia || '—'}{' '}
            {form.codMunOcorrencia && (
              <span className="font-mono text-muted-foreground">({form.codMunOcorrencia})</span>
            )}
          </div>
          <div>
            <strong>Residência:</strong> {form.municipioResidencia || '—'}/{form.ufResidencia || '—'}
          </div>
        </CardContent>
      </Card>

      {summary.adaptive.showFetalInfant && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-xs uppercase">Bloco IV — Fetal ou Menor de 1 Ano</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-2 text-xs">
            <div><strong>[31] Semanas gest.:</strong> {form.gestacaoSemanas || '—'}</div>
            <div><strong>[32] Tipo gravidez:</strong> {form.tipoGravidez || '—'}</div>
            <div><strong>[33] Tipo parto:</strong> {form.tipoParto || '—'}</div>
            <div><strong>[34] Morte em rel. parto:</strong> {PARTO_REL_LABEL[form.morteRelacaoParto] || '—'}</div>
            <div><strong>[35] Peso ao nascer (g):</strong> {form.pesoGramas || '—'}</div>
            <div><strong>[36] Nº DNV:</strong> {form.tipoObito === 'fetal' ? 'N/A (fetal)' : form.numeroDnv || '—'}</div>
          </CardContent>
        </Card>
      )}

      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-xs uppercase">Bloco V — Condições e Causas do Óbito</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            {summary.adaptive.showMif && (
              <div className="col-span-3">
                <strong>[37] A morte ocorreu (MIF 10–49):</strong> {CAMPO37_LABEL[form.campo37Mif] || '—'}
              </div>
            )}
            <div><strong>[38] Assistência médica:</strong> {SNI_LABEL[form.assistenciaMedica] || '—'}</div>
            <div><strong>[39] Necrópsia:</strong> {SNI_LABEL[form.necropsia] || '—'}</div>
          </div>

          <Separator />

          <p className="font-semibold">[40] Parte I — Cadeia causal</p>
          {isMedico && (
            <p className="text-[11px] italic text-muted-foreground">
              Nota (Manual MS 2022, p. 42): na DO física oficial, o médico descreve apenas os termos clínicos; o campo CID-10 é exclusivo do codificador do SIM.
            </p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">Linha</TableHead>
                <TableHead>Diagnóstico / Descrição</TableHead>
                <TableHead className="w-28">Tempo aprox.</TableHead>
                <TableHead className="w-24">{isMedico ? 'CID (codif.)' : 'CID-10'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(['a', 'b', 'c', 'd'] as const).map((k) => {
                const line = form.parteI[k];
                return (
                  <TableRow key={k}>
                    <TableCell className="font-bold">({k})</TableCell>
                    <TableCell>{line.descricao || '—'}</TableCell>
                    <TableCell>{line.tempo || '—'}</TableCell>
                    <TableCell className="font-mono text-muted-foreground">
                      {isMedico ? '________' : line.cid || '—'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <p className="font-semibold">[40] Parte II — Outras condições significativas</p>
          {form.parteII.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma condição informada.</p>
          ) : (
            <ul className="list-disc pl-5">
              {form.parteII.map((item, i) => (
                <li key={i}>
                  {item.descricao || '—'}
                  {item.tempo ? ` (${item.tempo})` : ''}
                  {!isMedico && item.cid ? (
                    <span className="ml-1 font-mono text-muted-foreground">[{item.cid}]</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          {!isMedico && (
            <Alert>
              <AlertDescription className="text-xs">
                <strong>Causa Básica provável (CAUSABAS):</strong>{' '}
                <span className="font-mono font-bold">{summary.underlyingCause.cid || '—'}</span>{' '}
                {summary.underlyingCause.descricao && `— ${summary.underlyingCause.descricao}`}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {summary.adaptive.showExternalCauses && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-xs uppercase">Bloco VII — Causas Externas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div><strong>[48] Tipo:</strong> {CIRC_LABEL[form.circObito] || '—'}</div>
              <div><strong>[49] Acidente de trabalho:</strong> {SNI_LABEL[form.acidenteTrabalho] || '—'}</div>
              <div><strong>[51] Local do evento:</strong> {LOCAL_ACID_LABEL[form.localAcidente] || '—'}</div>
              <div><strong>[50] Fonte:</strong> {form.fonteInfo || '—'}</div>
            </div>
            {form.descricaoSumaria && (
              <p><strong>[51] Descrição sumária:</strong> {form.descricaoSumaria}</p>
            )}
          </CardContent>
        </Card>
      )}

      {(summary.errors.length > 0 || summary.warnings.length > 0) && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-xs uppercase">Checklist de Revisão Pré-Transcrição</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-xs">
              {summary.errors.map((e) => (
                <li key={e.id}><strong>[PENDÊNCIA]</strong> {e.title}: {e.message}</li>
              ))}
              {summary.warnings.map((w) => (
                <li key={w.id}><strong>[ALERTA]</strong> {w.title}: {w.message}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
