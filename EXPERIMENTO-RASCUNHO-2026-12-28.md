# Experimento de rascunho explícito — NÃO INTEGRAR / NÃO PUBLICAR
Base congelada: 46b63a4437cafd2d8f1c394d6fd2f4a35ad61908. Branch independente da experiência de métricas. Nenhum dado real foi acessado, alterado ou compartilhado. Nenhuma alteração em main/candidata v1.2.

## Problema e hipótese
A v1.2 já protege formulário durante filtro/histórico e carregamento tardio de fotos, mas navegação/reload recriam o formulário; texto/duração não gravados se perdem. Demonstração com Chromium em cópia da candidata congelada. Hipótese: um rascunho **opcional, explícito** por navegador atende quem precisa interromper o registro sem criar treino falso.

## Protótipo
- Guardar rascunho por botão deliberado, sem autosave, histórico, XP, agenda, sincronização, analytics, upload ou backup JSON/CSV. Chave local independente `bjj_evolucao_rascunho_diario_v1`. Dados privados e não criptografados; limpar armazenamento pode perder rascunho. Se quiser backup de um treino, concluir/salvar o treino.
- Retomar ou descartar só por escolha e confirmação, com carimbo de hora e modo novo/edição. Guardar campos incompletos, notas, chips e parceiro digitado, sem preencher lacunas ou considerar resultado. Rascunho existente só substituído com confirmação; valor inválido permanece intacto até ação explícita.
- Edição de treino existente guarda ID e fingerprint SHA-256 do registro original (não a cópia inteira do original); origem alterada/apagada, aba desatualizada ou versão divergente impede retomada automática. Rascunho continua disponível; não transformar edição perdida em treino novo automaticamente.
- Após salvar treino com sucesso, remover somente cópia correspondente e idêntica, sem parceiro ainda não adicionado. Se formulário mudou, outro rascunho apareceu ou gravação falhou, manter cópia e avisar para descarte explícito se quiser. Gravação de rascunho com quota/conflito não apaga anterior. Não implica bloqueio cross-tab atômico de operações simultâneas exatas.
- Excluir registros do app não apaga automaticamente a cópia de rascunho; aviso aponta descarte separado. Sem expiração automática. Um rascunho local por navegador; suporte multi-rascunho, exportação particular e política de retenção dependem da preferência do dono.

## Provas e próximos passos
Script compara candidato congelado em diretório de teste e protótipo com dados sintéticos. Candidata antiga perde texto/duração ao navegar/reload sem alterar histórico. Protótipo testa salvar opcional, offline/reload, foco, campos/chips, exclusão de backup/XP, confirmação do treino e limpeza só do rascunho correspondente, quota, edição concorrente, substituição entre abas e descarte isolado. Testes unitários de tipo, limite, invalidade e hash. CI cumulativa offline/backup/Android simulado/Axe.
Não promover a protótipo sem decidir semântica, UX e retenção; validar em Android real. Caso seja integrado no futuro, revisar versão de cache e compatibilidade, testar upgrades com rascunho existente em navegador isolado, não pedir conteúdo privado do rascunho. Não repetir testes idênticos sem mudança.
