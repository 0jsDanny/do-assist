# DO-Assist · SIM / DATASUS

[![build](https://img.shields.io/github/actions/workflow/status/0jsDanny/do-assist/ci.yml?branch=main&label=build&style=flat)](https://github.com/0jsDanny/do-assist/actions/workflows/ci.yml)
[![pages](https://img.shields.io/github/actions/workflow/status/0jsDanny/do-assist/deploy-pages.yml?branch=main&label=pages&style=flat)](https://0jsdanny.github.io/do-assist/)
[![license](https://img.shields.io/badge/license-MIT-blue?style=flat)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat)](https://www.typescriptlang.org/)
[![CID-10](https://img.shields.io/badge/CID--10-DATASUS%20V2008-10B981?style=flat)](http://www2.datasus.gov.br/cid10/V2008/cid10.htm)
[![LGPD](https://img.shields.io/badge/LGPD-100%25%20client--side-059669?style=flat)](#privacidade-e-lgpd)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-v2.1%20adopted-ff69b4?style=flat)](CODE_OF_CONDUCT.md)

Assistente clínico **offline-first e 100% no navegador** para facilitar o preenchimento, a revisão de consistência e a conferência pré-transcrição da **Declaração de Óbito (DO / SIM — DATASUS)**.

**Demo ao vivo (GitHub Pages):** https://0jsdanny.github.io/do-assist/

> [!IMPORTANT]
> **Aviso legal:** o **DO-Assist** é uma ferramenta aberta de apoio educacional, rascunho clínico e validação determinística. **Não substitui a Declaração de Óbito oficial numerada nem o SIM Web do Ministério da Saúde.**

---

## Por que este projeto existe

Preencher uma Declaração de Óbito corretamente durante o plantão é difícil — especialmente estruturar a cadeia causal do **Bloco V** (`a → b → c → d` + Parte II), evitar *garbage codes* e lembrar todas as regras condicionais (MIF, óbito fetal, causas externas).

O **DO-Assist** reduz essa carga cognitiva com:

- **Formulário adaptativo:** exibe automaticamente o **Bloco IV** (fetal / < 1 ano), os campos de **Mulher em Idade Fértil (10–49 anos)** e o **Bloco VII** (causas externas, inclusive ao selecionar CID `S/T/V/W/X/Y`).
- **Bloco V em dois modos sincronizados:** *Ordem DO (`a → d`)* e *Modo Guiado (cronológico: doença inicial → complicação → evento final)*.
- **Busca CID-10 oficial com vocabulário médico PT-BR:** **12.451 subcategorias** oficiais do DATASUS com expansão de siglas clínicas (`IAM`, `AVC`, `AVE`, `DPOC`, `TEP`, `ICC`, `HAS`, `DM2`, `ITU`, `PCR`, `SRAG`, `TCE`, `FAF`, etc.).
- **Validação determinística em tempo real:**
  - Incompatibilidade de sexo (`RESTRSEXO` oficial do DATASUS).
  - Restrição `CAUSAOBITO = N` na causa básica provável.
  - Detector de *garbage codes* (`I46.*`, `R09.2`, `J96.*`, `R57.*`, `R99`, `I50.*`, `A41.9`, `N17.9`, `C80`, `Y34`, `X59`, entre outros) com orientação clínica direta.
  - Lacunas na sequência causal da Parte I e pendências de blocos obrigatórios.
- **Saídas práticas para o hospital:**
  - **Espelho de Conferência imprimível / PDF** (`@media print`) pronto para transcrição.
  - **Exportação JSON** com os nomes oficiais de campo do dicionário do SIM (`TIPOBITO`, `DTOBITO`, `HORAOBITO`, `SEXO`, `IDADE`, `CODMUNOCOR`, `CODMUNRES`, `LINHAA`–`LINHAD`, `LINHAII`, `CAUSABAS`, etc.).

---

## Embasamento normativo e clínico

As regras de validação e os dicionários do **DO-Assist** seguem os documentos oficiais do Ministério da Saúde e do CFM:

- **Manual de Instruções para Preenchimento da Declaração de Óbito** (MS/SVS, 2022) — campos oficiais 31–36 (Bloco IV), 37 (MIF unificado), 38 (assistência médica), 39 (necrópsia), 40 (Bloco V) e 48–51 (Bloco VII).
- **Curso de Capacitação em Codificação da Causa Básica do Óbito — CID-10** (MS/SVSA, 2024) — *Apêndice A* (termos incompletos que exigem esclarecimento) e *Apêndice C* (siglas médicas brasileiras).
- **Protocolos de Codificações Especiais em Mortalidade** (MS/SVS) — *Anexo 1* (códigos de presunção de óbito materno em mulheres de 10–49 anos).
- **Lista de códigos novos e/ou com alteração na descrição — CID-10 versão 2019** (MS/SVSA) — incluindo `A97.0–A97.9` (substituindo `A90`/`A91`), `A92.5` (Zika), `O14.2` (HELLP), `O96.*`, `O97.*`, `O98.7`, `B48.5` e `U07.1`/`U07.2` (COVID-19).
- **Resolução CFM nº 1.779/2005** — árvore de decisão sobre quem deve emitir a DO e critérios para óbito fetal (≥ 20 semanas, ≥ 500 g ou ≥ 25 cm).

---

## Sobre a fonte CID-10 (por que não usamos `cid10.htm` como API)

O endereço [`http://www2.datasus.gov.br/cid10/V2008/cid10.htm`](http://www2.datasus.gov.br/cid10/V2008/cid10.htm) é uma **página HTML estática** (não uma API REST JSON) e é servida em **HTTP**, o que é bloqueado por navegadores modernos (*Mixed Content* + ausência de CORS) quando o app roda em HTTPS no GitHub Pages.

A fonte estruturada oficial é o pacote **`CID10CSV.zip`** publicado pelo próprio DATASUS no mesmo portal:

```text
http://www2.datasus.gov.br/cid10/V2008/downloads/CID10CSV.zip
```

O script [`scripts/build_cid10_dataset.py`](scripts/build_cid10_dataset.py) (apenas biblioteca padrão do Python 3) baixa esse arquivo oficial em *build-time*, lê `CID-10-SUBCATEGORIAS.CSV` (ISO-8859-1) e gera [`public/data/cid10.json`](public/data/cid10.json) — carregado offline pelo app com zero latência e zero dependência de servidor externo.

Para municípios (`CODMUNOCOR` / `CODMUNRES`), o app consulta opcionalmente a **API pública de Localidades do IBGE** (HTTPS + CORS aberto), com fallback gracioso para digitação livre se estiver offline.

---

## Privacidade e LGPD

- **100% client-side:** nenhum dado clínico ou pessoal sai do navegador.
- **Zero backend, zero banco remoto, zero analytics, zero cookies.**
- Botão **"Limpar Ficha"** para uso seguro em computadores compartilhados de plantão.

---

## Como rodar localmente

```bash
git clone https://github.com/0jsDanny/do-assist.git
cd do-assist
npm install
npm run dev
```

### Comandos úteis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite |
| `npm test` | Executa a suíte de testes unitários com Vitest |
| `npm run build` | Checa tipos TypeScript e gera o build de produção em `dist/` |
| `npm run data:cid10` | Regenera `public/data/cid10.json` a partir do `CID10CSV.zip` oficial do DATASUS |

---

## Roadmap

- [ ] Motor semântico opcional client-side (embeddings leves em WebAssembly / ONNX) para descrições clínicas livres complexas.
- [ ] Suporte à API oficial **CID-11 (OMS)** via build/proxy opcional.
- [ ] Service Worker (PWA) para uso offline completo sem internet no hospital.

---

## Licença

Distribuído sob a licença **MIT**. Veja [LICENSE](LICENSE).
