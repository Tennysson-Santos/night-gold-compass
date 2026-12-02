# Night Call — Relatório noturno do Ouro (GC/COMEX)

## Objetivo
App que gera, toda noite, um relatório de preparação para o pregão do ouro futuro (GC) na COMEX: cenário, níveis-chave e plano de operação.

## O que o usuário verá
- **Página inicial (Night Call de hoje)**: data, preço de fechamento do GC e variação.
- **Regime de mercado**: selo grande **RISK ON** ou **RISK OFF** (ou Neutro), com o motivo (ex.: VIX subindo + iene forte + AUD caindo = Risk Off).
- **Direção provável do ouro**: sinal **COMPRA**, **VENDA** ou **NEUTRO**, com grau de confiança (fraca / moderada / forte) e a explicação dos fatores a favor e contra.
- **Níveis-chave**: máxima/mínima do dia anterior, pivôs (P, R1–R3, S1–S3), máxima/mínima da semana, níveis redondos.
- **Cenário do dia**: texto gerado por IA com contexto macro (dólar, juros, agenda econômica), cenário de alta e de baixa, com gatilhos de entrada, alvos e stops.
- **Painel de correlações**: VIX, DXY, JPY/USD e AUD/USD com fechamento, variação do dia e leitura do impacto no ouro (ex.: DXY subindo = pressão de baixa; VIX subindo = busca por proteção; iene forte = aversão a risco; AUD acompanha commodities).
- **Macroeconomia**: juros dos EUA, inflação, postura do Fed e agenda do dia, resumidos em como afetam o ouro.
- **Agenda**: eventos econômicos relevantes do dia seguinte (inserção manual no início).
- **Histórico**: lista dos relatórios anteriores para consulta.
- Botão **"Gerar Night Call de hoje"** no topo da página: um clique e o app busca sozinho as cotações mais recentes de GC, VIX, DXY, JPY/USD e AUD/USD, calcula níveis, Risk On/Off e sinal de Compra/Venda, e escreve o relatório da noite.
- Se já existir relatório da noite, o botão vira **"Atualizar"** e substitui pelo mais recente.
- Foco na sessão noturna (Ásia/abertura do Globex): níveis e cenário pensados para operar à noite.
- Visual escuro, estilo terminal de trading, com destaques em dourado.

## Fluxo
```text
Toda noite: clique em Gerar -> busca automática das cotações -> cálculo dos pivôs
-> IA escreve cenário e plano -> relatório salvo -> aparece na home e no histórico
```

## Detalhes técnicos
- Lovable Cloud: tabela `nite_calls` (data, OHLC do GC, pivôs, valores de VIX/DXY/JPYUSD/AUDUSD, notas macro, viés, texto do cenário, eventos).
- Cálculo de pivôs clássicos no código (testes unitários para as fórmulas).
- Regime: Risk Off quando VIX sobe, JPY se fortalece e AUD cai; Risk On no oposto; Neutro quando sinais se dividem.
- Direção do ouro: pontuação a partir da direção de DXY, VIX, JPY e AUD somada ao regime e à posição do preço frente aos pivôs, gerando Compra/Venda/Neutro com confiança (com testes), entregue à IA junto com os níveis.
- Texto do cenário via Lovable AI Gateway em função de servidor.
- Rotas: `/` (relatório mais recente), `/historico`, `/call/$data`.
- Cotações buscadas no servidor de fonte pública de mercado (símbolos GC=F, ^VIX, DX-Y.NYB, JPY=X, AUDUSD=X), sem chave; se a busca falhar, aparece um formulário para digitar os valores manualmente.

## Ideias opcionais
- Geração automática em horário fixo toda noite, sem precisar clicar.
- Envio do relatório por e-mail ou Telegram toda noite.
- Gráfico de candles com os níveis desenhados.


Aviso no app: o relatório é análise, não recomendação de investimento.
