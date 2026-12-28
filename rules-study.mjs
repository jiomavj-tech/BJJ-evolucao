/** Estudo e anotação manual de placar. Nenhuma decisão de arbitragem, gravação ou integração com o diário. */
export const SCORE_LIMIT=500;
export const EMPTY_SCORE=()=>[];
export function addScore(events,side,kind,value){
 if(!Array.isArray(events)||events.length>=SCORE_LIMIT||!['A','B'].includes(side))return events;
 if(kind==='points'?![2,3,4].includes(value):!['advantage','penalty'].includes(kind)||value!==1)return events;
 return [...events,{side,kind,value}];
}
export const undoScore=events=>events.length?events.slice(0,-1):events;
export function tallyScore(events=[]){
 const out={A:{points:0,advantage:0,penalty:0},B:{points:0,advantage:0,penalty:0}};
 for(const e of events)if(Object.hasOwn(out,e.side)&&Object.hasOwn(out[e.side],e.kind)&&Number.isFinite(e.value))out[e.side][e.kind]+=e.value;
 return out;
}
/** Ordem do placar anotado, não vencedor: finalização/desclassificação/decisão são externas. */
export function scoreOrder(t){
 for(const [key,direction] of [['points',1],['advantage',1],['penalty',-1]]){
  const diff=(t.A[key]-t.B[key])*direction;
  if(diff)return {ahead:diff>0?'A':'B',criterion:key};
 }
 return {ahead:null,criterion:null};
}
export const REFERENCES=Object.freeze({
 pt:'https://cbjj.com.br/books-videos',
 en:'https://ibjjf.com/books-videos/',
 changesPt:'https://cbjj.com.br/mudancas-de-regras-2027',
 changesEn:'https://ibjjf.com/rule-changes-2027',
 reviewed:'2026-12-28',effective:'2027-01-01',edition:'7.0 (novembro de 2026, arquivo oficial)'
});
// Perguntas originais sobre fatos do regulamento; não fazem parte da prova oficial.
export const QUESTIONS=Object.freeze([
 {id:'p1',q:'O professor marcou uma raspagem de 2 e depois uma montada de 4, ambas validadas. Qual o total anotado?',options:['4','6','8'],correct:1,why:'São seis pontos registrados. Some apenas posições confirmadas.',ref:'Art. 2.5.2'},
 {id:'p2',q:'Uma passagem de guarda pontuada acrescenta quanto ao placar?',options:['3 pontos','2 pontos','4 pontos'],correct:0,why:'Uma passagem validada vale três pontos.',ref:'Art. 2.5.2'},
 {id:'p3',q:'Qual destes resultados validados entra na faixa de 2 pontos?',options:['Montada','Passagem','Joelho na barriga'],correct:2,why:'Joelho na barriga, queda e raspagem pertencem ao grupo de dois pontos.',ref:'Art. 2.5.2'},
 {id:'p4',q:'A e B têm 5 pontos; A tem uma vantagem e B tem duas. Quem está à frente pelo placar anotado?',options:['A','B','O placar não diferencia'],correct:1,why:'Com pontos iguais, o maior número de vantagens diferencia o placar.',ref:'Art. 2.5.3'},
 {id:'p5',q:'A e B têm os mesmos pontos e vantagens. A recebeu duas punições e B uma. Quem fica à frente nessa comparação?',options:['A','Empate','B'],correct:2,why:'Nessa igualdade, menos punições é o critério seguinte.',ref:'Art. 2.5.4'},
 {id:'p6',q:'As três contagens ficaram exatamente iguais e o combate terminou. O simulador deve decidir por conta própria?',options:['Não; a decisão é da arbitragem','Sim, por ordem alfabética','Sim, por sorteio automático'],correct:0,why:'O placar não avalia ofensividade ou circunstâncias; a arbitragem decide quando cabível.',ref:'Art. 2.6'},
 {id:'p7',q:'Em termos gerais, qual intervalo de estabilização aparece nas regras de pontuação?',options:['1 segundo','3 segundos','10 segundos'],correct:1,why:'Três segundos é a referência geral; posição, ameaça de finalização e exceções exigem avaliação.',ref:'Art. 3.1 e seguintes'},
 {id:'p8',q:'Ao anotar uma punição neste placar de treino, o que fazer se também houver vantagem ou ponto concedido ao outro atleta?',options:['Ignorar a decisão','O app inventa a equivalência','Anotar separadamente o que foi concedido'],correct:2,why:'A anotação é manual; não automatiza a escala de punições nem os efeitos oficiais.',ref:'Escopo do simulador'},
 {id:'r1',q:'Na consulta de 28/12/2026, a atualização anunciada para 2027 entra em vigor quando?',options:['01/01/2027','Já valia em 01/12/2026','Somente em 2028'],correct:0,why:'CBJJ e IBJJF anunciaram a data de 1º de janeiro de 2027; antes disso, confira a edição aplicável ao evento.',ref:'Guia oficial de mudanças 2027'},
 {id:'r2',q:'Segundo o guia de 2027, a chave de pé reta fica proibida para qual grupo adicional?',options:['Todos os adultos, qualquer faixa','Juvenis de 16–17 (todas as faixas) e brancas de Adulto a Master 8','Somente faixas pretas'],correct:1,why:'A nova restrição tem recorte de idade e faixa. Consulte a tabela oficial e seu professor; não presume legalidade nas outras categorias.',ref:'Mudança 3, 2027'},
 {id:'r3',q:'O salto para guarda fechada previsto na mudança 1 de 2027 atinge, entre outros, quem?',options:['Somente pretas Adulto','Apenas no-gi','Faixas brancas de qualquer idade e categorias até 15 anos de todas as faixas'],correct:2,why:'Nesses grupos, a infração passa a ser gravíssima. Treine com orientação e evite movimentos que possam lesionar o parceiro.',ref:'Mudança 1, 2027'},
 {id:'r4',q:'Que nova divisão etária a atualização de 2027 apresenta?',options:['Master 8, a partir de 66 anos pelo critério do ano de nascimento','Master 8, a partir de 50 anos','Juvenil com 20 anos'],correct:0,why:'O guia inclui Master 8 e indica combate de quatro minutos. A inscrição e categorias concretas dependem do regulamento do evento.',ref:'Mudança 12, 2027'}
]);
export function gradeAnswer(question,index){return QUESTIONS[question]&&Number.isInteger(index)&&index>=0&&index<QUESTIONS[question].options.length?index===QUESTIONS[question].correct:null;}
