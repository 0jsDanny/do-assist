import type { DoFormState, ValidationSummary } from '../types/sim';
import { formatSimDate, formatSimIdade } from '../lib/simExport';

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
    <div className="print-only text-slate-900">
      <div className="mb-4 border-b-2 border-slate-900 pb-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Espelho de Conferência · Modelo DO (MS 2022) · {isMedico ? 'Modo Médico' : 'Modo Codificador'}
            </p>
            <h1 className="text-xl font-bold">Rascunho — Declaração de Óbito (DO)</h1>
          </div>
          <div className="text-right text-xs">
            <p className="font-semibold">Score de Qualidade: {summary.score}/100</p>
            <p className="text-slate-600">Gerado localmente · DO-Assist</p>
          </div>
        </div>
        <p className="mt-2 rounded border border-amber-500 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
          RASCUNHO DE APOIO CLÍNICO — NÃO SUBSTITUI A DECLARAÇÃO DE ÓBITO OFICIAL NUMERADA OU O SIM WEB DO MINISTÉRIO DA SAÚDE.
        </p>
      </div>

      <section className="mb-4 rounded border border-slate-400 p-3 text-xs">
        <h2 className="mb-2 border-b border-slate-300 pb-1 font-bold uppercase">
          Blocos I, II e III — Identificação, Residência e Ocorrência
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <div><strong>Tipo de óbito:</strong> {form.tipoObito === 'fetal' ? '1 - Fetal' : '2 - Não fetal'}</div>
          <div><strong>Data (DTOBITO):</strong> {formatSimDate(form.dataObito) || '—'}</div>
          <div><strong>Hora:</strong> {form.horaObito || '—'}</div>
          <div><strong>Sexo:</strong> {SEXO_LABEL[form.sexo] || '—'}</div>
          <div>
            <strong>Idade:</strong> {form.idadeValor ? `${form.idadeValor} ${form.idadeUnidade}` : '—'}{' '}
            {form.idadeValor && (
              <span className="font-mono text-slate-600">({formatSimIdade(form.idadeValor, form.idadeUnidade)})</span>
            )}
          </div>
          <div><strong>Local:</strong> {LOCAL_LABEL[form.localOcorrencia] || '—'}</div>
          <div className="col-span-2">
            <strong>Ocorrência:</strong> {form.municipioOcorrencia || '—'}/{form.ufOcorrencia || '—'}{' '}
            {form.codMunOcorrencia && <span className="font-mono text-slate-600">({form.codMunOcorrencia})</span>}
          </div>
          <div>
            <strong>Residência:</strong> {form.municipioResidencia || '—'}/{form.ufResidencia || '—'}
          </div>
        </div>
      </section>

      {summary.adaptive.showFetalInfant && (
        <section className="mb-4 rounded border border-slate-400 p-3 text-xs">
          <h2 className="mb-2 border-b border-slate-300 pb-1 font-bold uppercase">
            Bloco IV — Fetal ou Menor de 1 Ano
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <div><strong>[31] Semanas gest.:</strong> {form.gestacaoSemanas || '—'}</div>
            <div><strong>[32] Tipo gravidez:</strong> {form.tipoGravidez || '—'}</div>
            <div><strong>[33] Tipo parto:</strong> {form.tipoParto || '—'}</div>
            <div><strong>[34] Morte em rel. parto:</strong> {PARTO_REL_LABEL[form.morteRelacaoParto] || '—'}</div>
            <div><strong>[35] Peso ao nascer (g):</strong> {form.pesoGramas || '—'}</div>
            <div><strong>[36] Nº DNV:</strong> {form.tipoObito === 'fetal' ? 'N/A (fetal)' : form.numeroDnv || '—'}</div>
          </div>
        </section>
      )}

      <section className="mb-4 rounded border border-slate-400 p-3 text-xs">
        <h2 className="mb-2 border-b border-slate-300 pb-1 font-bold uppercase">
          Bloco V — Condições e Causas do Óbito
        </h2>

        <div className="mb-3 grid grid-cols-3 gap-2 rounded bg-slate-50 p-2">
          {summary.adaptive.showMif && (
            <div className="col-span-3">
              <strong>[37] A morte ocorreu (MIF 10–49):</strong> {CAMPO37_LABEL[form.campo37Mif] || '—'}
            </div>
          )}
          <div><strong>[38] Assistência médica:</strong> {SNI_LABEL[form.assistenciaMedica] || '—'}</div>
          <div><strong>[39] Necrópsia:</strong> {SNI_LABEL[form.necropsia] || '—'}</div>
        </div>

        <p className="mb-1.5 font-semibold">[40] Parte I — Cadeia causal</p>
        {isMedico && (
          <p className="mb-1.5 text-[10px] italic text-slate-600">
            Nota (Manual MS 2022, p. 42): na DO física oficial, o médico descreve apenas os termos clínicos; o campo CID-10 é exclusivo do codificador do SIM.
          </p>
        )}
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-100">
              <th className="w-12 p-1.5">Linha</th>
              <th className="p-1.5">Diagnóstico / Descrição</th>
              <th className="w-28 p-1.5">Tempo aprox.</th>
              <th className="w-24 p-1.5">{isMedico ? 'CID (codif.)' : 'CID-10'}</th>
            </tr>
          </thead>
          <tbody>
            {(['a', 'b', 'c', 'd'] as const).map((k) => {
              const line = form.parteI[k];
              return (
                <tr key={k} className="border-b border-slate-200">
                  <td className="p-1.5 font-bold">({k})</td>
                  <td className="p-1.5">{line.descricao || '—'}</td>
                  <td className="p-1.5">{line.tempo || '—'}</td>
                  <td className="p-1.5 font-mono text-slate-600">
                    {isMedico ? '________' : line.cid || '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <p className="mt-3 mb-1 font-semibold">[40] Parte II — Outras condições significativas</p>
        {form.parteII.length === 0 ? (
          <p className="text-slate-500">Nenhuma condição informada.</p>
        ) : (
          <ul className="list-disc pl-5">
            {form.parteII.map((item, i) => (
              <li key={i}>
                {item.descricao || '—'}
                {item.tempo ? ` (${item.tempo})` : ''}
                {!isMedico && item.cid ? <span className="ml-1 font-mono text-slate-600">[{item.cid}]</span> : null}
              </li>
            ))}
          </ul>
        )}

        {!isMedico && (
          <div className="mt-3 rounded border border-teal-700 bg-teal-50 p-2">
            <strong>Causa Básica provável (CAUSABAS):</strong>{' '}
            <span className="font-mono font-bold">{summary.underlyingCause.cid || '—'}</span>{' '}
            {summary.underlyingCause.descricao && `— ${summary.underlyingCause.descricao}`}
          </div>
        )}
      </section>

      {summary.adaptive.showExternalCauses && (
        <section className="mb-4 rounded border border-slate-400 p-3 text-xs">
          <h2 className="mb-2 border-b border-slate-300 pb-1 font-bold uppercase">
            Bloco VII — Causas Externas
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div><strong>[48] Tipo:</strong> {CIRC_LABEL[form.circObito] || '—'}</div>
            <div><strong>[49] Acidente de trabalho:</strong> {SNI_LABEL[form.acidenteTrabalho] || '—'}</div>
            <div><strong>[51] Local do evento:</strong> {LOCAL_ACID_LABEL[form.localAcidente] || '—'}</div>
            <div><strong>[50] Fonte:</strong> {form.fonteInfo || '—'}</div>
          </div>
          {form.descricaoSumaria && <p className="mt-1.5"><strong>[51] Descrição sumária:</strong> {form.descricaoSumaria}</p>}
        </section>
      )}

      {(summary.errors.length > 0 || summary.warnings.length > 0) && (
        <section className="rounded border border-slate-400 p-3 text-xs">
          <h2 className="mb-1.5 font-bold uppercase">Checklist de Revisão Pré-Transcrição</h2>
          <ul className="space-y-1">
            {summary.errors.map((e) => (
              <li key={e.id}><strong>[PENDÊNCIA]</strong> {e.title}: {e.message}</li>
            ))}
            {summary.warnings.map((w) => (
              <li key={w.id}><strong>[ALERTA]</strong> {w.title}: {w.message}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
