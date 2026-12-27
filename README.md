# DO-Assist · SIM / DATASUS

[![build](https://img.shields.io/github/actions/workflow/status/0jsDanny/do-assist/ci.yml?branch=main&label=build&style=flat)](https://github.com/0jsDanny/do-assist/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue?style=flat)](LICENSE)

Assistente para preencher e revisar a **Declaração de Óbito (DO / SIM — DATASUS)** antes da transcrição. Roda inteiramente no navegador.

**Demonstração:** https://0jsdanny.github.io/do-assist/

> [!IMPORTANT]
> O DO-Assist é uma ferramenta de apoio educacional e de rascunho. **Não substitui a Declaração de Óbito oficial numerada nem o SIM Web do Ministério da Saúde.**

## O que faz

- **Formulário adaptativo:** abre o Bloco IV (óbito fetal ou menor de 1 ano), o Campo 37 (mulher de 10 a 49 anos) e o Bloco VII (causas externas) quando se aplicam.
- **Bloco V em dois modos:** na ordem da DO (`a → d`) ou guiado, em ordem cronológica.
- **Perfis Médico e Codificador:** no perfil Médico, o espelho impresso deixa a coluna CID para o codificador.
- **Busca CID-10 em português**, com siglas clínicas como `IAM`, `AVC`, `DPOC` e `TEP`.
- **Alertas durante o preenchimento:** campos obrigatórios, código incompatível com o sexo, data ou idade fora dos limites, causa básica mal definida ou inadequada, incoerências na cadeia causal e códigos excluídos na CID-10 2019.
- **Saídas:** espelho de conferência para impressão ou PDF e arquivo JSON com nomes de campo do SIM. Os blocos `META_ASSIST` e `INTERVALOS` e o campo opcional `OCORRENCIA_POLICIAL` do JSON são do próprio aplicativo.

## Campos omitidos propositalmente

O formulário oficial da DO (Manual MS/SVS, 2022) tem 59 campos. Parte deles não entra aqui:

- **Por privacidade (LGPD):** ficam fora todos os campos que identificam pessoas ou endereços completos — `3` (Cartão SUS), `4` (naturalidade), `5–8` (nome, filiação e data de nascimento), `15–17` e `22–24` (logradouro, CEP e bairro), `41–42` e `44–47` (identificação, contato e assinatura do médico), `52` (endereço do acidente ou violência) e os Blocos `VIII` e `IX` (Cartório e localidade sem médico).
- **Fora do escopo deste rascunho clínico:** `11–14` (raça/cor, situação conjugal, escolaridade e ocupação habitual), `21` (estabelecimento/CNES), `27–30` (dados da mãe no Bloco IV) e `43` (condição do médico atestante).

## Limitações

- **A causa básica é uma estimativa.** O app aponta a última linha preenchida da Parte I e não aplica todas as regras de seleção da OMS. Confirme com um codificador antes de usar o `CAUSABAS`.
- **Não há integração com o SIM.** O espelho e o JSON servem para conferência e transcrição.
- **A primeira visita precisa de internet.** Depois disso o app abre sem conexão. Quando há versão nova, ele avisa e só atualiza se você pedir.
- **Municípios vêm da API do IBGE.** Sem conexão, só há lista das UFs carregadas em uma visita anterior; nas demais, o nome é digitado à mão e o código do município fica em branco.
- **Nada é salvo.** Recarregar ou fechar a página descarta o preenchimento.
- **Somente CID-10.** A CID-11 não é suportada.

## Privacidade

O que você preenche não sai do navegador. Não há servidor próprio, cookies nem *analytics*. A única consulta externa é à API de Localidades do IBGE, que recebe apenas a sigla da UF. Para funcionar sem internet, o navegador guarda os arquivos do app e as listas de municípios, nunca o que você preenche.

O PDF e o JSON gerados contêm dados de saúde: guarde e descarte conforme a LGPD. Em computador compartilhado, use **Limpar** ao terminar.

## Como rodar localmente

Requer Node.js 22 ou superior.

```bash
git clone https://github.com/0jsDanny/do-assist.git
cd do-assist
npm install
npm run dev
```

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes unitários |
| `npm run build` | Checagem de tipos e build de produção em `dist/` |
| `npm run data:cid10` | Regenera a tabela CID-10 (requer Python 3 e internet) |

## Dados e referências

A tabela [`public/data/cid10.json`](public/data/cid10.json) é gerada por [`scripts/build_cid10_dataset.py`](scripts/build_cid10_dataset.py) a partir do [`CID10CSV.zip`](http://www2.datasus.gov.br/cid10/V2008/downloads/CID10CSV.zip) do DATASUS (versão 2008), com as atualizações oficiais de 2019 e da COVID-19.

As regras de validação se baseiam em:

- Manual de Instruções para Preenchimento da Declaração de Óbito (MS/SVS, 2022)
- Curso de Capacitação em Codificação da Causa Básica do Óbito — CID-10 (MS/SVSA, 2024)
- Protocolos de Codificações Especiais em Mortalidade (MS/SVS)
- Lista de códigos novos e/ou com alteração na descrição — CID-10 versão 2019 (MS/SVSA)
- Resolução CFM nº 1.779/2005

## Roadmap

- [ ] CID-11, quando o Ministério da Saúde a adotar na Declaração de Óbito.

## Contribuir

Veja o [guia de contribuição](CONTRIBUTING.md), o [código de conduta](CODE_OF_CONDUCT.md), a [política de segurança](SECURITY.md) e o [histórico de mudanças](CHANGELOG.md).

## Licença

[MIT](LICENSE).
