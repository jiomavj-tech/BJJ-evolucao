## V5.1 — Treino personalizado, rascunho durável e dados por série

- Em **Meu plano → Meu treino personalizado → Montar meu treino**, selecione exercícios elegíveis, ordene e ajuste séries (até 12 movimentos distintos, 1–10 séries escolhidas); salve uma sequência reutilizável local. O perfil e as restrições são revalidados antes de iniciar. A sessão usa uma cópia da sequência, sem prescrever pesos.
- Durante a sessão física, duração editada, esforço opcional, observações, temporizador/configuração e detalhes válidos por série ficam no rascunho local (mesma chave de estado, sem gravação de histórico). Reabra pelo Meu plano; confirme o intervalo do relógio (zero para período não observado) antes de retomar. O timer volta pausado. Um encerramento abrupto pode perder o trecho desde o último checkpoint; nunca conta tempo fechado.
- Após confirmar séries, abra **Repetições, carga e tempo realizados (opcional)**. Registre somente reps realmente feitas, kg de carga externa total realmente usada e segundos medidos; não estime valor de elástico/peso corporal. Campos vazios não entram no registro. A remoção de série com dados requer confirmação; o histórico inclui somente os valores fornecidos. Confirme a revisão parcial e salve uma única vez.
- Uma falha na gravação final conserva o rascunho e não acrescenta histórico. Nenhuma sincronização ou envio externo. Rascunho ativo continua fora de backups deliberados; rotina e sessões salvas entram. Histórico anterior não é reescrito e a demonstração segue isolada.
- Próximos: múltiplos modelos e blocos nomeados, edição retroativa da medida por série, teste físico de som/pausa/reabertura no Android e iOS. Esta versão não é uma avaliação médica.

## V5.0 — Auditoria de sessão real, revisão e registros

- **Meu plano → Iniciar sessão → Séries por tempo**: escolha todos os movimentos elegíveis ou um exercício. A configuração estima apenas tempo; não pressupõe repetições, dose, peso ou execução. O timer deixa de incluir exercícios com material não confirmado, região marcada para evitar, cautela do perfil ou energia reduzida para exercícios não leves. A sessão original não é apagada nem reescrita. A retomada também verifica a lista atual.
- Após encerrar, confirme todos os intervalos realmente feitos ou abra **Conferir e confirmar somente parte**, escolha quantidades de cada movimento e confirme uma vez. Zero é não confirmado; uma confirmação não pode ser aplicada duas vezes. O histórico só recebe uma sessão quando você toca em **Salvar sessão**. A demonstração usa a mesma revisão, sem ler/gravar dados reais.
- Duração manual, esforço e observações sobrevivem ao voltar de uma ficha ou alterar descanso durante a mesma aba; são rascunho em memória (fechar/recarregar reinicia, salvo o checklist e o relógio já gravados). Esforço físico agora nasce em branco e é opcional na edição. Não se reinterpretam nem corrigem notas antigas automaticamente.
- Bibliotecas continuam com 74 exercícios. Cada ficha mostra as séries registradas nos últimos 30 dias; não é estimativa de força, qualidade ou carga. O relatório mensal separa esforço anotado no BJJ e preparo físico com número de notas/total, preservando ausência e histórico. Dose do exercício é rotulada como sugerida no histórico e CSV.
- Trilhas não oferecem avanço com região evitada ou energia 1–2 informada. O app não diagnostica, não prescreve reabilitação e não transforma os limites operacionais em risco clínico.
- Consulte a [auditoria V5.0](AUDITORIA-FLUXO-TREINO-V50.md) para casos de teste, critérios e próximos recursos.

## V4.9 — Treino em casa por equipamento confirmado

- Biblioteca ampliada de **39 para 74 exercícios** (+35); todas as fichas têm regiões musculares principais, complementares, finalidade, relação possível ao BJJ, orientação e variações/regressões. As novas fichas são textos originais com cartões de estudo, sem imagens de terceiros ou falsas demonstrações.
- Em **Ajustes → Meus equipamentos para treinar**, marque apenas material disponível e seguro: um peso de mão, par de halteres, elástico longo, mini band, ancoragem própria, barra fixa, cadeira, degrau, toalha, banco e máquinas individuais. Sem seleção, o plano oferece somente peso corporal/solo/parede sem acessórios. O par permite usar um dos pesos; a mini band não implica elástico longo; a faixa não implica a ancoragem.
- O agrupamento legado "barra e elásticos"/"academia" continua válido na leitura de dados anteriores, porém **não implica posse de equipamento específico** para novas sugestões. A seleção é explícita, e nada é apagado ou migrado automaticamente. Ao salvar o perfil, treinos futuros são recalculados; sessão já iniciada mantém seu conjunto original, inclusive IDs legados. O inventário entra no backup local JSON.
- Plano, treino por tempo, trilhas e trocas usam regras compartilhadas de equipamento, nível, cautela e (na preparação) exclusões das lesões registradas. Trocar variação no plano só altera uma proposta nesta aba; não registra atividade e mantém o padrão de movimento. Filtro da biblioteca por equipamento, "Somente meus equipamentos" e busca por músculo.
- O conteúdo é educativo para adultos, não define carga em kg, intensidade clínica, diagnóstico, reabilitação, promessa de performance no BJJ ou treino até a falha. A ancoragem deve seguir o fabricante; não usar móveis/maçanetas, acessórios improvisados ou elástico danificado. Se faltar equipamento de resistência de puxada, exercícios leves de controle não são equivalentes a remadas com carga.
- Fontes: [ACSM 2026, posição científica](https://pubmed.ncbi.nlm.nih.gov/41843416/), [NHS exercícios em casa](https://www.nhs.uk/live-well/exercise/strength-exercises/), [ACE biblioteca](https://www.acefitness.org/resources/everyone/exercise-library/equipment/), [THERABAND segurança](https://theraband.com/pages/care-safety), [Andreato et al. revisão sistemática de BJJ](https://pubmed.ncbi.nlm.nih.gov/28194734/), [competição simulada de BJJ](https://pubmed.ncbi.nlm.nih.gov/25559902/). Essas fontes fundamentam os princípios e são referência de consulta; não autorizam copiar imagens/textos nem provar o efeito de cada variação no tatame.
- Preservados os cronômetros V4.7, demonstração V4.8, histórico, IDs, fotos, plano de agenda e backups. Pacote segue offline com integridade.

## V4.8 — Demonstração interativa de treino

A página de dados fictícios agora reutiliza o mesmo componente visual, motor de intervalos e sinais do treino físico. É possível testar trabalho/descanso, avanço automático, pausa, confirmação e salvamento simulados. Tudo fica em memória e não toca perfil, diário, XP ou histórico; os cartões de evolução anteriores permanecem.

# BJJ Evolução — v3.2 (PWA)

Aplicativo gratuito para acompanhar a evolução no jiu-jitsu: técnicas, faixa, diário de treino e preparação física (calistenia e musculação). Funciona no celular Android pelo GitHub Pages, sem login: os dados ficam no aparelho. Código sob licença MIT.

App publicado: https://jiomavj-tech.github.io/BJJ-evolucao/

## Revisão v3.2 — 28/12/2026

- Página [Conheça por exemplo](https://jiomavj-tech.github.io/BJJ-evolucao/demonstracao.html) com uma semana 100% fictícia: 5 registros, 215 minutos, 2 de 4 horários vencidos vinculados, campos opcionais/zero, diário e relatório ilustrativos. Guia para começar de verdade. Não é plano recomendado, não cadastra/importe fixture nem lê/escreve perfil, diário, fotos, XP, localStorage ou IndexedDB.
- Atalho no compartilhamento público e no início quando não há histórico, link em Privacidade/Ajuda. Prévia social própria da demonstração, sem divulgar automaticamente. Página independente offline após preparo da PWA.
- Provas Chromium/WebKit pela entrada real, offline e reload, zero acesso a armazenamento e rede externa pela demonstração, 320/390px a 200% e axe. Capturas exclusivamente fictícias mobile/desktop como artefato de CI para futuro planejamento.

## Revisão v3.1 — 28/12/2026

- Ajustes: diagnóstico de armazenamento somente por ação explícita. Contagens e tamanho agregado dos blobs (sem abrir imagens), JSON salvo em UTF-8 e parte atual para backup, estimativa de base64 e aviso perto do limite existente de 80 MB. Leituras de erro/indisponibilidade mostram desconhecido, não zero. Não estima integridade de foto nem garante backup.
- Uso/quota do navegador identificados como origem compartilhada (outros apps no domínio), não espaço reservado ao BJJ. Persistência consultada sem solicitar permissão; sem limpeza, exportação, sincronização, rede ou gravação. Resultados só em memória da aba, formulário em edição preservado. Política de privacidade atualizada para esse controle.
- Testes zero, blob sintético, quota/erro, origin storage, cache/chave de outro app e formulário intactos, Chromium e WebKit persistente simulado, axe/reflow. Fluxo de backup e limites existentes não modificados.

## Revisão v3.0 — 28/12/2026

- Diário e confirmação rápida deixam tipo de aula, rolas e intensidade em branco quando não informados; contagens técnicas só são incluídas se preenchidas. Parceiros anotados não inferem quantidade de rolas. Zero explicitamente informado continua zero. Editar nota de treino legado não inventa kimono, rolas, intensidade ou zeros e conserva outros campos existentes.
- Estatísticas/tabela/gráficos e resumo mensal distinguem falta de medida de total 0 (n/total de aulas com campo preenchido); CSV exporta em branco quando não informado. Valores históricos presentes não são reclassificados, pois não é possível saber se antigos defaults representavam medição. Carga usa intensidade anotada e avisa quando há lacunas.
- Testes unitários e Chromium/WebKit: ausência, zero, edição legado, parceiro sem inferir rolas, tipo selecionado, CSV, relatório/cobertura e reload. Somente campos já opcionais na estrutura local, sem migração/schema novos.

## Revisão v2.9 — 28/12/2026

- Confirmar treino feito ou não feito grava resposta e diário em uma única operação local. Falha de quota, bloqueio ou concorrência conserva pendência e diário na aba; o formulário não some nem abre edição como se tivesse salvado. Outra gravação ou recarga não consolida a tentativa falha.
- Quando existe registro sem vínculo explícito na mesma data/modalidade, a tela distingue vincular registro existente de “Registrar outro”. Criar treino adicional exige confirmação específica; cancelar não altera dados. Não infere que é duplicado.
- Provas Chromium/WebKit com cancelamento, quota nos dois tipos de resposta, outro ajuste salvo, reload, confirmação bem-sucedida sem duplicação e aba concorrente. Chave, schema e fluxo geral de recuperação preservados.

## Revisão v2.8 — 28/12/2026

- Biblioteca ganha página educativa de regras e placar manual de treino. 12 perguntas originais, consulta de pontuação básica e aviso da transição de regras com vigência anunciada em 01/01/2027. Fontes oficiais CBJJ/IBJJF, verificação da diferença entre rótulo do site e PDF v7.0. Não incorpora material editorial oficial nem simula julgamento/arbitragem ou elegibilidade.
- Placar A/B informa apenas marcações manuais de pontos, vantagens e punições; desfazer/zerar, sem resultados oficiais calculados. Nenhuma gravação de diário, XP ou dados pessoais, funciona offline após instalação; navegação offline limitada estritamente às páginas HTML do manifesto verificado. Testes dos dois motores com acesso pela Biblioteca, 12 perguntas, reflow 200% e axe.
- CI com limite de duração de 20 minutos por job para não deixar instalação de dependências travada indefinidamente.

## Revisão v2.7 — 28/12/2026

- Identidade da instalação e prévia pública alinhada à marca B+ já presente na barra do app (substitui o ícone C+ herdado). Arte original vetorial, PNG RGB opaco de 180, 192 e 512 pixels; reserva de arte 1024 px fora do pacote offline. Mantidas todas as funções de jiu-jitsu, calistenia e musculação.
- Testes de dimensões, ausência de alfa, contraste, área segura da máscara, manifesto e carregamento offline em Chromium/WebKit com viewport móvel simulado. Não equivale à instalação física nem aprovação de loja; prévias de redes e ícones previamente instalados podem manter cache.

## Revisão v2.6 — 28/12/2026

- Busca local por técnicas aplicadas, sofridas e trabalhadas, aliases, parceiro, dificuldades e exercícios registrados (inclusive nomes de registros legados). Termos independentes de ordem/acentos, data exata e período, limpar filtros. Não consulta rede nem altera registros.
- Detalhes expansíveis e somente leitura no histórico: técnicas e cobertura explicitada (legado não significa zero), parceiros, dificuldades, séries planejadas/realizadas e tempo observado quando registrado. Campos ausentes não viram contagens inventadas.
- CSV geral e selecionado mantém colunas e acrescenta detalhes dos exercícios e dificuldades no fim; proteção contra fórmula continua. Provas sintéticas de busca, resultado e CSV, data, texto literal com marcação, reflow/axe e dados inalterados.

## Revisão v2.5 — 28/12/2026

- Abrir/cancelar o editor de novo plano não arquiva nem altera o plano anterior. O resumo anterior é arquivado somente após confirmar a substituição e gravar o novo plano. Substituição e encerramento preservam plano/resumos em memória se a gravação falhar; uma gravação posterior não consolida a perda. O editor continua disponível para tentar novamente.
- Testes com plano, diário e resumo legado fictícios: cancelamento do editor e da confirmação, falha de quota nas duas operações, outra gravação e recarga, sucesso sem resumo duplicado. Chave, schema e estrutura de arquivo anterior inalterados.

## Revisão v2.4 — 28/12/2026

- O plano separa a estimativa baseada em data/modalidade de confirmações verificadas por vínculo explícito. A estimativa anterior continua disponível, com rótulo inequívoco; um registro no diário não prova qual horário foi cumprido.
- Vínculo ausente, duplicado, ambíguo ou incompatível não conta como feito. Respostas inválidas/órfãs ficam para revisão, sem apagar automaticamente ao salvar ou restaurar. Vincule registro existente do diário após confirmação; não cria treino, XP nem novo evento na agenda. Remover resposta inválida não apaga diário. Relatórios arquivados de versões anteriores não são recalculados.
- Provas unitárias e de navegador de cancelamento, correção, registros preservados, madrugada, IDs duplicados e órfãos; WebKit e Chromium em contexto sintético, não iOS/Android físico.

## Revisão v2.3 — 28/12/2026

- Retenção de pacotes estáticos: ao ativar build integralmente verificado, mantém uma geração anterior própria também verificada; só remove gerações históricas mais antigas com marcador do mesmo escopo e todos hashes/MIME conferidos. Não toca cache legado sem marcador, incompleto/corrompido/ambíguo, cache alheio, fotos ou dados de treino.
- Prova Chromium com três builds, anterior preservado, geração antiga válida retirada, corrupta e sem marcador não retiradas, outro PWA intacto, cold-start e dados fictícios idênticos. Se não houver prova íntegra de atual e predecessora, não faz poda. Não garantir eliminação de todo espaço ou isolamento absoluto.

## Revisão v2.2 — 28/12/2026

- Sessão física registra somente tempo monotônico observado, com checkpoints periódicos enquanto a página está em execução e guardas de gravação existentes. Reabertura de sessão ativa, página oculta, relógio alterado ou intervalo longo exigem confirmar os segundos conhecidos (zero aceito), sem estimar automaticamente. Descanso de outra abertura não dispara alarme ou recomeça sozinho.
- Mantém chave/schema e campos anteriores (`elapsedMs`, `resumeAt`, `paused`), séries e histórico; a pausa real é distinta de intervalo pendente. Não há escrita automática em dados antigos ao abrir sessão pendente. Antes de reverter para uma versão antiga, conclua a sessão e faça backup; versão antiga pode calcular tempo civil de forma diferente. Backup ainda exclui sessão ativa por desenho.
- Provas sintéticas de reabertura, sessão antiga, cronômetro, quota/abortos de gravação e histórico, mais migrações cumulativas e WebKit persistente simulado. Não promete contagem/alertas com app oculto ou fechado.

## Revisão v2.1 — 28/12/2026

- Diário: guardar rascunho é uma escolha, sem autosave, registro de treino, XP, agenda ou sincronização. Uma cópia não criptografada por navegador, em chave separada, fora dos backups/CSV. Retomar/descartar exigem decisão; rascunho antigo permanece se o treino original mudou, outra aba gravou ou houve falha de armazenamento.
- Preserva campos incompletos, técnicas, parceiros ainda não adicionados, flag de cobertura de finalizações e anotações. Edições usam fingerprint do original, não duplicam o original. Rascunho anterior sem cobertura mantém desconhecido. Remover apenas cópia idêntica quando treino é confirmado e gravado; senão preservar e avisar. Reset de perfil/histórico mantém fotos e rascunho; controles separados para descartar.
- Prova sintética de quota, abas concorrentes, backup sem rascunho, edição alterada e restauração offline; sem dados reais. Não há garantia CAS atômica de duas abas simultâneas.

## Revisão v2.0 — 28/12/2026

- Cronômetros auxiliares do Diário (rounds BJJ e descanso de calistenia) passam a usar tempo monotônico observado. Saltos do relógio civil, intervalo longo, página oculta e troca de modo pausam sem presumir tempo perdido. Retomar exige ação explícita; som liberado pelo gesto quando o navegador permite.
- Descanso impede dupla marcação enquanto ativo, pode retomar, adicionar 15 s ou pular. Configuração de rounds mantém os valores durante a sessão; reinicie para alterar. Os timers auxiliares continuam em memória, não registram treino, XP ou agenda. Fechar/recarregar reinicia o timer. Cronômetro da sessão física persistida é fluxo separado e não foi alterado nesta versão.
- Testes puros de saltos, lacuna, fase e pausa; navegador com relógio e visibilidade simulados. Sem garantia de alerta quando em segundo plano.

## Revisão v1.9 — 28/12/2026

- Compartilhamento do endereço público, separado do backup: menu de compartilhamento do aparelho ou cópia manual do link. Cancelar não copia nem envia nada. Previews públicos com ícone e descrição, sem dados de usuários.
- Auditoria WebKit Linux com viewport iPhone 13 em contexto persistente: armazenamento local, foto IndexedDB, download de backup, cartões, ajuda e abertura offline. Não equivale a dispositivo iOS físico. A prova isolada em WebKit efêmero não conseguiu armazenar Blob, enquanto a persistente funcionou; mantivemos formato/chaves e informamos limitações. Veja [preparação de distribuição](PREPARACAO-LOJAS.md).

## Revisão v1.8 — 28/12/2026

- Comparação mensal privada: mês corrente até hoje versus dias equivalentes do anterior; meses fechados completos. Intervalos desiguais explícitos, sem projeções ou extrapolação.
- Sessões, dias com/sem registro, minutos, rolas, RPE e cobertura de medidas. Zero registrado distinto de ausência; dias sem registro não significam descanso. Relatório HTML local, sem nomes, parceiros, notas e identificadores, para imprimir/salvar por decisão do usuário.
- Nenhuma nova chave ou campo de armazenamento; históricos não mudam. Testes sintéticos incluindo mês vazio/futuro, ano bissexto e volume de 30 mil registros.

## Revisão v1.7 — 28/12/2026

- Reparo do pacote offline da mesma versão após outro aplicativo da origem apagar apenas CacheStorage. Cada arquivo estático é verificado por SHA-256 e tipo MIME, sem misturar versões. O worker só ativa conjunto completo e aguarda fechar abas antigas. Se a rede oferece outro pacote, não tenta mesclar; orienta reconectar e não limpar dados.
- Geração reproduzível e verificações em CI: `node scripts/generate-worker.mjs . sw.js` após modificar qualquer arquivo do shell; testes rejeitam divergência. Gerações antigas não são apagadas na ativação; reparo retira apenas próprias gerações marcadas com ausência comprovada após substituta íntegra. Espaço extra proporcional ao shell; sem garantir atomicidade de CacheStorage, proteção contra origem maliciosa ou queda elétrica física.
- Provas Chromium de purga por PWA irmão, erro de quota e interrupção simulados, conteúdo inválido, concorrência, migração entre versões e preservação de fotos/histórico sintéticos. Nada altera armazenamento do usuário intencionalmente. Não é teste de Android/iOS físico.

## Revisão v1.6 — 28/12/2026

- Diário: usuário distingue finalizações registradas integralmente (inclusive zero), parciais e registros antigos sem cobertura informada. Médias por rola usam somente amostras completas e rolas informadas; totais de fatos anotados não são descartados. Campo opcional mantém esquema 1 e edição de registro antigo sem seleção preserva ausência.
- Registros futuros importados permanecem no histórico, identificados, sem contar nos indicadores de ações realizadas até hoje. Faixa sem data não inventa tempo ou contagem desde graduação; perfil declarado permanece separado.
- A versão anterior pode não preservar a nova marcação se voltar a editar, por isso mantenha backup antes de regressão. Dados anteriores não são recategorizados automaticamente; teste de migração e importação é sintético.

## Revisão v1.5 — 28/12/2026

- Cartões offline de recuperação ativa de vocabulário: 53 fichas em português e 62 termos associados, 115 no total; fontes existentes, sem equivalência literal inventada.
- Filtros por categoria, direção e busca, resposta revelada sob escolha e marcações de memória da rodada. Sem mudar histórico, domínio, nota, XP, graduação ou gravar dados novos; sair/recarregar reinicia as marcações.

## Revisão v1.4 — 28/12/2026

- Página pública de [privacidade e ajuda](https://jiomavj-tech.github.io/BJJ-evolucao/privacidade.html) acessível também offline, com orientações de backup, dados locais e exclusão.
- Carregamento de referência RepDB apenas por ação explícita; aviso sobre IP e conexão, sem envio automático de registros.
- Orientação de instalação como web app no Safari iPhone/iPad e Chrome, sem alegar disponibilidade em loja.

## Revisão v1.3 — 28/12/2026

- Reflow em telas de 320/390 px com fonte simulada 200%, tabelas com rolagem local e foco visível acima da navegação fixa.
- Mapa de jogo respeita a preferência por movimento reduzido.
- Testes Chromium automatizados de reflow, foco e acessibilidade; não equivalem a certificação WCAG, VoiceOver/TalkBack ou Android/iOS físicos. Dados locais e chave de armazenamento preservados.

## Revisão v1.2 — 28/12/2026

- Diário BJJ: busca sem acentos (data, tema, técnica, parceiro e anotações), tipo de aula e paginação. Preserva o formulário enquanto filtra e carrega fotos em segundo plano.
- Graduação: referências gerais oficiais IBJJF 11/2026 e regra de contagem a partir do registro federativo; comparação pessoal não é elegibilidade. Links oficiais de regras por modalidade, idade e faixa.
- Ilustrações: retirados 49 JPGs históricos de licenciamento não confirmado após revisão da [fonte Free Exercise DB](https://github.com/yuhonas/free-exercise-db#license--attribution), que aplica Unlicense ao JSON, não às imagens. Substituídos por 26 esquemas originais fora de escala (11 anteriores e 15 novos) e 13 cartões locais explicitamente sem demonstração; todos 39 recursos principais offline. Referências externas RepDB Free Tier permanecem atribuídas, sem redistribuir acervo; fotos próprias do usuário continuam privadas.
- Biblioteca: fila de revisão de técnicas baseada no diário e nas marcações locais; registra estudo sem alterar domínio nem criar treino. Busca sem acentos, vocabulário bilíngue de 63 termos em 49 fichas e 62 vínculos a 32 fontes externas nas 53 fichas originais, organizados por categoria e sem validar a execução.
- Resumo mensal: relatório HTML imprimível com minutos por modalidade, dias, rolas, esforço médio documentado e técnicas anotadas, sem nomes/notas de parceiros.
- Evolução: histórico completo de BJJ e treino físico sem limite de 100, busca, filtro de data/modalidade, paginação e exportação CSV apenas da seleção, com neutralização de fórmulas.
- Plano: confira pendências de todo o plano, inclusive as anteriores a 14 dias; alerta antes de arquivar sem confirmar.
- Gravação: detecta edição stale entre abas e mantém cópia de emergência sem sobrescrever os dados da outra aba. Use apenas uma aba do app; não há sincronização entre dispositivos ou garantia de gravações simultâneas.
- Backups completos: falha de leitura de uma foto não gera backup parcial; contagem de treinos e quadros de fotos, limite compatível com restauração e identificação da versão. O JSON é privado, não criptografado. Conclua o treino ativo antes de exportar.
- Restauração de fotos: conversão prévia e troca em uma transação IndexedDB; concorrência de quadros tratada. Backups antigos sem fotos preservam fotos locais. Um diário temporário local permite recuperar a troca de fotos interrompida antes ou depois da gravação do histórico; se houver falha ou edição concorrente, a restauração permanece pendente e o app não sobrescreve automaticamente dados divergentes.
- Agenda: arquivos ICS dobrados em UTF-8 e horário recorrente local (inclusive 23h), com aviso de que importar não sincroniza edições. Referência oficial [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545.html). Testado como arquivo, não importação em agenda real.
- PWA: cache exclusivo BJJ com conjunto coerente de arquivos; atualizações aguardam fechar todas as abas após salvar; não apagam cache de outros apps.
- Testes unitários e navegador Chromium real: 360/390/1280 px, carga offline, fotos sintéticas, importação/exportação, migração real da revisão v11 e restauração de seu backup sintético, busca e plano. Não representam teste em Android físico. Pré-cache com cobertura do grafo de módulos/fotos e teto de 2 MiB. Auditoria automatizada axe WCAG A/AA em dez estados principais e de estudo; não substitui testes humanos de acessibilidade.


## Atualização privada (Android)
1. Na versão que já está instalada, conclua e salve qualquer sessão ativa. Feche abas duplicadas e confira histórico, faixa e suas fotos no aparelho correto.
2. Em Ajustes → **Baixar backup JSON**, confira em Downloads se o arquivo foi criado. Guarde-o em local pessoal (não envie ao repositório, nem cole conteúdo do JSON no chat). O arquivo não é criptografado; contém dados de treino/anotações e pode conter fotos.
3. Na v1.2, confira a contagem informada de treinos e quadros de fotos e o arquivo baixado. No app anterior, se houver fotos próprias, confirme que o JSON inclui `media` e que há os quadros esperados; versões anteriores podiam gerar uma cópia incompleta sem aviso. **Não restaure só para testar.** Se as fotos esperadas estiverem ausentes, não apague nada e não prossiga com atualização.
4. Somente depois de confirmar o backup, publicar a candidata e conferir o endereço oficial. Abra o app com internet, salve qualquer ajuste e feche **todas** as abas/janelas antigas do BJJ para ativar os arquivos novos. Reabra no mesmo navegador/perfil; confira versão v1.2, histórico, graduação e fotos. Não limpe cache/dados do navegador nem desinstale o app.
5. Se aparecer erro de armazenamento, conflito ou restauração pendente, não substitua seus backups antigos. Faça uma cópia de emergência do que está só na memória quando disponível, mantenha os arquivos privados e use uma única aba. A restauração de arquivo com `media: {}` substitui fotos por zero fotos; backups antigos sem campo `media` mantêm fotos locais. Leia o aviso com contagens antes de confirmar. Evite restaurar em duas abas ao mesmo tempo.
6. Nenhum passo sincroniza dados entre aparelhos. A validação física do Android e as contagens privadas são do dono; testes automatizados são sintéticos.

## O que há na v1.0

- **Plano de treinos com horários** (Meu plano): duração de 1 dia, 1 semana, 1 mês ou 3 meses, e horários de jiu-jitsu e treino físico por dia da semana (ex.: BJJ de segunda a sexta, 07:00–08:00 e 19:00–22:00; calistenia na quarta, 12:00–12:40). Mostra o percentual cumprido, os motivos das faltas e a agenda de hoje.
- **Agenda do celular:** o botão "Colocar o plano na agenda do celular" baixa um arquivo .ics com cada horário repetido até o fim do plano, aviso 15 minutos antes e lembrete de confirmar no fim. Também há o link "+ Google Agenda" por horário. O evento traz o link do app (`?confirmar=1`), que abre direto na cobrança.
- **Cobrança:** ao abrir o app, a tela inicial lista os treinos do plano que já passaram e não foram confirmados. "✓ Fiz" pede a duração, o esforço e os parceiros de rola; "Salvar e detalhar" abre o diário completo. "✗ Não" pergunta o motivo (lesão, cansaço, trabalho/família, academia fechada, outro). Treino registrado no diário no mesmo dia conta sozinho.
- **Evolução em gráficos:** treinos, minutos e ações no tatame (finalizações, raspagens, passagens, quedas) por semana ou mês (4 semanas, 12 semanas, 6 meses). Ao tocar numa barra aparecem os treinos daquele período, com as técnicas trabalhadas por categoria. Cada gráfico tem a opção "Ver em tabela". Os números e listas detalhados foram para "Mais números".

## O que há na v0.9

- **Mapa de jogo** (Biblioteca → Mapa de jogo): 10 posições, por cima e por baixo, com o que fazer em cada uma, para onde cada técnica leva e o que emendar se o parceiro defender. Você escolhe até 3 técnicas por posição (plano A, B e C), e o app monta a linha do seu jogo a partir de em pé e o seu plano de fuga da montada, do cem quilos e das costas. Cada técnica mostra onde aparece no mapa.
- **Lesões e dores** (Evolução → Lesões): região, lado, dor de 0 a 10 e data. Com dor 3 ou mais, o treino por tempo deixa de fora os exercícios que forçam a região; com dor 1 ou 2, eles aparecem com aviso. A tela inicial e o diário avisam enquanto a lesão estiver ativa, e há orientação de quando procurar um profissional.
- **Parceiros no diário:** nome, faixa e resultado de cada rola (finalizei, fui finalizado ou sem finalização), com autocompletar da faixa. A Evolução mostra as rolas por faixa e os parceiros mais frequentes nos últimos 90 dias.
- Ideias inspiradas em apps do mercado (árvore de técnicas, plano de jogo, registro de lesões, desempenho por faixa). Nenhum código foi copiado.

## O que há na v0.8

- **Suas fotos:** cada exercício, técnica e posição de jiu-jitsu tem os botões "Foto do início" e "Foto do fim" (câmera ou galeria). As fotos ficam só no celular (IndexedDB), funcionam sem internet, alternam como um gif e substituem o desenho. Nada vai para o repositório público.
- **Minhas fotos** (em Evolução e na Biblioteca): lista do que fotografar em ordem de prioridade (posições de BJJ, exercícios que hoje são desenho, fotos com equipamento diferente e os demais), com marcação automática e dicas de como tirar.
- **Link de vídeos:** cada exercício tem um botão que abre a busca no YouTube; as técnicas já tinham.
- O backup (JSON) agora inclui as fotos. Restaurar num celular novo traz tudo de volta.

## O que há na v0.7

- **Na versão histórica, 39 exercícios tinham representação visual offline:** 28 com fotos históricas (desde v1.2, substituídas) e 11 com desenhos animados próprios (rotação torácica, respiração, aperto de toalha, remada isométrica, sprawl, polichinelo sem salto, bird dog, troca de quadril 90/90, shrimp, levantada técnica e troca de base).
- Quando a foto é de uma variação (outro equipamento), a legenda avisa. Ex.: "na foto, com halteres".
- Em bird dog e troca de quadril 90/90, a foto do RepDB continua aparecendo como referência extra, guardada no celular depois da primeira vez.

## O que há na v0.6

- **Treino por tempo:** em "Meu plano", escolha 15 a 60 minutos e o descanso entre séries. O app monta a sessão a partir do seu plano (aquecimento, principais, desaquecimento), mostra a estimativa de tempo e deixa trocar, remover ou adicionar exercícios.
- **Descanso automático:** na sessão, marcar uma série inicia o descanso, com um painel grande fixo no topo (+15 s, pular). Quando o descanso acaba, o celular apita três vezes e vibra. A tela fica ligada durante o treino, nos navegadores que permitem.
- **Cronômetro com dois modos** no Diário: Jiu-jitsu (rounds) e Calistenia (séries e descanso).
- **Fotos offline:** 21 exercícios tinham fotos (início e fim) na versão histórica. Essas fotos não integram mais a candidata v1.2 por licenciamento não confirmado. As fotos do RepDB ficam guardadas no celular depois da primeira visualização.
- **Desenhos das posições de BJJ:** 10 posições (guardas, montada, cem quilos, joelho na barriga, norte-sul, costas, em pé), desenhadas para o projeto. Cada técnica mostra a posição de partida, com você em verde e o parceiro em laranja.

## O que há na v0.5

- **Editar e apagar treinos um a um:** em Evolução e no Diário, cada registro tem Editar e Apagar. Na edição de BJJ, o formulário do diário abre já preenchido. Registros antigos sem identificador recebem um na primeira abertura.
- **Backup mais fácil:** o botão "Enviar backup" abre o compartilhamento do Android (WhatsApp, Drive, e-mail). Se o compartilhamento não estiver disponível, o arquivo vai para Downloads. Quando o último backup tem 7 dias ou mais, a tela inicial mostra um aviso.
- **Tela inicial enxuta:** em cima, registrar treino, energia do dia, faixa e técnicas em foco. Pontos de XP, progressões, lembretes e perfil foram para a aba Evolução.

## O que há na v0.4

- **Biblioteca de técnicas de BJJ:** 53 técnicas em 7 categorias (guardas, raspagens, passagens, controles, finalizações, fugas e quedas), com pontos-chave, nível e indicação de kimono/sem kimono. Para cada uma, você marca o seu domínio (não vista → vi em aula → drilando → funciona no rola), coloca até 5 em foco, escreve anotações e abre uma busca de vídeos no YouTube.
- **Faixa e graus:** histórico de graduações com data, tempo na faixa, tempo e treinos desde o último grau, horas de tatame, tempo mínimo de referência da IBJJF, metas técnicas e meta mensal de treinos.
- **Diário técnico:** tipo de aula, raspagens, passagens, quedas, finalizações aplicadas e sofridas, técnicas da aula e posições onde você sofreu.
- **Evolução técnica:** o que funciona para você, o que mais te pega (com a defesa a estudar) e onde você mais sofre (com a fuga a estudar).
- O app passou a se chamar **BJJ Evolução**. A chave de armazenamento `calistenia_bjj_v1` não mudou, e backups antigos continuam válidos.

Referências e licenças dos projetos consultados: [REFERENCIAS.md](REFERENCIAS.md).

## O que há na v0.3

- **Gamificação:** XP por séries concluídas com registro, sessão física, diário BJJ, progressão manual de habilidade e meta semanal; níveis e 7 medalhas. Não há bônus por executar exercícios mais depressa, nem perda de pontos por dias de descanso.
- **Sessão guiada:** relógio com iniciar, pausar, retomar; descanso opcional de 60 segundos; checklist de séries e percepção de esforço.
- **Lembretes:** escolha dias, horário, duração, rotina opcional de pausa para água. Alertas dentro da PWA aberta; link para evento no Google Agenda; arquivo ICS com repetição nos dias escolhidos e alarme de 15 minutos.
- **Demonstrações visuais:** imagens em posições sequenciais para 16 exercícios mapeados no catálogo, originadas do [RepDB](https://repdb.co), sob licença do plano gratuito que permite uso em aplicativos com crédito. Os recursos visuais são carregados da origem, não redistribuídos como conjunto de dados. 3 diagramas esquemáticos próprios para movimentos de BJJ e guias simplificados já existentes; itens não demonstrados são explicitamente marcados.
- **Evolução v0.2 preservada:** seis trilhas de progressão, alerta de volume semanal de BJJ, planos por perfil, diário, estatísticas, backup JSON e exportação CSV.

## Instruções para atualizar a versão instalada

1. **Crie um backup JSON em Ajustes** antes de enviar arquivos novos. Conclua qualquer treino em andamento, confirme se o arquivo existe em Downloads e guarde uma cópia privada. Se houver fotos no app, confira que o arquivo contém o campo `media` com as fotos esperadas; backups anteriores não exibiam a contagem. Não restaure nem limpe dados no app principal para verificar.
2. Envie os arquivos do ZIP de atualização para a **raiz** do repositório `jiomavj-tech/BJJ-evolucao`, preservando a pasta `assets` e sem enviar o ZIP fechado.
3. Confirme o commit e verifique o resultado do GitHub Pages.
4. Abra `https://jiomavj-tech.github.io/BJJ-evolucao/` com internet e feche/abra a PWA pelo ícone na tela inicial. Se a versão antiga continuar no cache, abra novamente com internet.
5. No aplicativo, acesse **Início → Ver conquistas**; vá em **Configurar lembretes** para dias e horário. Para receber notificações com a PWA fechada, gere eventos no Google Agenda e verifique as notificações do calendário do Android.
6. Em **Exercícios**, abra um exercício ilustrado para visualizar as posições. As imagens são de referência: são indispensáveis leitura dos cuidados e revisão por treinador em movimentos desconhecidos.

**Importante:** a chave local de armazenamento `calistenia_bjj_v1` não mudou. O histórico existente deve permanecer na mesma origem/navegador, salvo exclusão dos dados do navegador. Um backup sempre é recomendado antes de atualizar.

## Limites técnicos

- **Sem push em segundo plano.** A PWA sozinha, estando encerrada, não pode garantir notificações horárias; a opção de Google Agenda usa alertas gerenciados pelo próprio calendário. Push nativo exigiria assinatura, serviço backend, consentimento e configuração adicionais.
- **Sem sincronização remota.** Registros ficam no dispositivo, não no GitHub; backups JSON não estão criptografados.
- **Referências externas RepDB são opcionais e exigem conexão na primeira visualização**; quando visitadas com conexão, o service worker tenta armazená-las em cache. Os 26 esquemas e 13 cartões principais são locais.
- **Não copie nem redistribua o catálogo de imagens.** A licença do RepDB autoriza exibição em aplicativos com atribuição visível, não hospedagem de um dataset ou uso em geração de IA. Crédito mostrado: *Exercise data by RepDB (repdb.co)*.
- **Nem todos os exercícios têm fotos.** Os drills de BJJ precisam de demonstrações verificadas; os atuais esquemas não são substitutos de instrução presencial.
- Treinos e alertas de carga são educativos, não prescrição clínica. Dor, tontura e fadiga incomum justificam interromper o treino.
- Código desta versão desenvolvido independentemente; não houve fusão direta dos repositórios externos do GitHub.

## Testes

```bash
node --test tests/*.test.mjs
node --check app.mjs
node --check sw.js
python3 -m http.server 8080
```

Para testar a PWA localmente, abra `http://localhost:8080/`. A instalação exige HTTPS ou localhost, e não funciona abrindo `file://`.

## Arquivos principais

- `app.mjs` interface, sessões, lembretes e registro;
- `core.mjs` biblioteca e seleção de exercícios;
- `evolution.mjs` trilhas e volume BJJ;
- `gamification.mjs` XP, medalhas, calendário ICS;
- `visuals.mjs` associação visual e diagramas;
- `techniques.mjs` biblioteca de técnicas de BJJ;
- `bjj.mjs` faixa, graus e estatísticas do diário;
- `quick.mjs` treino por tempo (estimativa e montagem);
- `positions.mjs` desenhos esquemáticos das posições de BJJ;
- `schedule.mjs` plano com horários, cobrança, cumprimento e arquivo de agenda;
- `charts.mjs` gráficos de barras empilhadas em SVG;
- `gameplan.mjs` mapa de jogo (ataques, destinos e emendas por posição);
- `injuries.mjs` lesões e exercícios que carregam cada região;
- `media.mjs` fotos do usuário guardadas no celular (IndexedDB) e backup delas;
- `assets/` ícones do app (os JPGs históricos de exercícios foram retirados da candidata v1.2);
- `styles.css`, `index.html`, `manifest.webmanifest`, `sw.js`, ícones em `assets/`;
- `tests/` verificações automatizadas.

## Contato com fontes e licenças

- [RepDB — conjunto de exercícios e licença do material](https://github.com/RepDB/exercise-dataset)
- [MDN — Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [Google Agenda](https://calendar.google.com/)

O aplicativo é uma implementação independente inspirada em funcionalidades de projetos como Calistenia App, Ballast e aplicativos de registro BJJ. Nenhum código-fonte de terceiros foi incorporado à v0.3.

### v3.3 — cópia individual de foto própria

Na galeria de fotos do usuário, “Baixar” solicita a cópia da foto escolhida, mantendo os bytes e formato que já estão armazenados. Não consulta imagens externas, não recomprime, não altera o histórico e não marca um backup completo. Confira a pasta de downloads. Se a foto estiver indisponível ou mudar durante a leitura, não há substituição automática.

### v3.4 — alvos de toque na biblioteca

Atalhos independentes de técnicas, exercícios e revisão têm área de interação maior, sem transformar os links de texto em botões grandes. A auditoria compara o CSS anterior com a versão atual em 320/390 px e texto 200%, incluindo foco por teclado. Não equivale a certificação integral de acessibilidade.

### v3.5 — proteção adicional do navegador

As cinco páginas da PWA usam Content Security Policy em meta HTML: scripts apenas da mesma origem, sem scripts/eventos inline; conexões limitadas à origem, blob e (na página principal) data URL para restaurar imagens locais. A única origem de imagens externas permitida é exercise-dataset.com, e só é consultada após escolha explícita. Estilos inline existentes continuam permitidos. Não é barreira contra todos os ataques, nem isolamento de outros projetos na mesma origem; o GitHub Pages não oferece aqui cabeçalho frame-ancestors personalizado. O teste verifica bloqueios sem rede, uso normal, fotos, migração e offline.

### v3.6 — verificar cópia sem restaurar

Em Ajustes, “Verificar arquivo de backup” lê o JSON selecionado, aplica a mesma validação de estrutura da restauração e confere cada imagem pela mesma rotina de preparação de fotos. Mostra apenas tamanho e contagens, distinguindo campo de fotos ausente (legado) de zero explícito. Quando a decodificação não está disponível, deixa essa limitação clara. Não substitui registros, não inicia restauração, não abre IndexedDB, não envia o arquivo e não atualiza a data de backup. A validação não demonstra que todos os registros desejados estão presentes, nem garante espaço para restauração.

### v3.7 — conferir pacote offline sem reparar

Ajustes → Conferir pacote offline solicita ao worker somente uma medição de presença, MIME e SHA-256 da geração atual. A consulta usa `CacheStorage.match` com nome explícito, sem criar, reparar ou remover caches e sem acessar histórico/fotos. Retorna arquivos verificados/esperados, ou estado desconhecido quando o worker/controlador/API não permite confirmar. O resultado não garante retenção nem constitui backup. Navegações normais continuam usando o mecanismo de recuperação offline existente.

### v3.8 — roteiros de estudo originais

Biblioteca → Técnicas → Roteiros de estudo: sete sugestões de leitura (posições, fugas, guardas, passagens, meia-guarda, reconhecimento seguro de finalizações e vocabulário em pé), 35 vínculos a fichas existentes e 14 perguntas para conversar com o professor. Não prescrevem treino, não certificam domínio ou graduação, não pontuam XP e não gravam dados. A abertura do roteiro e o retorno à ficha são locais nesta sessão; todo material funciona offline.

### v3.9 — voltar à origem da ficha

Ao abrir técnica/exercício, a saída de volta preserva a área anterior (incluindo o modo Mapa de jogo), filtros, detalhes abertos, rolagem e foco do controle quando ele ainda existe. Se uma edição explícita torna a ficha invisível no filtro, a página recebe foco sem inventar outro alvo. A memória de navegação é somente da sessão e não altera o histórico do navegador, o diário ou qualquer backup.

### v4.0 — evolução em 12 meses

A Evolução agora também agrupa os 12 meses civis recentes, com mês atual observado até hoje, anos nas tabelas e valores opcionais mantendo a cobertura original. Mês sem registro não significa descanso, nem futuro entra nos indicadores. Cada gráfico possui seletor nativo de período como alternativa às barras; Enter/Espaço ativam a barra e o foco é preservado. Testes de virada, fevereiro bissexto, 30 mil registros sintéticos, zero/ausência e reflow/teclado.

### v4.1 — seletor de fotos e retorno acessíveis

A escolha/troca de foto usa botão nativo com nome e foco visíveis e abre o seletor somente por ação explícita. Enquanto a leitura inicial das fotos está pendente, pede aguardar; não abre um seletor que poderia perder o elemento durante a atualização. Cancelar ou falhar não apaga a foto. A atualização de miniaturas mantém itens de foto expandidos e foco do controle correspondente quando possível; “Ver ficha” fica dentro da seção expandida, sem botão aninhado no summary. Mesma validação, Blob, IndexedDB e backup, sem alteração do formato.

### v4.2 — seletor de restauração acessível

“Restaurar backup” usa botão nativo com foco visível, abre o arquivo escolhido somente por ação explícita e permite selecionar novamente o mesmo arquivo depois de cancelar. Parser, mensagem de confirmação, validação, transação e marcadores permanecem iguais. O teste cancela o seletor e a confirmação com dados/foto sintéticos, sem restaurar, e verifica foco, erro de JSON e reflow.

### v4.3 — fuso local dos links de calendário

Os links opcionais Google Agenda passam a usar o identificador IANA válido informado pelo navegador, em vez de impor America/Sao_Paulo em todos os países. Se não for possível identificá-lo, não inventam fuso; o app pede conferir antes de salvar. Os horários civis, recorrência, arquivos ICS e registros locais permanecem iguais. Testes Brasil, UTC, Nova York, fuso desconhecido, virada de dia/ano e horário de verão histórico, sem abrir serviço externo nos testes.

### v4.4 — integridade de enumerações e recuperação protegida

Áreas/lados de lesão e motivos de plano exigem propriedades próprias conhecidas, não propriedades herdadas como `constructor` ou `__proto__`. Importações incompatíveis são rejeitadas antes da confirmação; registros locais incompatíveis mantêm o texto bruto e a proteção de gravação, sem interpretar uma lesão ou motivo desconhecido e sem apresentar sugestões físicas baseadas na cópia protegida. Somente nesse estado, um botão explícito pode solicitar um TXT de recuperação do texto original, sem reserializar, sem fotos/IDB/envio/marcador. A codificação UTF-8 precisa fazer ida e volta sem perda; se falhar, não gera cópia truncada. Não é backup validado nem restauração automática. Testes sintéticos enum/legado/erro/cancelar/foto preservada.

### v4.5 — filtros de estudo da biblioteca

Filtros de nível sugerido e indicação de modalidade/pegada usam somente metadados já existentes nas fichas, em combinação com busca, categoria e status. São filtros de consulta, não legalidade, graduação ou avaliação de domínio; fichas marcadas ambos não garantem a mesma pegada sem kimono. Painel mostra filtros ativos, reset e retorno preservam foco/estado de sessão, sem gravar registros. Roteiros/revisão/vocabulário não são filtrados por esse painel.

### v4.6 — cópia parcial de emergência, somente registros

Ajustes → Baixar cópia somente dos registros (sem fotos), com confirmação explícita. Útil quando o backup completo não consegue ler uma foto ou excede o limite. É JSON privado válido no formato existente com campo media ausente (não media vazio), sem sessão física ativa ou rascunho. Não consulta IDB, não envia, não marca backup completo e não é fallback automático. Em conflito/quota, identifica cópia da memória desta aba. Na restauração já existente, media ausente preserva as fotos atuais; em aparelho novo não recupera fotos. A mensagem deixa isso claro, sem alterar a transação. Use o completo como padrão. Testes incluem foto sintética corrompida, quota simulada, limite sem alocar 80 MB, bytes/contagens, verificar arquivo e restore em ambiente sintético local/novo.

### v4.7 — séries automáticas por tempo
Em Meu plano → Iniciar sessão, escolha o tempo de trabalho (15, 20, 30 s ou personalizado), descanso e séries restantes do plano (ou limite por exercício). O timer avança sozinho entre trabalho, descanso e exercício, com tom grave para descanso, agudo para trabalho e três tons finais, sem descanso após a última série. Pausar/retomar/encerrar são explícitos. Confirme em conjunto somente os intervalos realmente executados ou ajuste o checklist manual antes de salvar. No Diário, “Séries por tempo” é um timer livre sem registro de treino; os rounds e o descanso manual continuam disponíveis. A contagem usa relógio monotônico observado, pausa quando a página fica oculta ou há intervalo incerto; recarregar reinicia o timer em memória, sem marcar séries. Avisos sonoros e tela ativa dependem do navegador.
