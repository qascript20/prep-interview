// Local, deterministic checks. Never send rejected content to an external classifier.
export const MODERATION_VERSION='2026-11-25.1';
export const safetySettings=['HARM_CATEGORY_HARASSMENT','HARM_CATEGORY_HATE_SPEECH','HARM_CATEGORY_SEXUALLY_EXPLICIT','HARM_CATEGORY_DANGEROUS_CONTENT'].map(category=>({category,threshold:'BLOCK_MEDIUM_AND_ABOVE'}));
export class ModerationError extends Error{
 constructor(categories,source='input'){
  super(categories.includes('unreviewed_audio')?'Raw audio is not accepted. Use on-device dictation, review its text, then send your answer.':source==='output'?'Nova’s response was withheld by the content checks. Your question is unchanged; try again.':categories.includes('confidential_data')?'Please remove confidential or personal data and use fictional placeholders before sending. Your interview access is unchanged.':'Please rephrase your message without abusive or threatening language. Your interview access is unchanged.');
  this.name='ModerationError';this.code='content_blocked';this.categories=categories;this.status=422;
 }
}
const normalise=value=>String(value).normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,'');
const placeholder=value=>{
 const clean=value.trim().replace(/^["'`]|["'`,;]$/g,'');
 const marker='(?:REDACTED|PLACEHOLDER|API_KEY|ACCESS_TOKEN|REFRESH_TOKEN|TOKEN|PASSWORD|SECRET|CLIENT|CUSTOMER|NAME|EMAIL|PHONE|ADDRESS|ACCOUNT_NUMBER|IBAN|VALUE)';
 return /^(?:\*+|x{3,}|redacted|placeholder|dummy|example|test)$/i.test(clean)||new RegExp('^(?:<'+marker+'>|\\['+marker+'\\]|(?:YOUR|SAMPLE|FAKE|EXAMPLE|TEST)_'+marker+'|\\$\\{'+marker+'\\})$','i').test(clean);
};
const profanity=/\b(?:fuck(?:ing|er|ers|ed|s)?|motherfuck\w*|cunt\w*|bitch(?:es)?|asshole\w*|shit(?:ty|ting|head|s)?|bullshit|bastard(?:s)?|wanker(?:s)?|dumbass(?:es)?|nigg(?:er|ers|a|as)|faggot\w*)\b/i;
const abuse=value=>{
 const text=normalise(value).toLowerCase(),decoded=text.replace(/[014357@$!]/g,c=>({'0':'o','1':'i','4':'a','3':'e','5':'s','7':'t','@':'a','$':'s','!':'i'}[c]));
 const deobfuscated=decoded.replace(/\b(?:[a-z][.\s_*\-]){2,}[a-z]\b/g,m=>m.replace(/[^a-z]/g,''));
 return /\bf[\W_]*[u*@][\W_]*c?[\W_]*k\b|\bf[\W_]{1,3}ck\b|\bsh[\W_]+t\b/i.test(text)||profanity.test(text)||profanity.test(decoded)||profanity.test(deobfuscated)||/\b(?:you(?:'re| are)?|he is|she is|they are)\s+(?:an?\s+)?(?:idiot|moron|worthless|stupid)\b/i.test(text)||/\b(?:i(?:'ll| will)|we(?:'ll| will)|going to)\s+(?:kill|rape|hurt|murder)\s+(?:you|him|her|them)\b/i.test(text);
};
function luhn(value){const digits=value.replace(/\D/g,'');if(digits.length<13||digits.length>19||/^(\d)\1+$/.test(digits))return false;let sum=0,double=false;for(let i=digits.length-1;i>=0;i--){let n=Number(digits[i]);if(double&&(n*=2)>9)n-=9;sum+=n;double=!double;}return sum%10===0;}
function confidential(value){
 const text=normalise(value);
 if(/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----|\bAKIA[A-Z0-9]{16}\b|\bAIza[\w-]{30,}\b|\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{12,}\b|\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}\b|\bxox[baprs]-[A-Za-z0-9-]{15,}\b|\bgh[pousr]_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/.test(text))return true;
 const labelled=/\b(?:password|passwd|pwd|api[ _-]?key|access[ _-]?token|refresh[ _-]?token|client[ _-]?secret|secret(?:[ _-]?key)?|authorization)\s*["']?\s*[:=]\s*(?:Bearer\s+)?(["'`]?[^\s,;]+["'`]?)/gi;
 for(const match of text.matchAll(labelled))if(!placeholder(match[1])&&!/^(?:null|undefined|true|false|string|process\.env\.[A-Z_][A-Z0-9_]*|System\.getenv\(.+\)|os\.environ(?:\[.+\]|\.get\(.+\)))$/i.test(match[1]))return true;
 for(const match of text.matchAll(/\b[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})\b/gi))if(!/(?:^|\.)(?:example\.(?:com|org|net)|[^.]+\.(?:test|example|invalid))$/i.test(match[1]))return true;
 if(/\b[a-z][a-z0-9+.-]*:\/\/[^\s/@:]+:[^\s/@]+@/i.test(text))return true;
 if(/(?:^|[\s(])\+\d[\d ()-]{8,18}\d\b/.test(text))return true;
 if(/\b\d{3}-\d{2}-\d{4}\b|\b[A-CEGHJ-PR-TW-Z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/i.test(text))return true;
 if(/\b(?:passport(?: number)?|national insurance(?: number)?|social security(?: number)?|account number|routing number|sort code|phone(?: number)?|mobile(?: number)?)\s*[:=]\s*["']?(?:\+?\d[\d ()-]{5,}\d|[A-Z]{1,3}\d{6,})/i.test(text))return true;
 for(const match of text.matchAll(/\b(?:\d[ -]?){12,18}\d\b/g))if(luhn(match[0]))return true;
 if(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){11,30}\b/.test(text))return true;
 if(/\b(?:https?:\/\/)?[\w.-]+\.(?:internal|corp|local)(?:\b|\/)|\b(?:https?:\/\/)(?:10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+)\b/i.test(text))return true;
 const labels=/\b(?:confidential(?: data| document)?|strictly confidential|client name|customer name|home address|proprietary source code)\s*[:=]\s*([^\n]+)/gi;
 for(const match of text.matchAll(labels))if(!placeholder(match[1]))return true;
 return false;
}
export function inspectText(value){const categories=[];if(abuse(value))categories.push('abuse');if(confidential(value))categories.push('confidential_data');return {allowed:!categories.length,categories,version:MODERATION_VERSION};}
export function assertSafeText(value,source='input'){const result=inspectText(value);if(!result.allowed)throw new ModerationError(result.categories,source);return value;}
export const moderationBody=error=>({error:error.message,code:error.code,categories:error.categories,retryable:true});
