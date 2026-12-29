# Referências do projeto

Repositórios do GitHub usados como **referência de ideias e funcionalidades**. A licença indica o que se pode ou não reaproveitar de código. A situação foi conferida em 17/11/2026 pelo arquivo de licença de cada repositório.

| # | Projeto | Para quê | Licença | Código reaproveitado? |
|---|---------|----------|---------|-----------------------|
| 1 | [Calistenia App](https://github.com/guillermoscript/calistenia-app) | Base de referência de calistenia | MIT | Não |
| 2 | [Kalimory](https://github.com/WildeBeast2521/kalimory) | Progressões e níveis | GPL | Não. **Copiar código obrigaria o app inteiro a virar GPL** |
| 3 | [Calisthenics Memory](https://github.com/Gonbei774/CalisthenicsMemory) | Séries e repetições | GPL | Não (mesma ressalva do item 2) |
| 4 | [Ballast](https://github.com/N-O-P-E/Ballast) | Evolução corporal | MIT | Não |
| 5 | [Ascend](https://github.com/fredericbahnson/workout-tracker) | Progressão de força | Sem licença | Não. **Só ideias: sem licença, todos os direitos são do autor** |
| 6 | [HomeTrainer](https://github.com/ckangnz/home-trainer) | Exercícios animados | Sem licença | Não (só ideias) |
| 7 | [Mi Entrenamiento](https://github.com/belenfg08/mi-entrenamiento) | Musculação e BJJ | MIT | Não |
| 8 | [BJJ Training Tracker](https://github.com/adamlopardo/bjj-training-tracker) | Diário de treino | MIT | Não. Ideia usada: contar quedas, raspagens e finalizações por treino |
| 9 | [BJJ Journey](https://github.com/dennisrongo/bjj-journey) | Técnicas e graduações | Sem licença | Não. Ideias usadas: tipo de aula (kimono, sem kimono, open mat), histórico de graus, técnica com vídeo e anotações, meta mensal de frequência |
| 10 | [Training Records](https://github.com/TheFoundrySports/training-records) | Preparação física integrada | Sem licença | Não (só ideias) |
| 11 | [Grapple Flows — BJJ Timer](https://github.com/grapple-flows/bjj-timer) | Cronômetro de BJJ | MIT | Não |
| 12 | [openGym](https://github.com/DuarteSantos8/openGym) | Exercícios e musculação | AGPL | Não. **Copiar código obrigaria a abrir o app sob AGPL** |
| 14 | [Free Exercise DB](https://github.com/yuhonas/free-exercise-db#license--attribution) | Referências históricas de exercícios | Unlicense para JSON; imagens de procedência incerta | **Não na candidata v1.2:** 49 JPGs históricos removidos porque a documentação oficial orienta não presumir domínio público das imagens. Nenhuma foto usada como referência dos novos esquemas. Histórico Git preservado. |
| 13 | [RepDB](https://github.com/RepDB/exercise-dataset) | Ilustrações dos exercícios | MIT (código) + licença própria Free Tier (imagens) | Desde a v4.7, 43 imagens (29 exercícios) ficam em `assets/repdb/`, sem alteração, com crédito visível. A licença permite uso dentro de aplicativos; proíbe redistribuir como conjunto de dados e usar como referência para IA generativa (as animações próprias não usam essas imagens) |
| 15 | [workout-lol](https://github.com/Vincenius/workout-lol) | Como mostrar execução de exercícios | MIT | Não. Só a ideia de mostrar início e fim lado a lado com o passo escrito |

## Regra para o projeto

- **MIT:** pode copiar trechos, mantendo o aviso de copyright do autor original junto ao código copiado.
- **GPL / AGPL:** não copiar código, porque isso obrigaria o BJJ Evolução inteiro a adotar a mesma licença.
- **Sem licença:** não copiar nada. Usar só como inspiração de funcionalidades.

## Fontes de conteúdo

- Tempos gerais de faixa: [Sistema Geral de Graduação da IBJJF](https://ibjjf.com/graduation-system), edição nov/2026, artigos 3.1.3 e 3.2.1–3.2.2 (consultada 28/12/2026). Adultos e masters: azul 24 meses, roxa 18, marrom 12, branca sem mínimo. O período oficial parte do registro federativo da faixa; existem exceções por graduação juvenil e títulos mundiais adultos. O aplicativo compara apenas a data pessoal informada; não reconhece promoção nem verifica cadastro. [Livros e vídeos de regras](https://ibjjf.com/books-videos): livro v6.0, guia de atualização de 2027 e poster de faltas/movimentos proibidos, links à fonte, sem transcrição de técnicas.
- Animações dos exercícios (v4.7, `illu-engine.mjs` e `illu-data.mjs`): arte original, figura por cinemática a partir dos passos escritos do app. Fontes livres pesquisadas em 29/12/2026: Wikimedia Commons não tem material de drills de jiu-jitsu (fuga de quadril, levantada técnica, sprawl) com licença clara; a base wger não estava acessível. Vídeos do YouTube não foram usados por não terem licença de reuso.
- Desenhos das posições de BJJ e 26 esquemas de exercícios (até a v4.6) (15 novos e 11 anteriores), além de 13 cartões de estudo sem demonstração: arte original deste projeto (`positions.mjs`, `drawings.mjs`, `visuals.mjs`), sem usar imagens do acervo antigo ou do RepDB como input.
- Biblioteca de técnicas: texto original deste projeto, escrito como lembrete de estudo. Não substitui a aula com o professor.

- Vocabulário bilíngue de busca: [livro de regras IBJJF v6.0](https://ibjjf.com/books-videos), [CBJJ em português](https://cbjj.com.br/books-videos), notícias oficiais [Chicago](https://ibjjf.com/news/chicago-spring-international-open-results-jt-torres-retu), [Atlanta](https://ibjjf.com/news/2023-atlanta-winter-international-open-results-ronaldo-j), [Phoenix](https://ibjjf.com/news/phoenix-international-open-results-fellipe-andrew-wins-g), [Brasileiro 2026](https://ibjjf.com/news/brown-belts-shine-at-the-2026-brasileiro). Termos usuais para localizar fichas, não equivalências normativas ou classificação de golpes permitidos.

## Índice de fontes por técnica (revisão 28/12/2026)
Os 53 IDs originais têm links específicos em `techniques.mjs` (`TECH_STUDY` e `STUDY_SOURCES`): 62 vínculos para 32 páginas públicas de consulta. Relatos oficiais e títulos de aulas demonstram a terminologia, não validam cada movimento descrito na ficha. Alguns catálogos são públicos mas o vídeo completo pode exigir assinatura. Nomes em outras modalidades não importam suas regras para BJJ. Nenhuma imagem, aula ou texto de instrução reproduzido neste lote. A busca aceita 63 termos para 49 fichas; nomes já internacionais foram mantidos sem forçar outro alias, e variações são apenas termos de consulta, não identidade universal. Fontes de segurança: [atualização CBJJ 2027](https://cbjj.com.br/mudancas-de-regras-2027), [IBJJF 2027](https://ibjjf.com/rule-changes-2027) (vigência 1º/1/2027), livro e tabela oficiais ligados à graduação/idade/modalidade. O catálogo não é autorização de execução nem de competição.
