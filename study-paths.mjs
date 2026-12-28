/** Roteiros de consulta próprios. Não são graduação, treino prescrito ou teste de domínio. */
import {TECH_BY_ID} from './techniques.mjs';
const def=(id,title,intro,ids,questions)=>Object.freeze({id,title,intro,ids:Object.freeze(ids),questions:Object.freeze(questions)});
export const STUDY_PATHS=Object.freeze([
 def('posicoes','Reconhecer as posições','Comece distinguindo quem está por cima e por baixo e qual controle está estabelecido. Use os desenhos e confirme a nomenclatura com o professor.',
  ['g-fechada','g-meia','c-lateral','c-montada','c-costas'],
  ['Como identifico o início e o término de cada posição?', 'Que diferença o professor faz entre estar na posição e conseguir estabilizá-la?']),
 def('fugas','Defesa e recuperação de posição','Estude as diferenças entre fuga, reposição de guarda e estabilização. Discuta como o professor adapta cada saída à situação.',
  ['d-upa','d-cotovelo-joelho','d-lateral','d-costas','g-meia'],
  ['Qual é a posição de partida de cada ficha e para qual posição ela aponta?', 'Em que momento devo parar e pedir correção ao professor?']),
 def('guardas','Guardas e desequilíbrio','Compare guardas e raspagens por posição de partida. Não tente validar uma técnica por conta própria; leve as dúvidas para a aula.',
  ['g-fechada','g-borboleta','r-tesoura','r-borboleta','r-quadril'],
  ['Quais dessas fichas partem da mesma guarda?', 'Que diferenças existem entre desequilibrar, inverter e estabilizar?']),
 def('passagens','Passagens e controle por cima','Observe como a biblioteca distingue abrir uma guarda, passá-la e chegar a um controle. Use o professor para confirmar as transições.',
  ['p-abertura','p-toreando','p-joelho','c-lateral','c-transicao-montada'],
  ['Por que a passagem e o controle são apresentados como etapas diferentes?', 'Quais fichas terminam em uma posição que já reconheço?']),
 def('meia','Entender a meia-guarda dos dois lados','Leia a mesma posição pela perspectiva de baixo e de cima, sem transformar o roteiro em uma sequência obrigatória.',
  ['g-meia','r-meia-underhook','p-meia','p-pressao','d-lateral'],
  ['O que muda quando estudo a posição por cima ou por baixo?', 'Qual nomenclatura o professor usa para explicar essas mudanças?']),
 def('finalizacoes','Reconhecimento seguro de finalizações','Leitura para reconhecer nomes e situações, não para experimentar sem supervisão. Interrompa imediatamente ao sinal de desistência ou desconforto; não espere dor.',
  ['f-armlock-guarda','d-armlock','f-triangulo','d-triangulo','d-mata-leao'],
  ['Como o professor ensina a reconhecer o sinal de desistência e a liberar imediatamente?', 'Quais movimentos só devo estudar com supervisão e adaptação adequadas?']),
 def('pe','Vocabulário da luta em pé','Reconheça nomes e categorias antes de qualquer exercício de queda. Prática em pé e quedas exigem orientação presencial, espaço e condições adequadas.',
  ['q-single','q-baiana','q-sprawl','q-puxada','q-osoto'],
  ['Quais fichas descrevem entrada, defesa ou transição de posição?', 'Que preparação e regras de segurança o professor considera necessárias antes de praticar quedas?'])
]);
export function studyPathTechniques(path){
 return path.ids.map(id=>{const technique=TECH_BY_ID[id];if(!technique)throw Error('Ficha ausente: '+id);return technique;});
}
