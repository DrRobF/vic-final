import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
const SCHOOL='823743d7-467a-45ef-9473-4bcbd74f1d61'
export const config={api:{bodyParser:{sizeLimit:'4kb'}}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'})}
 const secret=process.env.SPA_VIC_DASHBOARD_SECRET,provided=req.headers['x-spa-dashboard-secret']
 if(!secret||typeof provided!=='string'||Buffer.byteLength(secret)!==Buffer.byteLength(provided)||!timingSafeEqual(Buffer.from(secret),Buffer.from(provided)))return res.status(401).json({error:'Unauthorized'})
 const email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():''
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return res.status(400).json({error:'Invalid account'})
 try{
  const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data:staff,error}=await db.from('ap_staff').select('id').eq('school_id',SCHOOL).eq('active',true).eq('email',email).in('role',['teacher','support','other'])
  if(error)throw error
  if(staff?.length!==1)return res.json({matched:false,walkthroughs:[],assignments:[]})
  const staffId=staff[0].id
  const [w,a]=await Promise.all([
   db.from('ap_walkthroughs').select('id,observer_name,subject,strength,next_step,shared_feedback,feedback_shared_at,created_at').eq('school_id',SCHOOL).eq('staff_id',staffId).not('feedback_shared_at','is',null).order('feedback_shared_at',{ascending:false}).limit(100),
   db.from('ap_path_assignments').select('id,topic,note,due_date,source,learning_path_id,created_at').eq('school_id',SCHOOL).eq('staff_id',staffId).order('created_at',{ascending:false}).limit(100)
  ])
  if(w.error||a.error)throw w.error||a.error
  const pathIds=(a.data||[]).map(x=>x.learning_path_id).filter(Boolean)
  const p=pathIds.length?await db.from('educator_learning_paths').select('id,status,assignment_id').in('id',pathIds):{data:[],error:null}
  if(p.error)throw p.error
  const assignments=(a.data||[]).map(x=>({id:x.id,topic:x.topic,note:x.note,due_date:x.due_date,source:x.source,created_at:x.created_at,status:p.data?.find(y=>y.id===x.learning_path_id&&y.assignment_id===x.id)?.status==='completed'?'completed':x.learning_path_id?'started':'not started'}))
  const weeks=Array.isArray(req.body?.weeks)?req.body.weeks.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)).slice(0,2):[]
  let lessonPlans=null
  if(weeks.length){
   const result=await db.from('lesson_weeks').select('week_of').eq('school_id',SCHOOL).eq('staff_id',staffId).in('week_of',weeks).in('status',['submitted','reviewed']).limit(1000)
   if(!result.error)lessonPlans=weeks.map(week=>({week,submitted:result.data.some(p=>p.week_of===week)}))
  }
  return res.json({matched:true,walkthroughs:w.data||[],assignments,lessonPlans})
 }catch(e){console.error('spa dashboard bridge',e?.message);return res.status(503).json({error:'Feedback temporarily unavailable'})}
}
