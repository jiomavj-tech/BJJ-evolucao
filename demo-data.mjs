/** Dados fixos e exclusivamente fictícios desta demonstração. Nenhuma leitura de armazenamento. */
import {auditPlan} from './plan-audit.mjs';
import {monthReport} from './reports.mjs';
export const DEMO_REFERENCE=new Date(2026,11,12,20,0,0);
export const DEMO_HISTORY=Object.freeze([
 {id:'demo-bjj-1',type:'bjj',date:'2026-12-07',title:'Guarda e raspagens (exemplo)',duration:60,rounds:3,rpe:6,kind:'kimono',sweeps:1,passes:1,takedowns:0,worked:['g-fechada','p-toreando'],given:[],taken:[],submissionsRecorded:true},
 {id:'demo-fis-2',type:'fisico',date:'2026-12-08',title:'Sessão física curta (exemplo)',duration:20,rpe:4,items:[{id:'bird-dog',done:2,planned:2,dose:'6 por lado'}]},
 {id:'demo-fis-1',type:'fisico',date:'2026-12-09',title:'Força e estabilidade (exemplo)',duration:30,rpe:5,items:[{id:'prancha',done:2,planned:3,dose:'20 s'}]},
 {id:'demo-bjj-2',type:'bjj',date:'2026-12-10',title:'Revisão técnica (exemplo)',duration:45,worked:['g-fechada'],note:'Anotação ilustrativa.',submissionsRecorded:false},
 {id:'demo-bjj-3',type:'bjj',date:'2026-12-11',title:'Aula de estudo (exemplo)',duration:60,rounds:0,rpe:4,kind:'nogi',sweeps:0,passes:0,takedowns:0,worked:['d-lateral'],given:[],taken:[],submissionsRecorded:true}
]);
const slot=(id,kind,day,start,end)=>({id,kind,days:[day],start,end});
export const DEMO_PLAN=Object.freeze({
 id:'demo-plan',name:'Semana ilustrativa',start:'2026-12-07',end:'2026-12-13',length:'semana',
 slots:[slot('seg','bjj',1,'19:00','20:00'),slot('qua','fisico',3,'12:00','12:30'),slot('sex','bjj',5,'19:00','20:00'),slot('sab','bjj',6,'09:00','10:00'),slot('dom','bjj',0,'09:00','10:00')],
 log:{'2026-12-07|seg':{s:'feito',id:'demo-bjj-1'},'2026-12-09|qua':{s:'feito',id:'demo-fis-1'},'2026-12-12|sab':{s:'nao',r:'trabalho'}}
});
export function demoSummary(){
 const now=new Date(DEMO_REFERENCE);
 return {audit:auditPlan(DEMO_PLAN,DEMO_HISTORY,now),report:monthReport(DEMO_HISTORY,'2026-12',now)};
}
