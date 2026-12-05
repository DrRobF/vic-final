import { claimLessonRequest } from '../../../lib/lesson-rate-limit'
import { respond, outputText, providerFailure } from '../../../lib/openai.mjs'
import { lessonFailure } from '../../../lib/lesson-behavior.mjs'
import catalogue from '../../../data/lesson-standards.json'
import { requireLessonEducator } from '../../../lib/lesson-designer-auth'
import { normalizeLessonInput, lessonGenerationInput, lessonSchema, buildLessonInstructions, validateLessonPlan, materializeLessonPlan, planAsText } from '../../../lib/lesson-designer.mjs'
import { isUuid, WEEK_USER_REQUEST_LIMIT } from '../../../lib/lesson-week.mjs'
import { worksheetSettings, worksheetSchema, worksheetInstructions, materializeWorksheet, validateWorksheet } from '../../../lib/lesson-worksheet.mjs'
export const config={api:{bodyParser:{sizeLimit:'160kb'}},maxDuration:180}
export default async function handler(req,res) {
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed.'})}
 try {
  const auth=await requireLessonEducator(req)
  if(auth.error)return res.status(auth.status).json({error:auth.error})
  let input;try{input=normalizeLessonInput(req.body?.kind==='worksheet'?{...req.body,preserveExisting:false,startingPoint:'new'}:req.body,catalogue)}catch(e){return res.status(400).json({error:e.message})}
  const worksheet=req.body?.kind==='worksheet'
  let settings,lesson;try{if(worksheet){lesson=validateLessonPlan(req.body?.plan,input);settings=worksheetSettings(req.body,input)}}catch(e){return res.status(400).json({error:e.message})}
  if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:'Lesson generation is temporarily unavailable. Please try again later.'})
  // A request that belongs to the teacher's own saved week may use the higher week-building burst.
  let userLimit
  if(isUuid(req.body?.weekId)){const {data:week}=await auth.admin.from('lesson_weeks').select('id').eq('id',req.body.weekId).eq('user_id',auth.user.id).maybeSingle();if(week)userLimit=WEEK_USER_REQUEST_LIMIT}
  if(!await claimLessonRequest(auth,{userLimit})){res.setHeader('Retry-After','600');return res.status(429).json({error:'VIC is handling a lot of requests. Please try again later. Your saved lesson is still available.'})}
  const deadline=Date.now()+150000
  // A rejection used to end the draft on the spot. The shared helper retries a busy or broken
  // provider inside whatever time is left, and reports WHY when it still cannot be done.
  async function requestDraft(retryNote=''){
   const left=Math.max(1,deadline-Date.now())
   const result=await respond('lessonPlan',{store:false,max_output_tokens:10000,instructions:(worksheet?worksheetInstructions():buildLessonInstructions())+retryNote,input:JSON.stringify(worksheet?{lesson,lessonText:planAsText(lesson,input),input,settings}:lessonGenerationInput(input)),text:{format:{type:'json_schema',name:worksheet?'student_worksheet':'lesson_plan',strict:true,schema:worksheet?worksheetSchema(settings):lessonSchema(input.sections,input.standards,input)}}},{timeoutMs:left,budgetMs:left})
   if(!result.response.ok){
    const failure=providerFailure(result,{kept:worksheet?'Your lesson is unchanged.':'Your previous draft is still saved.'})
    console.error('Lesson provider failed',{status:failure.status,code:failure.code,reason:failure.reason,model:result.model})
    return {failure}
   }
   return {data:result.data,output:outputText(result.data)}
  }
  let result=await requestDraft()
  if(result.failure)return res.status(502).json({error:result.failure.error,code:result.failure.code})
  let {data,output}=result
  if(worksheet){try{const sheet=validateWorksheet(materializeWorksheet(JSON.parse(output),settings));const source=lesson.displayEdits?.kit_sourceMaterial??lesson.teachingKit?.sourceMaterial;if(input.subject==='reading'&&source){for(const version of sheet.versions)version.passage=source;validateWorksheet(sheet)}return res.status(200).json({worksheet:sheet,createdAt:new Date().toISOString()})}catch(error){console.error('Worksheet validation failed',{status:data?.status,reason:error.message});return res.status(502).json({error:'The worksheet was incomplete. Try fewer questions or one classroom version.'})}}
  let plan
  // One quality check failure is usually a bad roll, not a bad request: retry once, telling the model exactly what was wrong.
  try{plan=validateLessonPlan(materializeLessonPlan(JSON.parse(output),input),input,true)}
  catch(firstError){
   console.warn('Lesson draft validation failed, retrying once',{status:data?.status,reason:firstError.message})
   const retry=Date.now()<deadline-20000?await requestDraft(`\nRETRY: your previous draft was rejected by the quality check with this exact reason: "${firstError.message}" Fix that specific problem and return a complete lesson that satisfies every rule above.`):null
   if(retry&&!retry.failure){data=retry.data;output=retry.output}
   if(retry?.failure)return res.status(502).json({error:retry.failure.error,code:retry.failure.code})
   if(!retry){const failure=lessonFailure(firstError,data);console.error('Lesson draft validation failed, no time to retry',{code:failure.code,reason:firstError.message});return res.status(502).json(failure)}
   try{plan=validateLessonPlan(materializeLessonPlan(JSON.parse(output),input),input,true)}
   catch(error){const failure=lessonFailure(error,data);console.error('Lesson draft validation failed after retry',{status:data?.status,code:failure.code,first:firstError.message,reason:error.message});return res.status(502).json(failure)}
  }
  console.info('Lesson generation completed',{durationMs:Date.now()-(deadline-150000),outputTokens:data?.usage?.output_tokens,sections:input.sections.length,sessions:input.sessions})
  return res.status(200).json({plan,input,createdAt:new Date().toISOString()})
 } catch(error) {
  console.error('Lesson Designer request failed',{name:error?.name})
  return res.status(error?.name==='TimeoutError'?504:500).json({error:error?.name==='TimeoutError'?'The lesson service took longer than expected and could not finish. Your previous draft is still saved.':'Could not create this lesson right now. Please try again.'})
 }
}
