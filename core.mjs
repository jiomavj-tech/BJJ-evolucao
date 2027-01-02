import {validSeries,validPhysicalDraft,validCustomRoutine} from './physical-draft.mjs';
import { HOME_EXERCISES, equipmentCompatible, validGearInventory, EXTRA_CAUTION_IDS } from './home-training.mjs';
import { validBeltState, validBjjSession } from './bjj.mjs';
import { validTechState } from './techniques.mjs';
import { validGameplan } from './gameplan.mjs';
import { validInjuries } from './injuries.mjs';
import { validPlan, validPlanHistory } from './schedule.mjs';
/** Núcleo independente de interface — Calistenia + BJJ 0.1 */
export const VERSION = 1;
export const DEFAULT_PROFILE = Object.freeze({
  name: '', belt: 'branca', style: 'guarda', goal: 'forca', level: 'iniciante',
  equipment: 'corpo', days: 2, readiness: 3, caution: false
});

// Cada exercício tem um único identificador. Todos os treinos apontam para estes registros.
// time: true -> prescrição em segundos; time: false -> repetições.
const LEGACY_EXERCISES = [
  {id:'marcha',name:'Marcha ativa e articulações',category:'aquecimento',level:1,gear:'corpo',focus:['geral'],pattern:'aquecimento',sets:1,dose:'3–5 min',time:true,why:'Elevar gradualmente a temperatura corporal.',steps:['Marche no lugar em ritmo confortável.','Faça movimentos suaves de ombros, tornozelos e quadril.'],caution:'Evite movimentos que provoquem dor.'},
  {id:'gato-vaca',name:'Mobilidade gato-vaca',category:'mobilidade',level:1,gear:'corpo',focus:['quadril','tronco'],pattern:'mobilidade',sets:2,dose:'6–8 ciclos',why:'Explorar movimentos controlados da coluna.',steps:['Apoie mãos e joelhos no chão.','Alterne lentamente entre flexão e extensão confortáveis.'],caution:'Não force amplitude nem trabalhe com dor irradiada.'},
  {id:'quadril90',name:'Troca de quadril 90/90',category:'mobilidade',level:1,gear:'corpo',focus:['quadril','guarda'],pattern:'mobilidade',sets:2,dose:'6 por lado',why:'Ganhar controle ativo das rotações do quadril.',steps:['Sente com os joelhos dobrados a 90 graus.','Troque lentamente o lado dos joelhos mantendo postura confortável.'],caution:'Reduza a amplitude se houver desconforto no quadril ou lombar.'},
  {id:'toracica',name:'Rotação torácica em quatro apoios',category:'mobilidade',level:1,gear:'corpo',focus:['tronco'],pattern:'mobilidade',sets:2,dose:'6 por lado',why:'Trabalhar mobilidade torácica e controle.',steps:['Em quatro apoios, coloque uma mão na nuca.','Gire o tronco suavemente sem puxar o pescoço.'],caution:'Faça amplitudes pequenas se necessário.'},
  {id:'respirar',name:'Respiração diafragmática',category:'recuperacao',level:1,gear:'corpo',focus:['geral'],pattern:'respiracao',sets:2,dose:'60 s',time:true,why:'Desacelerar ao final da sessão.',steps:['Fique deitado ou sentado confortavelmente.','Respire de forma tranquila, sem prender o ar.'],caution:'Interrompa em caso de tontura ou falta de ar.'},
  {id:'prancha',name:'Prancha frontal',category:'forca',level:1,gear:'corpo',focus:['tronco','guarda'],pattern:'core',sets:3,dose:'15–25 s',time:true,why:'Estabilidade do tronco.',steps:['Apoie antebraços e pontas dos pés; use joelhos se necessário.','Mantenha respiração livre e coluna neutra.'],caution:'Interrompa se houver dor lombar.'},
  {id:'lateral',name:'Prancha lateral (ajoelhada)',category:'forca',level:1,gear:'corpo',focus:['tronco','base'],pattern:'core',sets:3,dose:'15–25 s/lado',time:true,why:'Resistir à inclinação lateral do tronco.',steps:['Apoie um antebraço e o joelho inferior.','Eleve o quadril e sustente sem prender o ar.'],caution:'Não faça se houver dor no ombro.'},
  {id:'deadbug',name:'Dead bug',category:'forca',level:1,gear:'corpo',focus:['tronco','guarda'],pattern:'core',sets:3,dose:'6–10 por lado',why:'Controle de tronco com braços e pernas em movimento.',steps:['Deite de costas e eleve braços e pernas.','Estenda lentamente membros opostos sem perder o controle do tronco.'],caution:'Reduza a alavanca se a lombar incomodar.'},
  {id:'bird-dog',name:'Bird dog',category:'forca',level:1,gear:'corpo',focus:['tronco','base'],pattern:'core',sets:3,dose:'6 por lado',why:'Coordenação e estabilidade.',steps:['Em quatro apoios, estenda braço e perna opostos.','Segure 2 segundos sem girar o quadril.'],caution:'Execute somente na amplitude confortável.'},
  {id:'flexao-parede',name:'Flexão inclinada na parede',category:'forca',level:1,gear:'corpo',focus:['empurrar','base'],pattern:'empurrar',sets:3,dose:'8–12',why:'Fortalecimento gradual de peitoral e tríceps.',steps:['Posicione as mãos na parede na altura do peito.','Flexione os cotovelos e empurre de volta controladamente.'],caution:'Não force punhos ou ombros.'},
  {id:'flexao',name:'Flexão de braços',category:'forca',level:2,gear:'corpo',focus:['empurrar','base'],pattern:'empurrar',sets:3,dose:'6–12',why:'Força de empurrar.',steps:['Mãos um pouco além da largura dos ombros.','Desça com controle e empurre mantendo o corpo alinhado.'],caution:'Use apoio elevado para reduzir a dificuldade.'},
  {id:'flexao-tempo',name:'Flexão com descida lenta',category:'forca',level:3,gear:'corpo',focus:['empurrar'],pattern:'empurrar',sets:3,dose:'5–8',why:'Trabalhar controle e força.',steps:['Desça por aproximadamente 3 segundos.','Suba sem perder o alinhamento.'],caution:'Evite se não domina a flexão convencional.'},
  {id:'agachamento-caixa',name:'Sentar e levantar de um banco',category:'forca',level:1,gear:'corpo',focus:['pernas','base'],pattern:'perna',sets:3,dose:'8–12',why:'Força de pernas com amplitude ajustável.',steps:['Sente e levante de banco firme sem impulso exagerado.','Mantenha os pés apoiados.'],caution:'Não utilize banco instável.'},
  {id:'agachamento',name:'Agachamento livre',category:'forca',level:2,gear:'corpo',focus:['pernas','base'],pattern:'perna',sets:3,dose:'8–12',why:'Força de membros inferiores.',steps:['Afaste os pés em posição confortável.','Agache dentro da amplitude controlada e retorne.'],caution:'Reduza amplitude e volume em caso de dor.'},
  {id:'afundo',name:'Afundo com apoio',category:'forca',level:2,gear:'corpo',focus:['pernas','base','quedas'],pattern:'perna',sets:3,dose:'6–10/lado',why:'Estabilidade unilateral e força de pernas.',steps:['Segure apoio firme se preciso.','Flexione suavemente joelhos e retorne.'],caution:'Evite impactos e perda de equilíbrio.'},
  {id:'ponte-gluteo',name:'Ponte de glúteos no chão',category:'forca',level:1,gear:'corpo',focus:['quadril','guarda'],pattern:'quadril',sets:3,dose:'10–15',why:'Ativação de glúteos e extensão de quadril.',steps:['Deite com joelhos dobrados e pés apoiados.','Eleve quadril de forma lenta, sem hiperestender a lombar.'],caution:'Interrompa se a lombar incomodar.'},
  {id:'ponte-uni',name:'Ponte de glúteos unilateral',category:'forca',level:3,gear:'corpo',focus:['quadril','guarda'],pattern:'quadril',sets:3,dose:'6–10/lado',why:'Força unilateral de quadril.',steps:['Parta da ponte simples.','Eleve uma perna, mantendo o quadril nivelado.'],caution:'Faça somente após dominar a ponte bilateral.'},
  {id:'toalha',name:'Aperto de toalha',category:'forca',level:1,gear:'corpo',focus:['pegada','guarda'],pattern:'pegada',sets:3,dose:'20–30 s',time:true,why:'Resistência de pegada, sem usar ancoragem.',steps:['Enrole uma toalha nas mãos.','Aperte de modo firme e confortável e relaxe ao final.'],caution:'Evite se houver dor nos dedos ou tendões.'},
  {id:'remada-isom',name:'Remada isométrica com toalha sob os pés',category:'forca',level:1,gear:'corpo',focus:['puxar','pegada'],pattern:'puxar',sets:3,dose:'15–25 s',time:true,why:'Treinar tensão de puxada sem barra.',steps:['Sente com os joelhos levemente flexionados e a toalha sob os pés.','Puxe as pontas em direção ao tronco enquanto os pés resistem.'],caution:'Não faça movimentos bruscos ou prenda a respiração.'},
  {id:'escapula',name:'Retração escapular em pé',category:'forca',level:1,gear:'corpo',focus:['puxar','tronco'],pattern:'puxar',sets:3,dose:'10–15',why:'Controle dos músculos da parte alta das costas.',steps:['Em pé, mantenha braços junto ao corpo.','Aproxime suavemente as escápulas e solte.'],caution:'Evite elevar ou contrair demais o pescoço.'},
  {id:'shrimp',name:'Fuga de quadril (shrimp)',category:'drill',level:2,gear:'corpo',focus:['guarda','quadril'],pattern:'drill',sets:3,dose:'5–8/lado',why:'Coordenação do movimento usado nas fugas e ajustes de guarda.',steps:['Deite de costas com joelhos dobrados.','Empurre o solo e desloque quadril lateralmente sem pressa.'],caution:'Evite caso cause sintomas na lombar.'},
  {id:'technical-stand',name:'Levantada técnica',category:'drill',level:2,gear:'corpo',focus:['quedas','base'],pattern:'drill',sets:3,dose:'5/lado',why:'Levantar protegendo base e equilíbrio.',steps:['Sente com uma mão e o pé contrário apoiados.','Eleve quadril, recolha a perna livre e levante com controle.'],caution:'Faça devagar; use apoio se necessário.'},
  {id:'base-shift',name:'Troca de base no solo',category:'drill',level:1,gear:'corpo',focus:['passagem','base'],pattern:'drill',sets:3,dose:'6 por lado',why:'Controle e transferência de peso.',steps:['Em quatro apoios, transfira suavemente o peso.','Mude a posição de base sem perder estabilidade.'],caution:'Não aplique pressão excessiva nos punhos.'},
  {id:'sprawl',name:'Sprawl controlado',category:'drill',level:3,gear:'corpo',focus:['quedas','condicionamento'],pattern:'drill',sets:3,dose:'5–8',why:'Coordenação de defesa de queda.',steps:['Em pé, apoie as mãos no chão e leve os pés para trás.','Volte de modo controlado, sem bater o quadril no chão.'],caution:'Evite com dor lombar, no punho ou sobrecarga excessiva.'},
  {id:'stepup',name:'Subida em degrau baixo',category:'forca',level:1,gear:'corpo',focus:['pernas','quedas'],pattern:'perna',sets:3,dose:'8/lado',why:'Força e estabilidade unilateral.',steps:['Suba em degrau estável e baixo.','Desça devagar, mantendo o controle.'],caution:'Use apoio e altura baixa.'},
  {id:'caminhada',name:'Caminhada em ritmo confortável',category:'condicionamento',level:1,gear:'corpo',focus:['condicionamento'],pattern:'cardio',sets:1,dose:'10–20 min',time:true,why:'Construir base aeróbica de baixo impacto.',steps:['Escolha ritmo que permita conversar.','Diminua a intensidade caso fique ofegante demais.'],caution:'Interrompa diante de tontura, falta de ar anormal ou dor no peito.'},
  {id:'intervalo-marcha',name:'Marcha intervalada',category:'condicionamento',level:1,gear:'corpo',focus:['condicionamento'],pattern:'cardio',sets:5,dose:'40 s / 40 s leve',time:true,why:'Introdução ao trabalho intervalado.',steps:['Alterne 40 s de marcha ativa e 40 s mais leves.','Mantenha esforço moderado.'],caution:'Em dia de fadiga intensa, prefira descanso.'},
  {id:'saltitos',name:'Polichinelos sem salto',category:'condicionamento',level:1,gear:'corpo',focus:['condicionamento','base'],pattern:'cardio',sets:3,dose:'30–45 s',time:true,why:'Condicionamento leve e coordenação.',steps:['Abra e feche as pernas alternadamente, sem saltar.','Mova os braços em ritmo controlado.'],caution:'Diminua a cadência se houver incômodo.'},
  {id:'barra',name:'Barra fixa assistida',category:'forca',level:2,gear:'barra',focus:['puxar','pegada'],pattern:'puxar',sets:3,dose:'4–8',why:'Força específica de puxada.',steps:['Use apoio para reduzir o peso sustentado.','Puxe com controle e desça lentamente.'],caution:'Use barra instalada para seu peso e apoio baixo apropriado, estável e compatível com a altura. Não salte, não improvise. Peça orientação se não domina o movimento; não force mãos ou ombros.'},
  {id:'suspensao',name:'Suspensão na barra',category:'forca',level:2,gear:'barra',focus:['pegada','puxar'],pattern:'pegada',sets:3,dose:'10–20 s',time:true,why:'Resistência de pegada e ombros.',steps:['Segure barra estável e mantenha escápulas controladas.','Apoie os pés para reduzir carga se necessário.'],caution:'Não use em estruturas improvisadas.'},
  {id:'remada-elastico',name:'Remada com elástico',category:'forca',level:1,gear:'barra',focus:['puxar','pegada'],pattern:'puxar',sets:3,dose:'10–15',why:'Puxada horizontal com resistência ajustável.',steps:['Use a ancoragem própria para o elástico conforme manual, na altura adequada.','Traga cotovelos para trás mantendo ombros relaxados; devolva a tensão lentamente.'],caution:'Verifique fixação, faixa e acessórios. Não use maçaneta ou móvel; evite a trajetória de retorno perto do rosto. Siga limite de extensão do fabricante.'},
  {id:'pallof',name:'Pallof press com elástico',category:'forca',level:2,gear:'barra',focus:['tronco','base'],pattern:'core',sets:3,dose:'8/lado',why:'Resistir à rotação do tronco.',steps:['Com elástico lateralmente ancorado, fique em pé.','Estenda os braços à frente sem girar o tronco.'],caution:'Use ancoragem própria para o elástico, conforme manual; não fixe em maçaneta ou móvel. Inspecione a faixa, mantenha longe do rosto e não force rotações.'},
  {id:'remada-maquina',name:'Remada sentada na máquina',category:'musculacao',level:1,gear:'academia',focus:['puxar','pegada'],pattern:'puxar',sets:3,dose:'8–12',why:'Força de puxada com carga controlada.',steps:['Ajuste banco e pegada à sua altura.','Puxe e devolva o peso com controle.'],caution:'Use carga que preserve técnica; peça orientação presencial.'},
  {id:'puxada',name:'Puxada alta na polia',category:'musculacao',level:1,gear:'academia',focus:['puxar','pegada'],pattern:'puxar',sets:3,dose:'8–12',why:'Força vertical de puxada.',steps:['Ajuste a máquina e segure a barra.','Traga em direção ao peito sem inclinar demais.'],caution:'Evite puxar atrás da nuca.'},
  {id:'supino',name:'Supino com halteres',category:'musculacao',level:2,gear:'academia',focus:['empurrar'],pattern:'empurrar',sets:3,dose:'8–10',why:'Desenvolver força de empurrar.',steps:['Deite no banco e estabilize os ombros.','Empurre halteres com controle, sem perder alinhamento.'],caution:'Peça auxílio com carga elevada.'},
  {id:'legpress',name:'Leg press com amplitude confortável',category:'musculacao',level:1,gear:'academia',focus:['pernas','base'],pattern:'perna',sets:3,dose:'8–12',why:'Força de pernas com apoio.',steps:['Ajuste banco e amplitude que mantenham a lombar apoiada.','Empurre controladamente sem travar os joelhos.'],caution:'Evite amplitudes que arredondem a lombar.'},
  {id:'terra-romeno',name:'Levantamento romeno leve',category:'musculacao',level:3,gear:'academia',focus:['quadril','pernas'],pattern:'quadril',sets:3,dose:'6–10',why:'Força posterior de quadril.',steps:['Com halteres leves, faça movimento de quadril para trás.','Mantenha coluna neutra e volte.'],caution:'Exige técnica orientada; evite com sintomas lombares.'},
  {id:'farmer',name:'Caminhada com halteres',category:'musculacao',level:2,gear:'academia',focus:['pegada','tronco'],pattern:'pegada',sets:3,dose:'20–30 s',time:true,why:'Pegada e estabilidade sob carga.',steps:['Segure halteres leves a moderados.','Caminhe com passos controlados e postura estável.'],caution:'Evite cargas elevadas com dor na coluna.'},
  {id:'bike',name:'Bicicleta ergométrica leve',category:'condicionamento',level:1,gear:'academia',focus:['condicionamento'],pattern:'cardio',sets:1,dose:'10–20 min',time:true,why:'Condicionamento aeróbico com baixo impacto.',steps:['Ajuste banco e postura.','Pedale mantendo esforço confortável.'],caution:'Interrompa se houver sintomas anormais.'}
];

export const EXERCISES = [...LEGACY_EXERCISES,...HOME_EXERCISES];
export const BY_ID = Object.fromEntries(EXERCISES.map(e=>[e.id,e]));
export const LABELS = {
 style:{guarda:'Guarda e raspagens',passagem:'Passagem e controle',quedas:'Quedas e luta em pé',geral:'Preparação geral'},
 goal:{forca:'Força e estabilidade',resistencia:'Resistência',mobilidade:'Mobilidade e movimento'},
 level:{iniciante:'Iniciante',intermediario:'Intermediário',avancado:'Avançado'},
 gear:{corpo:'Peso corporal',barra:'Barra ou elástico (confira requisitos)',academia:'Equipamento específico',halter:'Pesos de mão',elastico:'Elástico longo',mini:'Mini band'},
 category:{aquecimento:'Aquecimento',forca:'Força',musculacao:'Musculação',drill:'Drill de BJJ',mobilidade:'Mobilidade',condicionamento:'Condicionamento',recuperacao:'Recuperação'}
};
const L = {iniciante:1, intermediario:2, avancado:3};
const accessible = {corpo:['corpo'],barra:['corpo','barra'],academia:['corpo','barra','academia']};
const styleDrills = {guarda:['shrimp','ponte-gluteo','quadril90'],passagem:['base-shift','technical-stand','quadril90'],quedas:['technical-stand','stepup','base-shift'],geral:['base-shift','ponte-gluteo','quadril90']};
const patterns = {
 forca: [ ['puxar','pegada','core'], ['perna','empurrar','quadril'], ['puxar','perna','core'] ],
 resistencia: [ ['cardio','perna','empurrar'], ['puxar','core','cardio'], ['cardio','quadril','pegada'] ],
 mobilidade: [ ['mobilidade','core','quadril'], ['mobilidade','perna','puxar'], ['mobilidade','core','empurrar'] ]
};
const prefer = {
 puxar:['remada-maquina','remada-elastico','barra','remada-isom','escapula'],
 pegada:['farmer','suspensao','toalha'],
 empurrar:['supino','flexao-tempo','flexao','flexao-parede'],
 perna:['legpress','afundo','agachamento','stepup','agachamento-caixa'],
 quadril:['terra-romeno','ponte-uni','ponte-gluteo'],
 core:['pallof','lateral','deadbug','bird-dog','prancha'],
 cardio:['bike','intervalo-marcha','saltitos','caminhada'],
 mobilidade:['quadril90','toracica','gato-vaca']
};
// Legacy recovery does not create new recommendations. Old workouts without a saved
// snapshot keep the same exercise IDs when reopened or when the profile is edited.
function legacySafe(ex, profile) {
 if (!ex) return false;
 if (!accessible[profile.equipment]?.includes(ex.gear)) return false;
 if (ex.level > (L[profile.level] || 1)) return false;
 if (profile.caution && ['terra-romeno','sprawl','ponte-uni','shrimp'].includes(ex.id)) return false;
 return true;
}
function legacyPick(pattern, profile, used = new Set()) {
 const pool = prefer[pattern] || [];
 // A escolha de preferências muda conforme a estrutura e o nível do aluno.
 return pool.map(id=>BY_ID[id]).find(ex=>legacySafe(ex,profile) && !used.has(ex.id)) ||
   LEGACY_EXERCISES.find(ex=>ex.pattern===pattern && legacySafe(ex,profile) && !used.has(ex.id)) || null;
}
export function legacyWorkoutPlan(profile) {
 const p = {...DEFAULT_PROFILE,...profile};
 const recovery = p.readiness<=2;
 if (recovery) {
  const ids = p.readiness===1 ? ['respirar','gato-vaca','quadril90'] : ['marcha','gato-vaca','quadril90','respirar'];
  return {recovery:true,why:p.readiness===1?'Energia muito baixa: a proposta é descanso ou movimentos leves opcionais.':'Energia reduzida: somente mobilidade leve, se estiver bem.',days:[{title:'Recuperação opcional',subtitle:'Sem treino de força ou intervalado',items:ids.map(id=>BY_ID[id])}]};
 }
 const count=Math.min(3,Math.max(2,Number(p.days)||2));
 const days=[];
 for (let i=0;i<count;i++) {
  const used = new Set();
  const items = [BY_ID['marcha']]; used.add('marcha');
  const dayPattern=patterns[p.goal]?.[i] || patterns.forca[i];
  for (const slot of dayPattern) {
   const ex=legacyPick(slot,p,used);
   if(ex){items.push(ex);used.add(ex.id);}
  }
  const drills = styleDrills[p.style] || styleDrills.geral;
  const drill=drills.map(id=>BY_ID[id]).find(ex=>legacySafe(ex,p) && !used.has(ex.id));
  if(drill){items.push(drill);used.add(drill.id);}
  const cool=['quadril90','toracica','gato-vaca'].map(id=>BY_ID[id]).find(ex=>legacySafe(ex,p)&&!used.has(ex.id));
  if(cool)items.push(cool);
  days.push({title:['Sessão A · Força e controle','Sessão B · Movimento e resistência','Sessão C · Complementar'][i],subtitle:'Intercale com recuperação e seus treinos de tatame',items});
 }
 return {recovery:false,why:'Plano inicial indicativo. Ajuste volume, esforço e pausas à sua recuperação.',days};
}

const HOME_PREFER={
 puxar:['remada-halter-apoiada','remada-halter-dois','remada-faixa-solo','remada-elastico','remada-maquina','puxada','barra','abre-faixa','rosca-halter-uni','rosca-faixa','rosca-martelo-uni','remada-isom','auto-puxada','escapula'],
 pegada:['suitcase-halter','farmer','suspensao','toalha','fecha-maos'],
 empurrar:['supino-solo-uni','supino-solo-dois','supino','flexao-tempo','flexao','flexao-joelhos','flexao-parede','triceps-halter-apoio','triceps-faixa','elevacao-lateral-halter'],
 perna:['goblet-halter','agacha-faixa','legpress','passo-mini','afundo','agachamento','stepup','agachamento-caixa','meio-agachamento','panturrilha-bilateral','isometria-parede','extensao-joelho-sentado'],
 quadril:['levantamento-romeno-uni','dobradica-faixa','terra-romeno','ponte-mini','concha-mini','abducao-mini-sentada','ponte-uni','ponte-marcha','ponte-gluteo','concha-livre','abducao-lateral','dobradica-livre'],
 core:['pallof','lateral','deadbug','bird-dog','prancha','prancha-parede'],
 cardio:['bike','intervalo-marcha','passo-lateral','saltitos','caminhada'],
 mobilidade:['quadril90','toracica','gato-vaca','escapula-parede']
};
const HOME_PATTERNS={
 forca:[['puxar','empurrar','perna','quadril','core'],['perna','empurrar','puxar','quadril','pegada'],['puxar','perna','core','pegada']],
 resistencia:[['cardio','perna','empurrar','puxar'],['puxar','core','cardio','quadril'],['cardio','perna','empurrar','pegada']],
 mobilidade:patterns.mobilidade
};
const CAUTION_IDS=new Set(['terra-romeno','sprawl','ponte-uni','shrimp',...EXTRA_CAUTION_IDS]);
export function safe(ex, profile={}){
 return !!ex&&equipmentCompatible(ex,profile)&&ex.level<=(L[profile.level]||1)&&!(profile.caution&&CAUTION_IDS.has(ex.id));
}
export function pick(pattern,profile,used=new Set(),avoid=new Set(),variant=0){
 const ids=HOME_PREFER[pattern]||[];
 const available=[...new Set([...ids,...EXERCISES.filter(e=>e.pattern===pattern).map(e=>e.id)])].map(id=>BY_ID[id]).filter(e=>safe(e,profile)&&!used.has(e.id)&&!avoid.has(e.id));
 if(!available.length)return null;
 // Vary within the first few suitable choices rather than inventing equipment or loading.
 return available[Math.min(Math.max(0,Number(variant)||0),Math.min(2,available.length-1))];
}
export function makePlan(profile,{avoid=new Set()}={}){
 const p={...DEFAULT_PROFILE,...profile};
 const ok=e=>safe(e,p)&&!avoid.has(e.id);
 if(p.readiness<=2){
  const ids=p.readiness===1?['respirar','gato-vaca','quadril90']:['marcha','gato-vaca','quadril90','respirar'];
  return {recovery:true,why:p.readiness===1?'Energia muito baixa: descanso ou movimentos leves opcionais.':'Energia reduzida: somente movimentos leves, se estiver bem.',days:[{title:'Recuperação opcional',subtitle:'Sem treino de força ou intervalado',items:ids.map(id=>BY_ID[id]).filter(ok)}]};
 }
 const days=[],count=Math.min(3,Math.max(2,Number(p.days)||2));
 for(let i=0;i<count;i++){
  const items=[],used=new Set();
  const add=e=>{if(e&&ok(e)&&!used.has(e.id)){items.push(e);used.add(e.id)}};
  add(BY_ID.marcha);
  for(const pattern of (HOME_PATTERNS[p.goal]||HOME_PATTERNS.forca)[i])add(pick(pattern,p,used,avoid,i%2));
  add((styleDrills[p.style]||styleDrills.geral).map(id=>BY_ID[id]).find(e=>ok(e)&&!used.has(e.id)));
  add(['quadril90','toracica','gato-vaca','respirar'].map(id=>BY_ID[id]).find(e=>ok(e)&&!used.has(e.id)));
  days.push({title:['Sessão A · Força e controle','Sessão B · Movimento e resistência','Sessão C · Complementar'][i],subtitle:'Intercale com recuperação e seus treinos de tatame',items});
 }
 return {recovery:false,why:'Sugestão baseada somente nos equipamentos confirmados, nível e objetivo informados. Ajuste volume, esforço e pausas à sua recuperação; não prescreve carga em kg.',days};
}

const validHistoryDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const boundedNumber=(v,max)=>((typeof v==='number')||(typeof v==='string'&&v.trim()!==''))&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const optionalText=(v,max)=>v===undefined||(typeof v==='string'&&v.length<=max);
const validItems=items=>Array.isArray(items)&&items.length<=100&&items.every(i=>i&&typeof i==='object'&&!Array.isArray(i)&&(i.done===undefined||boundedNumber(i.done,1000))&&(i.planned===undefined||boundedNumber(i.planned,1000))&&optionalText(i.id,100)&&optionalText(i.name,200)&&optionalText(i.dose,200)&&validSeries(i.series,i.done));
// Só para sessão local em andamento; o backup deliberadamente não restaura a sessão ativa.
export function validActiveWorkout(w,profileDays=3){
 if(w===undefined||w===null)return true;
 if(typeof w!=='object'||Array.isArray(w)||!Number.isInteger(w.index)||w.index < -1||w.index>100)return false;
 if(w.day!==undefined&&(!w.day||typeof w.day!=='object'||typeof w.day.title!=='string'||w.day.title.length>200||!Array.isArray(w.day.ids)||!w.day.ids.length||w.day.ids.length>100||!w.day.ids.every(id=>typeof id==='string'&&Object.hasOwn(BY_ID,id))))return false;
 if(!w.day&&(w.index<0||w.index>=profileDays))return false;
 if(w.day?.sets!==undefined&&(!Array.isArray(w.day.sets)||w.day.sets.length!==w.day.ids.length||w.day.sets.some(n=>!Number.isInteger(n)||n<1||n>10)))return false;
 if(!w.completed||typeof w.completed!=='object'||Object.keys(w.completed).length>100||Object.entries(w.completed).some(([k,v])=>!/^\d{1,2}$/.test(k)||!Number.isInteger(v)||v<0||v>100))return false;
 for(const k of ['startedAt','resumeAt','elapsedMs','restUntil'])if(w[k]!==undefined&&(typeof w[k]!=='number'||!Number.isFinite(w[k])||w[k]<0))return false;
 return validPhysicalDraft(w.draftV1,w)&&(w.paused===undefined||typeof w.paused==='boolean')&&(w.rest===undefined||(Number.isInteger(w.rest)&&w.rest>=0&&w.rest<=3600));
}
export function validateSession(session) {
 return session && session.type==='fisico' && Number.isFinite(session.duration) && session.duration>=1 && session.duration<=300 && validItems(session.items);
}
export function summarize(history, now = new Date()) {
 const start=new Date(now);start.setDate(start.getDate()-29);const first=isoLocalDate(start),last=isoLocalDate(now);
 const recent=history.filter(s=>typeof s.date==='string'&&s.date>=first&&s.date<=last);
 const bjj=recent.filter(s=>s.type==='bjj'); const phys=recent.filter(s=>s.type==='fisico');
 return {bjj:bjj.length,physical:phys.length,minutes:recent.reduce((n,s)=>n+(Number(s.duration)||0),0),rounds:bjj.reduce((n,s)=>n+(Number(s.rounds)||0),0)};
}
export function isoLocalDate(date = new Date()) { const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');return `${y}-${m}-${d}`; }
export function validateImport(data) {
 if (!data || data.schema!==VERSION || !data.profile || typeof data.profile!=='object' || !Array.isArray(data.history)) return false;
 if (!validCustomRoutine(data.customRoutine,BY_ID)||!validBeltState(data.belt) || !validTechState(data.techniques) || !validGameplan(data.gameplan) || !validInjuries(data.injuries) || !validPlan(data.plan) || !validPlanHistory(data.planHistory)) return false;
 if (data.skills!==undefined && (!data.skills || typeof data.skills!=='object' || Array.isArray(data.skills) || Object.keys(data.skills).length>20 || Object.values(data.skills).some(n=>!Number.isInteger(n)||n<0||n>6))) return false;
 const p=data.profile;
 if (typeof p.name!=='string' || p.name.length>48 ||
     !Object.keys(LABELS.style).includes(p.style) ||
     !Object.keys(LABELS.goal).includes(p.goal) ||
     !Object.keys(LABELS.level).includes(p.level) ||
     !['corpo','barra','academia'].includes(p.equipment) ||
     !validGearInventory(p.gearInventory) ||
     !['branca','azul','roxa','marrom','preta','outro'].includes(p.belt) ||
     ![2,3].includes(p.days) || ![1,2,3,4,5].includes(p.readiness) ||
     typeof p.caution!=='boolean') return false;
 if (data.history.length>30000 || data.history.some(s=>
     !s || !['bjj','fisico'].includes(s.type) ||
     !validHistoryDate(s.date) ||
     (s.id!==undefined&&s.id!==null&&s.id!==''&&(typeof s.id!=='string'||s.id.length>100)) ||
     !boundedNumber(s.duration,300) ||
     (s.note!==undefined && (typeof s.note!=='string'||s.note.length>1000)) ||
     (s.title!==undefined && (typeof s.title!=='string'||s.title.length>100)) ||
     (s.items!==undefined && !validItems(s.items)) ||
     (s.rounds!==undefined && (!Number.isInteger(s.rounds)||s.rounds<0||s.rounds>30)) ||
     (s.rpe!==undefined && (!Number.isInteger(s.rpe)||s.rpe<1||s.rpe>10)) ||
     !validBjjSession(s)
 )) return false;
 const ids=data.history.map(s=>s.id).filter(Boolean);if(new Set(ids).size!==ids.length)return false;
 return true;
}
