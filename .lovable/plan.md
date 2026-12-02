# Nite Call — Relatório noturno do Ouro (GC/COMEX)

## Objetivo
App que gera, toda noite, um relatório de preparação para o pregão do ouro futuro (GC) na COMEX: cenário, níveis-chave e plano de operação.

## O que o usuário verá
- **Página inicial (Nite Call de hoje)**: data, preço de fechamento do GC, variação, viés do dia (alta / baixa / neutro).
- **Níveis-chave**: máxima/mínima do dia anterior, pivôs (P, R1–R3, S1–S3), máxima/mínima da semana, níveis redondos.
- **Cenário do dia**: texto gerado por IA com contexto macro (dólar, juros, agenda econômica), cenário de alta e de baixa, com gatilhos de entrada, alvos e stops.
- **Agenda**: eventos econômicos relevantes do dia seguinte (inserção manual no início).
- **Histórico**: lista dos relatórios anteriores para consulta.
- Botão **"Gerar Nite Call"**: o usuário informa (ou confirma) OHLC do dia e gera o relatório.
- Visual escuro, estilo terminal de trading, com destaques em dourado.

## Fluxo
```text
Fechamento do dia -> usuário informa OHLC (ou busca automática) -> cálculo dos pivôs
-> IA escreve cenário e plano -> relatório salvo -> aparece na home e no histórico
```

## Detalhes técnicos
- Lovable Cloud: tabela `nite_calls` (data, open, high, low, close, pivôs, viés, texto do cenário, eventos).
- Cálculo de pivôs clássicos no código (testes unitários para as fórmulas).
- Texto do cenário via Lovable AI Gateway em função de servidor.
- Rotas: `/` (relatório mais recente), `/historico`, `/call/$data`.
- Dados de preço: primeira versão com entrada manual de OHLC; integração com fonte de cotações (ex.: API de mercado) fica como etapa opcional, pois exige chave.

## Ideias opcionais
- Busca automática de cotações do GC.
- Envio do relatório por e-mail ou Telegram toda noite.
- Gráfico de candles com os níveis desenhados.
