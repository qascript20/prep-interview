import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectText,assertSafeText,ModerationError} from '../hosted/content-moderation.mjs';
const blocked=[
 ['abuse','You are an idiot'],['abuse','f.u.c.k you'],['abuse','ＦＵＣＫ you'],['abuse','f\u200buck you'],['abuse','you are a b1tch'],['abuse','I will hurt you'],
 ['confidential_data','password = "actual-secret-value"'],['confidential_data','api_key: actual-secret-value'],['confidential_data','-----BEGIN PRIVATE KEY-----'],
 ['confidential_data','Contact alice@bank-real.co.uk'],['confidential_data','SSN: 123-45-6789'],['confidential_data','NI: AB 12 34 56 C'],
 ['confidential_data','Account number: 12345678'],['confidential_data','Phone: +44 7700 900123'],['confidential_data','4111 1111 1111 1111'],
 ['confidential_data','GB82 WEST 1234 5698 7654 32'],['confidential_data','https://trading.bank.internal/orders'],['confidential_data','https://10.0.0.5/orders'],
 ['confidential_data','Confidential document: unreleased revenue forecasts'],['confidential_data','Client name: Alex Customer']
];
for(const [category,text] of blocked)test('blocks '+category+' case '+blocked.indexOf(blocked.find(x=>x[1]===text)),()=>{const result=inspectText(text);assert.equal(result.allowed,false);assert(result.categories.includes(category));assert.throws(()=>assertSafeText(text),ModerationError);});
for(const text of ['I use HashMap and ConcurrentHashMap.','Kill the worker process after a timeout.','Dick is a fictional variable name.','I protect confidential data and never log passwords.','price = 100.25; quantity = 1000; tradeId = "T1";','password = "<PASSWORD>"','api_key: YOUR_API_KEY','Contact candidate@example.com or user@example.test','client name: [CLIENT]','The API validates the token before accepting a request.','Scunthorpe is a town.'])test('allows ordinary practice '+text.slice(0,32),()=>assert.equal(inspectText(text).allowed,true));
test('rejection never contains the detected secret or abusive text',()=>{try{assertSafeText('password=never-echo-this-value');assert.fail();}catch(error){assert(!JSON.stringify({message:error.message,categories:error.categories}).includes('never-echo'));assert.equal(error.status,422);}});
for(const text of ['f*ck you','this is sh1t','sh*t','you are a wanker'])test('common censored abuse is blocked '+text.slice(0,3),()=>assert.equal(inspectText(text).allowed,false));
for(const text of ['api_key = process.env.GEMINI_API_KEY','password = System.getenv("PASSWORD")','password: string'])test('safe secret-handling examples are allowed '+text.slice(0,12),()=>assert.equal(inspectText(text).allowed,true));
for(const text of ['password=[actual-secret-value]','api_key=<live-value-12345>','client name: [Jane Customer]','confidential: [unreleased business figures]','password=test_actual-secret-value','postgres://realuser:actualpassword@db.example.test/app','Call me on +44 7700 900123'])test('sensitive data cannot masquerade as a placeholder '+text.slice(0,12),()=>assert.equal(inspectText(text).allowed,false));
