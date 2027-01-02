# BJJ Evolução — auditoria orientada ao uso de campo (V5.0)
**01/01/2027 | Escopo:** preparação física, Jiu-jitsu, segurança, registros, cronômetro, biblioteca, UX e dados locais.

## 1. Fluxo real, do plano à sessão
| Problema no V4.9 | Correção V5.0 | Regra de aceitação |
|---|---|---|
| Timer só permitia toda a lista de exercícios restantes | Seletor todos/elegíveis ou um movimento, sem editar a sessão | 2 séries de 5s e descanso 0 = 10s; sem executar outros exercícios |
| Registro havia de confirmar todos os intervalos ou ajustar checklist individualmente | Revisão por exercício, com escolhas de zero até quantidade concluída pelo relógio | Ex.: 2 intervalos, apenas 1 realizado → 1 confirmado; nada no diário até salvar |
| Equipamento desconfirmado ou lesão marcada durante uma sessão anterior | Excluir do timer automático, informar motivo e revalidar retomada | Checklist e histórico preservados, não realizar movimento bloqueado |
| Tempo uniforme confundido com dose | Rotular janela temporal e dose sugerida; movimentos por lado distribuídos de modo controlado | Não inferir repetições, kg, qualidade, nem execução por beep |
| Formulário perdia campos ao abrir ficha e voltar ou alterar descanso | Manter edição durante a mesma sessão/aba | Duração manual 18 min, nota e esforço mantidos; fechar/recarregar não garante campos ainda não salvos |
| Esforço físico começava com 6/10 e na edição caía para o primeiro valor | Campo opcional, vazio, escala descritiva | Salvar sem nota não grava propriedade rpe; editar sem alterar não cria nota |

Revisão crítica: o relógio mede tempo observado, não conta repetições/força. Ele continua a pausar se ficar oculto ou intervalo do relógio incerto; som/vibração e Wake Lock dependem do dispositivo. A série é confirmação humana e pode ser corrigida manualmente. Não substituir uma rotina por tempo por dose de força prescrita. A revisão parcial não duplica um checklist que mudou desde o início; o usuário deve revisar manualmente se houver divergência.

## 2. Equipamento, carga e recuperação
- Manter repertório de 74 fichas de exercícios, 14 escolhas individuais de material, variantes/regressões, músculos principais/secundários e propósito do V4.9.
- A rotina é sugestão para adultos saudáveis. Seleção de equipamentos não prova a condição do material. Elástico/fixação exige orientação do fabricante, jamais improviso; não usar apoio instável. Preferir execução controlada, uma mudança por vez e esforço adequado; não correr para obter mais repetições.
- Indicação de energia 1–2, cautela e lesões registradas limitam o timer/plano, não diagnosticam nada; a ausência de lesão registrada não garante aptidão. Interromper se aparecerem dor significativa, mal-estar, tontura, falta de ar incomum ou dor no peito; buscar avaliação adequada. Retorno pós-lesão precisa de profissional; o app não ofereceu um protocolo de tratamento.
- Corrigimos omissões no mapeamento legado (por exemplo, prancha, ponte e shrimp com lombar marcada para evitar). A lista é conservadora, não avalia diagnóstico. Avanço nas trilhas continua manual e, agora, deixa de estar disponível diante de energia baixa ou movimento marcado para evitar. Aprender técnica de BJJ e graduar-se são decisões do professor, não pontos do app.

Revisão crítica: limites de carga histórica existentes são simples heurísticas de organização, não estimadores de fadiga/lesão. Sem esforço informado não se conclui descanso ou treino leve. Não criar cargas em kg nem metas clínicas automáticas; falta confirmação profissional para prescrição individual.

## 3. Dados, relatório e progressão
- Registrar somente valores informados para esforço físico; históricos existentes ficam como estavam, inclusive notas antigas cujo preenchimento original pode ter sido padrão. Relatório mensal mostra médias BJJ e físico, amostra/total e exclui datas futuras dos indicadores, não dos dados.
- Ficha individual mostra séries de 30 dias exclusivamente dos registros; não mede força, amplitude, massa muscular ou performance em luta.
- Rascunho de conclusão vive em memória da mesma aba. Ao recarregar, o tempo observado e o checklist seguem as proteções existentes; campos ainda não gravados e configuração de intervalos reiniciam.
- Dados no aparelho, mesmo identificador calistenia_bjj_v1, mesma origem. Nenhuma migração, remoção, sincronização ou gravação de histórico no temporizador ou na demo. Exportar backup de forma deliberada antes de trocar aparelho. App web não é instalação nativa; Android físico não foi testado.

Revisão crítica: soma de minutos e esforço não equivale a uma avaliação fisiológica, portanto não implementar índice clínico de fadiga, "risco de lesão" em porcentagem, nem misturar ausência com zero. Se for guardar carga/repetições específicas futuramente, usar campos por série opcionais, unidades inequívocas e separar resistência de elástico (não estimar kg). Progressão automatizada depende de registros explícitos e critérios humanos.

## 4. Tela em campo e comunicação
1. **Ajustes**: confirmar somente os equipamentos que possui e sabe usar.
2. **Meu plano**: conferir alternativas, revisar técnica, iniciar sessão escolhida.
3. **Séries por tempo**: selecionar todos/um exercício, 15/20/30 s ou personalizado, descanso e número de séries. Verificar total antes de iniciar; preparar aquecimento e pausas adequadas fora da meta de velocidade.
4. Durante o treino: botões grandes, sinal distinto por mudança de fase, pausa e encerramento; observar nome do próximo exercício. Se sair para a ficha, timer pausa; não há atividade auto-confirmada.
5. **Conferir e confirmar somente parte**: escolher o que realmente fez, confirmar; revisar checklist, duração, esforço opcional e nota; salvar sessão explicitamente.
6. **Evolução**: ler registros e relatórios; as médias indicam cobertura. **Demonstração**: mesmo comportamento, somente dados fictícios.

Revisão crítica: layout deve funcionar em telas 320/390, com zoom, alvos tocáveis, sem scroll horizontal ou sobreposição de barras. A revisão fica recolhida até ser útil; o relógio final fica compacto para dar mais espaço à confirmação. A leitura assíncrona de fotos não recria os controles vivos da tela inicial nem da sessão ativa, evitando perder interação ao abrir o app. Treino real e exemplo seguem o mesmo motor/componente, mas somente treino real pode salvar.

## 5. Próximos recursos, não implementados nesta revisão
| Prioridade | Recurso | Condição antes de publicar |
|---|---|---|
| Alta | Teste presencial Android, iOS, som e tela bloqueada | Confirmar beep, toque, vibração, leitor de tela em aparelho e recuperação após atualização |
| Alta | Registro por série: carga voluntária, reps realmente feitas, tempo real | Compatibilidade com backups legados, edição sem inferir ausências; unidades por equipamento |
| Alta | Rascunho físico deliberado durável | Modo privado e revisão da cópia; sem histórico até salvar, sem misturar com rascunho de diário |
| Média | Editor de treinos próprios e blocos aquecimento/técnica/força/volta à calma | Respeitar equipamento, perfil, consulta ao professor e testes de timer parcial |
| Média | Check-in subjetivo diário e acompanhamento de consistência | Não inferir sono, lesões, recuperação ou disponibilidade |
| Média | Exportação PDF privada e indicadores de ações específicas | Sem nomes de parceiros/fotos por padrão e nenhum score clínico |
| Média | Imagens/vídeos próprios sob licença ou gravados pelo praticante | Revisão técnica por professor, sem falsa demonstração de exercício |
| Posterior | Divulgação/App Store, confiabilidade offline de notificações | Revisão política de privacidade, distribuição nativa, permissão explícita, testes de aparelho |

## Fontes de contexto e limites
- ACSM, orientação 2026 de treino de resistência em adultos saudáveis: https://pubmed.ncbi.nlm.nih.gov/41843416/ (não é prescrição individual de atleta/lesão).
- CDC, esforço relativo e atividade física: https://www.cdc.gov/physical-activity-basics/measuring/ (percepção é subjetiva; escala do app não é teste fisiológico).
- OMS, atividade física e contexto de saúde pública: https://www.who.int/initiatives/behealthy/physical-activity.
- Andreato et al., revisão de perfil fisiológico no BJJ: https://pubmed.ncbi.nlm.nih.gov/28194734/ (não garante efeito de exercício individual).
- Estudo transversal de lesões entre praticantes de BJJ: https://pubmed.ncbi.nlm.nih.gov/40092168/ (observacional, não demonstra causalidade).
- Ministério da Saúde, serviço de emergência no Brasil: https://www.gov.br/saude/pt-br/campanhas-da-saude/2025/samu-192; NHS, sinais de urgência após trauma: https://www.nhs.uk/conditions/sprains-and-strains/.
- NHS, sinais de interrupção de atividade: https://www.uhsussex.nhs.uk/resources/cardiac-rehabilitation/ (contexto específico de reabilitação cardíaca; não transfere programa de reabilitação para este aplicativo).

## Verificação de entrega
Asserções de unidade e testes de navegação dos fluxos acima estão em `tests/workout-review.test.mjs` e `tests/browser-workout-review.mjs`, rodados pelos workflows Chromium/WebKit com o conjunto de regressão existente. A atualização preserva o manifesto offline e a chave antiga. O status efetivo de publicação, testes e aparelhos deve ser comunicado após verificação da implantação.
