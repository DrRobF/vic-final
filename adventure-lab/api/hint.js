// Disabled by default. This endpoint is for authenticated adult lab review only.
// Use a dedicated OpenAI key in the separate Adventures Vercel project, never
// AskVic's production credentials or shared student data. No database access.
import { timingSafeEqual } from 'node:crypto';
import { respond, outputText } from '../lib/openai.mjs';
const SUBJECTS = {
 math: 'Adding and subtracting unlike fractions. Rename with a common denominator; do not change the value.',
 reading: 'Writing a claim supported by logical reasons and evidence, with elaboration and transitions.',
 science: 'Comparing properties of solids, liquids, and gases: mass, volume, shape and temperature.',
 socialstudies: 'Historical navigation: the compass helps determine direction, the astrolabe helps estimate latitude, and charts describe routes.'
};
const WORLDS = new Set(['mars','sports','music','wildlife']);
function equal(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y)}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed.'})}
 if(process.env.ADVENTURES_AI_ENABLED!=='true'||!process.env.ADVENTURES_REVIEW_TOKEN||!process.env.OPENAI_API_KEY)
  return res.status(503).json({enabled:false,error:'Live AI is disabled in this isolated prototype. Use the prepared lesson hints.'});
 if(!equal(req.headers.authorization,'Bearer '+process.env.ADVENTURES_REVIEW_TOKEN))
  return res.status(403).json({error:'Adult reviewer authorization required.'});
 const body=req.body||{}, subject=body.subject,world=body.world;
 if(Object.keys(body).some(k=>!['subject','world'].includes(k))||!Object.hasOwn(SUBJECTS,subject)||!WORLDS.has(world))
  return res.status(400).json({error:'Choose an existing practice activity. No personal information or free-text input accepted.'});
 try {
  const result=await respond('vicChat',{store:false,max_output_tokens:400,instructions:'You are VIC, preparing one brief, age-appropriate Grade 5 practice hint for adult educator review. Use only the supplied verified concept. Do not introduce new facts, give an answer key, pretend to have assessed mastery, ask for personal information, or give hazardous instructions. This is a draft, not verified curriculum.',input:JSON.stringify({concept:SUBJECTS[subject],fictionalSetting:world})},{timeoutMs:12000});
  const hint=outputText(result.data).trim();
  if(!result.response.ok||!hint||result.data?.status==='incomplete')return res.status(502).json({error:'AI hint unavailable. Use the prepared lesson hint.'});
  return res.status(200).json({enabled:true,hint:hint.slice(0,800),model:result.model,reviewRequired:true});
 }catch{return res.status(502).json({error:'AI hint unavailable. Use the prepared lesson hint.'})}
}
