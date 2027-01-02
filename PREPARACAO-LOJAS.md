# Preparação técnica para uma futura distribuição — BJJ Evolução (28/12/2026)

Este é um inventário da versão web/PWA, não uma solicitação à loja nem garantia de aprovação.

## O que já existe
- App web HTTPS e instalável pelo navegador compatível; manifesto local e ícones B+ originais PNG RGB 180×180 (referência Apple), 192×192 e 512×512, armazenamento local, pacote estático verificável, relatórios/backup de dados locais, catálogo e estudo offline.
- [Página pública de privacidade e ajuda](https://jiomavj-tech.github.io/BJJ-evolucao/privacidade.html), instruções Safari/Chrome e [repositório](https://github.com/jiomavj-tech/BJJ-evolucao/issues) para problemas técnicos sem dados privados. Link público compartilhável; nenhum perfil ou postagem Instagram criada.
- Testes automatizados Chromium e WebKit Linux com viewport de iPhone 13, não dispositivo físico. Em WebKit persistente, prova de Blob e matriz com IndexedDB/foto/download/abertura offline passou. Em WebKit efêmero, probe raw de Blob falhou com UnknownError enquanto Uint8Array funcionou; não inferimos que Safari físico sempre falhe e não substituímos formato de armazenamento. Testar Safari normal, privado e app da tela de início em aparelho real.
- Acessibilidade automatizada e reflow, mas não certificação formal; testes VoiceOver/TalkBack e interação física ainda necessários.

- Arte de ícone original em `assets/icon-source.svg`, PNG RGB 1024×1024 em `assets/icon-1024.png` como reserva de arte para futura distribuição; não integra o pacote offline nem constitui material aprovado para a loja. Marca dentro da área central segura da máscara e contraste alto verificados por teste. Um launcher físico ou rede social pode conservar ícone anterior em cache; testar atualização no aparelho.

- [Demonstração fictícia](https://jiomavj-tech.github.io/BJJ-evolucao/demonstracao.html): página separada que mostra fluxo do diário, plano e evolução sem ler/gravar o perfil real. Capturas sintéticas no CI, úteis para futuro planejamento de divulgação. Não foram feitas postagens ou submissões.

## Antes de escolher uma distribuição nativa
1. Validar produto no iPhone/iPad e Android físicos: instalação e primeira abertura offline, atualização, encerramento/background, download/exportação/restauração, fotos e permissões, perda de espaço, teclado, navegação e leitor de tela. Usar exclusivamente dados fictícios ou backup privado do próprio usuário.
2. A PWA não é por si só um binário iOS. Se a opção for App Store, definir arquitetura nativa, empacotamento local, requisitos de assinatura e comportamento de dados em migração. Não assumir que um simples wrapper será aprovado; a [diretriz 4.2 da Apple](https://developer.apple.com/app-store/review/guidelines/br/) avalia funcionalidade e qualidade além de reempacotar um site.
3. Definir titular, canal de suporte e contato ativo, confirmar propriedade do nome/marca, licenças de todas imagens e fontes externas, direitos de distribuição e política de privacidade correspondente ao futuro binário. O endereço de privacidade da PWA descreve a versão web; não reutilizar cegamente para código nativo. Conferir [App Review](https://developer.apple.com/app-store/review/) e [detalhes de privacidade](https://developer.apple.com/app-store/app-privacy-details/).
4. Só depois de escolher SDKs/APIs, mapear dados de saúde/treino, fotos, dispositivos e terceiros realmente usados, manifestos/privacy reason APIs e permissões. Consultar [privacy manifest](https://developer.apple.com/documentation/BundleResources/privacy-manifest-files) e [declarações App Store Connect](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/). Não preencher rótulos com suposições.
5. Preparar imagens e textos de loja com dados sintéticos e resolução exigida na data de submissão ([especificações de screenshots](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)). Não afirmar que o aplicativo certifica faixa, desempenho, recuperação ou saúde.
6. Após análise do proprietário, beta controlado e só então planejar divulgação. A versão web permite teste imediato [via link](https://jiomavj-tech.github.io/BJJ-evolucao/); compartilhar não significa publicar no Instagram. Não há cadastro, assinatura ou ação de pagamento nesta etapa.

## Registro técnico da publicação v4.6

- Commit de produção `702ff3fc13286ee653060306c96d9293bd0d162c`; pacote `v46-repair-f8c8510c55e13ddf0609f898`.
- Em 28/12/2026, Pages entregou os 48 recursos previstos (546.272 bytes) com SHA-256 correspondente e tipos MIME esperados. SW SHA-256: `06d098fdc97bb08b3cbf6d6c1e1ce3a03788677a52dc24790c3b4edebdafbcad`.
- 117/117 testes unitários; validação Chromium push/PR 52339532169/52339557312 e WebKit 52339532230/52339557481 concluídos com sucesso. O teste adicional de caminho Pages simula o subdiretório real, escopo do worker, isolamento do cache vizinho e cold-start offline; o teste de escaping usa apenas strings e registros fictícios.
- Acervo de referência: 53 fichas de técnica, 74 exercícios, 115 cartões, 7 roteiros com 35 vínculos e 14 perguntas, 12 perguntas de regras e 26 esquemas originais (48 cartões neutros de estudo, 35 novos sem imagem de execução). Checagem anterior: 32/32 URLs distintas de referências técnicas responderam HEAD 200; isso não prova acesso integral, licença ou pertinência.
- A inspeção de padrões restritos de credenciais em 43/43 arquivos textuais do pacote v4.1 não encontrou correspondências. Não é uma garantia de ausência de segredos nem substitui análise de código, dependências e hospedagem.


## Evidências e limites da rodada de 28/12/2026

A validação automática usa dados sintéticos. Nenhum teste representa um aparelho físico ou certifica acessibilidade, segurança, graduação, elegibilidade ou saúde.

- Pacote estático versionado por manifesto SHA-256/MIME, instalação por geração íntegra, recuperação sem limpar dados e consulta de integridade offline somente leitura. Uma verificação bem-sucedida é pontual: o sistema pode remover armazenamento depois.
- Proteção de script adicional via CSP em meta HTML (scripts de mesma origem, sem handlers inline; estilos inline existentes permanecem). Não isola outros projetos na mesma origem e não equivale a auditoria/certificação de segurança. O serviço de hospedagem continua sujeito à sua política técnica.
- Fotos próprias guardadas como Blob local. Seletor explícito, cópia individual dos bytes armazenados, cancelamento/erro preservam foto; testes WebKit persistente e Chromium sintéticos. Não há sincronização automática.
- Backup JSON completo permanece o fluxo padrão. Há verificação local de arquivo sem restaurar, sem registrar backup nem enviar dados; ausência do campo de fotos não equivale a zero. Cópia somente registros, quando escolhida explicitamente, não recupera fotos em novo aparelho nem confirma backup completo. O TXT bruto de recuperação aparece apenas quando registros locais não passam na validação; não é arquivo restaurável automaticamente. Ambos são privados e não criptografados.
- O protótipo de criptografia foi mantido em laboratório: senha irrecuperável, limite experimental 8 MB versus 80 MB do JSON, latência/memória/decoder móvel e restauração transacional não validados. Não é uma opção publicada nem deve ser cópia única.
- A biblioteca tem roteiros originais ligados às fichas existentes, cartões, estudo de regras e placar manual; não ensina a praticar movimentos sem professor nem certifica graduação/eligibilidade. Referências externas e RepDB são consultadas por escolha.
- A evolução inclui 12 meses, períodos civis e cobertura das medidas; ausência não é zero nem descanso. Os links opcionais de Google Agenda usam o fuso válido declarado pelo navegador quando disponível. Não foi enviado ou criado nenhum evento externo nos testes.
- Controles de toque/foco, retorno de navegação e seletores nativos foram testados com 320/390 px e texto 200%, além de axe e teclado em Chromium/WebKit. Isso não substitui interação com tela e leitor de tela reais.

### Matriz mínima de validação física (pendente)

Use perfil de teste ou ambiente separado, jamais limpe os dados do perfil atual para experimentar. Não envie arquivos de backup ou fotos pessoais a um serviço de teste.

| Área | Android Chrome e PWA instalada | iPhone Safari normal e PWA tela inicial |
| --- | --- | --- |
| Instalação/atualização | Ícone B+, primeira abertura online, fechar/reabrir, cold-start offline e atualização sem perda | Ícone, adicionar à tela inicial, abrir fechado/offline, trocar versão; distinguir normal/privado/PWA |
| Registros | Perfil e treino fictício, campos em branco e zero, filtro/retorno, timer pausado e reabertura | Mesmos cenários; conferir retenção do IndexedDB após fechar e reabrir |
| Fotos | Seletor câmera/galeria, cancelar, erro, início/fim, cópia individual e download | Seletor e permissões nativas, cancelar, Blob local, pasta compartilhamento/download |
| Backup | JSON completo baixado e verificado; confirmar conteúdo esperado; restaurar somente fixture em ambiente separado | Download/seleção/validação e cancelamento, teste com fixture pequena; verificar limitações de armazenamento do dispositivo |
| Cópias de recuperação | Somente registros sem fotos e TXT bruto somente em fixture protegida; conferir que não muda marcador | Mesmos testes; nunca usar um arquivo parcial como prova de backup completo |
| Agenda | Conferir fuso e horários no formulário Google antes de salvar; importar ICS em calendário de teste | Conferir comportamento do calendário e lembretes; PWA fechada não promete avisos próprios |
| Acessibilidade | TalkBack, texto ampliado, foco e controles de toque, orientação de tela | VoiceOver, texto ampliado, foco e controles de toque, gestos e teclado |
| Capacidade | Fixture representativa de registros e fotos; falha de espaço não deve substituir dados | Memória e quota com fixture; não inferir desempenho pelo runner desktop |

Além disso, testar perda de conexão e quota apenas em perfil descartável, não em dados reais. Antes de eventual distribuição nativa, atualizar requisitos oficiais da Apple/Google, confirmar licenças/nome/marca e suporte, e reavaliar privacidade de qualquer SDK escolhido.
