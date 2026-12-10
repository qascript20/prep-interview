import banks from '../content/question-banks.json' with {type:'json'};
import {hasSubscription} from './billing.mjs';
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const technicalQuestions=questions=>questions.filter(item=>item.round==='technical');
const companies=banks.companies.map(({id,name,context,questions})=>({id,name,context,questionCount:technicalQuestions(questions).length}));
const common=technicalQuestions(banks.common);
const companyQuestions=banks.companies.flatMap(item=>technicalQuestions(item.questions));
export async function questionBankRoute(env,user,{scope='common',company='all'}={}){
 if(!['common','company'].includes(scope)||scope==='company'&&company!=='all'&&!companies.some(item=>item.id===company))return json({error:'Choose an available question bank and company.'},400);
 let pro=false;try{pro=await hasSubscription(env,user);}catch{if(scope==='company')return json({error:'Pro access could not be verified. Please try again shortly.',questions:[]},503);}
 const meta={scope,plan:pro?'pro':'basic',companies,counts:{common:common.length,company:companyQuestions.length},provenance:banks.provenance};
 if(scope==='common')return json({...meta,questions:common});
 if(!pro)return json({...meta,error:'Company-specific questions are included in Pro. The common question bank is available on Basic.',code:'pro_required',questions:[]},402);
 return json({...meta,company,questions:banks.companies.filter(item=>company==='all'||item.id===company).flatMap(item=>technicalQuestions(item.questions))});
}
