import {BUILTIN_FORMATS,validateFormat} from '../shared/resume-formats.mjs';
import {assertSafeText,ModerationError,moderationBody} from './content-moderation.mjs';
const sql=(db,q,...args)=>db.prepare(q).bind(...args);
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store'}});
const id=value=>typeof value==='string'&&/^[a-zA-Z0-9-]{16,80}$/.test(value);
export async function resumeFormatsRoute(env,user,body=null){
 if(!user)return json({error:'Sign in to save and load your formats.'},401);
 if(body===null){const records=(await sql(env.DB,'SELECT id,name,definition,updated_at FROM resume_formats WHERE user_id=? ORDER BY updated_at DESC',user).all()).results;return json({builtins:BUILTIN_FORMATS,custom:records.map(row=>({...JSON.parse(row.definition),id:row.id,builtin:false,updatedAt:row.updated_at})),maxSaved:100});}
 if(body.operation==='delete'){if(!id(body.id))return json({error:'Choose one of your saved formats.'},400);const row=await sql(env.DB,'DELETE FROM resume_formats WHERE id=? AND user_id=? RETURNING id',body.id,user).first();return row?json({deleted:true}):json({error:'Saved format not found.'},404);}
 if(body.operation!=='save')return json({error:'Choose save or delete.'},400);
 let definition;try{definition=validateFormat(body.format);assertSafeText(definition.name);}catch(error){return error instanceof ModerationError?json(moderationBody(error),422):json({error:error.message},400);}
 const key=body.id||crypto.randomUUID();if(!id(key))return json({error:'Choose a valid format identifier.'},400);
 const now=new Date().toISOString(),row=await sql(env.DB,'INSERT INTO resume_formats(id,user_id,name,definition,updated_at) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM resume_formats WHERE user_id=?)<100 OR EXISTS(SELECT 1 FROM resume_formats WHERE user_id=? AND id=?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,definition=excluded.definition,updated_at=excluded.updated_at WHERE resume_formats.user_id=excluded.user_id RETURNING id',key,user,definition.name,JSON.stringify(definition),now,user,user,key).first();
 return row?json({format:{...definition,id:key,builtin:false,updatedAt:now}},201):json({error:'This format could not be saved. You can keep up to 100 formats; remove an unused one if needed.'},409);
}
