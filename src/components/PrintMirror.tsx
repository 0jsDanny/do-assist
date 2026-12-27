import type { ReactNode } from 'react';
import type { DoFormState, ValidationSummary } from '@/types/sim';
import { formatSimIdade } from '@/lib/simExport';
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
} from '@/lib/options';
import { cn } from '@/lib/utils';

interface PrintMirrorProps {
  form: DoFormState;
  summary: ValidationSummary;
}

const label = (options: Record<string, string>, code: string) => options[code] || '—';

/** DD/MM/AAAA, as written on the paper form (the SIM's DDMMAAAA is only for the export). */
const formatDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '—');

// The printed sheet uses its own sizes and fixed greys: it must look the same in any theme.
function Block({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn('border border-neutral-600', className)}>
      <h2 className="break-after-avoid border-b border-neutral-600 bg-neutral-200 px-2 py-1 text-[8.5pt] font-bold tracking-wide uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Boxes on a 12-column grid. The -1px margins put the outer box rules on top of the block border. */
function Fields({ children }: { children: ReactNode }) {
  return <dl className="-mt-px -ml-px grid break-inside-avoid grid-cols-12">{children}</dl>;
}

function Field({
  no,
  name,
  className,
  children,
}: {
  no?: string;
  name: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('border-t border-l border-neutral-400 px-2 py-1', className)}>
      <dt className="text-[7pt] tracking-wide text-neutral-600 uppercase">
        {no && <span className="font-bold text-black">{no} </span>}
        {name}
      </dt>
      <dd className="text-[10.5pt] leading-snug font-medium">{children}</dd>
    </div>
  );
}

const CELL = 'border border-neutral-400 px-2 py-1.5 align-middle';
const HEAD = 'border border-neutral-400 px-2 py-1 text-left text-[7pt] font-bold tracking-wide uppercase';

export function PrintMirror({ form, summary }: PrintMirrorProps) {
  const isMedico = form.perfilUsuario === 'medico';
  const isFetal = form.tipoObito === 'fetal';

  const ageCode = formatSimIdade(form.idadeValor, form.idadeUnidade);
  const age = isFetal
    ? 'Não se aplica'
    : form.idadeValor
      ? `${form.idadeValor} ${IDADE_UNIDADE_OPTIONS[form.idadeUnidade].toLowerCase()}`
      : '—';

  // Codes are the coder's business; the physician writes names only (Manual MS 2022, p. 42).
  const city = (name: string, uf: string, ibge: string) => (
    <>
      {name || '—'}/{uf || '—'}
      {!isMedico && ibge && (
        <span className="ml-1.5 text-[7pt] font-normal text-neutral-600">IBGE {ibge}</span>
      )}
    </>
  );

  const partTwo = form.parteII.length > 0 ? form.parteII : [{ cid: '', descricao: '', tempo: '' }];
  const issues = [
    ...summary.errors.map((issue) => ({ ...issue, tag: 'Pendência' })),
    ...summary.warnings.map((issue) => ({ ...issue, tag: 'Alerta' })),
  ];

  return (
    // Padding replaces the @page margin, so the browser adds no header or footer of its own.
    <div className="print-only space-y-[3mm] box-decoration-clone px-[12mm] py-[10mm] text-black [print-color-adjust:exact]">
      <header className="flex items-end justify-between gap-4 border-b-2 border-black pb-1.5">
        <div>
          <h1 className="text-[16pt] leading-tight font-bold">Rascunho — Declaração de Óbito (DO)</h1>
          <p className="text-[8.5pt] text-neutral-700">
            Espelho de conferência · Modelo DO (MS 2022) · {isMedico ? 'Modo Médico' : 'Modo Codificador'}
          </p>
        </div>
        <p className="text-[8.5pt] whitespace-nowrap">
          Qualidade da ficha: <strong>{summary.score}/100</strong>
        </p>
      </header>

      <p className="border border-neutral-600 px-2 py-1 text-center text-[7.5pt] font-bold uppercase">
        Rascunho de apoio clínico — não substitui a Declaração de Óbito oficial numerada ou o SIM Web do
        Ministério da Saúde.
      </p>

      <Block title="I — Identificação">
        <Fields>
          <Field no="1" name="Tipo de óbito" className="col-span-3">
            {TIPO_OBITO_OPTIONS[form.tipoObito]}
          </Field>
          <Field no="2" name="Data do óbito" className="col-span-3">
            {formatDate(form.dataObito)}
          </Field>
          <Field name="Hora" className="col-span-2">
            {form.horaObito || '—'}
          </Field>
          <Field no="9" name="Idade" className="col-span-2">
            {age}
            {!isMedico && !isFetal && ageCode && (
              <span className="ml-1.5 text-[7pt] font-normal text-neutral-600">SIM {ageCode}</span>
            )}
          </Field>
          <Field no="10" name="Sexo" className="col-span-2">
            {label(SEXO_OPTIONS, form.sexo)}
          </Field>
        </Fields>
      </Block>

      <Block title="II e III — Residência e ocorrência">
        <Fields>
          <Field no="18–19" name={isFetal ? 'Município de residência (da mãe)' : 'Município de residência'} className="col-span-4">
            {city(form.municipioResidencia, form.ufResidencia, form.codMunResidencia)}
          </Field>
          <Field no="20" name="Local de ocorrência" className="col-span-4">
            {label(LOCAL_OCORRENCIA_OPTIONS, form.localOcorrencia)}
          </Field>
          <Field no="25–26" name="Município de ocorrência" className="col-span-4">
            {city(form.municipioOcorrencia, form.ufOcorrencia, form.codMunOcorrencia)}
          </Field>
        </Fields>
      </Block>

      {summary.adaptive.showFetalInfant && (
        <Block title="IV — Fetal ou menor de 1 ano">
          <Fields>
            <Field no="31" name="Semanas de gestação" className="col-span-4">
              {form.gestacaoSemanas.trim() === '99' ? '99 — Ignorado' : form.gestacaoSemanas || '—'}
            </Field>
            <Field no="32" name="Tipo de gravidez" className="col-span-4">
              {label(TIPO_GRAVIDEZ_OPTIONS, form.tipoGravidez)}
            </Field>
            <Field no="33" name="Tipo de parto" className="col-span-4">
              {label(TIPO_PARTO_OPTIONS, form.tipoParto)}
            </Field>
            <Field no="34" name="Morte em relação ao parto" className="col-span-4">
              {label(MORTE_PARTO_OPTIONS, form.morteRelacaoParto)}
            </Field>
            <Field no="35" name="Peso ao nascer (g)" className="col-span-4">
              {form.pesoGramas || '—'}
            </Field>
            <Field no="36" name="Nº da DNV" className="col-span-4">
              {isFetal ? 'Não se aplica' : form.numeroDnv || '—'}
            </Field>
          </Fields>
        </Block>
      )}

      <Block title="V — Condições e causas do óbito">
        <Fields>
          {summary.adaptive.showMif && (
            <Field no="37" name="A morte ocorreu (mulher de 10 a 49 anos)" className="col-span-12">
              {label(CAMPO37_OPTIONS, form.campo37Mif)}
            </Field>
          )}
          <Field no="38" name="Recebeu assistência médica" className="col-span-6">
            {label(SIM_NAO_OPTIONS, form.assistenciaMedica)}
          </Field>
          <Field no="39" name="Necrópsia" className="col-span-6">
            {label(SIM_NAO_OPTIONS, form.necropsia)}
          </Field>
        </Fields>

        <table className="-ml-px w-[calc(100%+2px)] table-fixed border-collapse text-[11pt] leading-snug">
          <colgroup>
            <col className="w-[16mm]" />
            <col />
            <col className="w-[28mm]" />
            <col className="w-[28mm]" />
          </colgroup>
          <thead>
            <tr>
              <th className={HEAD}>Linha</th>
              <th className={HEAD}>40 · Parte I — doença ou condição que causou a morte</th>
              <th className={HEAD}>Tempo aprox.</th>
              <th className={HEAD}>{isMedico ? 'CID (codif.)' : 'CID-10'}</th>
            </tr>
          </thead>
          <tbody>
            {(['a', 'b', 'c', 'd'] as const).map((key) => {
              const line = form.parteI[key];
              return (
                <tr key={key} className="h-[14mm] break-inside-avoid">
                  <td className={CELL}>
                    <span className="font-bold">({key})</span>
                    {key !== 'a' && <span className="block text-[6.5pt] text-neutral-600">devido a</span>}
                  </td>
                  <td className={CELL}>{line.descricao}</td>
                  <td className={CELL}>{line.tempo}</td>
                  <td className={cn(CELL, 'font-mono font-bold')}>{isMedico ? '' : line.cid}</td>
                </tr>
              );
            })}
          </tbody>
          <tbody>
            <tr className="break-after-avoid">
              <th colSpan={4} className={cn(HEAD, 'bg-neutral-100')}>
                Parte II — outras condições significativas que contribuíram para a morte
              </th>
            </tr>
            {partTwo.map((item, i) => (
              <tr key={i} className="h-[11mm] break-inside-avoid">
                <td className={cn(CELL, 'font-bold')}>II</td>
                <td className={CELL}>{item.descricao}</td>
                <td className={CELL}>{item.tempo}</td>
                <td className={cn(CELL, 'font-mono font-bold')}>{isMedico ? '' : item.cid}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {isMedico ? (
          <p className="px-2 py-1 text-[7pt] text-neutral-600 italic">
            Na DO oficial o médico descreve apenas os termos clínicos; a coluna CID é do codificador do SIM
            (Manual MS 2022, p. 42).
          </p>
        ) : (
          <p className="break-inside-avoid px-2 py-1.5 text-[9.5pt]">
            <strong>Causa básica provável (CAUSABAS):</strong>{' '}
            <span className="font-mono font-bold">{summary.underlyingCause.cid || '—'}</span>{' '}
            {summary.underlyingCause.descricao && `— ${summary.underlyingCause.descricao}`}
          </p>
        )}
      </Block>

      {summary.adaptive.showExternalCauses && (
        <Block title="VII — Causas externas">
          <Fields>
            <Field no="48" name="Tipo" className="col-span-3">
              {label(CIRCUNSTANCIA_OPTIONS, form.circObito)}
            </Field>
            <Field no="49" name="Acidente de trabalho" className="col-span-3">
              {label(SIM_NAO_OPTIONS, form.acidenteTrabalho)}
            </Field>
            <Field no="50" name="Fonte da informação" className="col-span-3">
              {label(FONTE_OPTIONS, form.fonteInfo)}
              {form.fonteInfo === '1' && form.numeroOcorrenciaPolicial.trim() && (
                <span className="ml-1.5 text-[7pt] font-normal text-neutral-600">
                  (Nº {form.numeroOcorrenciaPolicial.trim()})
                </span>
              )}
            </Field>
            <Field no="51" name="Local do evento" className="col-span-3">
              {label(LOCAL_ACIDENTE_OPTIONS, form.localAcidente)}
            </Field>
            <Field no="51" name="Descrição sumária do evento" className="col-span-12 min-h-[14mm]">
              {form.descricaoSumaria}
            </Field>
          </Fields>
        </Block>
      )}

      {issues.length > 0 && (
        <Block title="Revisar antes de transcrever" className="break-inside-avoid">
          <ul className="divide-y divide-neutral-300 text-[8.5pt] leading-snug">
            {issues.map((issue) => (
              <li key={issue.id} className="break-inside-avoid px-2 py-1">
                <strong className="uppercase">{issue.tag}:</strong> <strong>{issue.title}.</strong> {issue.message}
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  );
}
