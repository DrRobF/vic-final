import {timingSafeEqual} from 'node:crypto'
import {createClient} from '@supabase/supabase-js'
const SCHOOL='823743d7-467a-45ef-9473-4bcbd74f1d61'
export const config={api:{bodyParser:{sizeLimit:'4kb'}}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'})}
 const secret=process.env.SPA_VIC_DASHBOARD_SECRET,provided=req.headers['x-spa-dashboard-secret']
 if(!secret||typeof provided!=='string'||Buffer.byteLength(secret)!==Buffer.byteLength(provided)||!timingSafeEqual(Buffer.from(secret),Buffer.from(provided)))return res.status(401).json({error:'Unauthorized'})
 const week=req.body?.week,next=req.body?.nextWeek
 if(![week,next].every(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)))return res.status(400).json({error:'Invalid week'})
 const priorDate=new Date(week+'T12:00:00Z');if(!Number.isFinite(priorDate.getTime()))return res.status(400).json({error:'Invalid week'});priorDate.setUTCDate(priorDate.getUTCDate()-7);const previous=priorDate.toISOString().slice(0,10)
 const schoolDate=value=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value))
 try{
 const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
 const [staff,plans,walks,assigned,completed]=await Promise.all([
 db.from('ap_staff').select('id,display_name,auth_user_id,role,active').eq('school_id',SCHOOL),
 db.from('lesson_weeks').select('staff_id,week_of').eq('school_id',SCHOOL).in('week_of',[previous,week,next]).in('status',['submitted','reviewed']).limit(1000),
 db.from('ap_walkthroughs').select('id,staff_id,created_at').eq('school_id',SCHOOL).gte('created_at',previous+'T00:00:00-04:00').lt('created_at',next+'T00:00:00-05:00').order('created_at',{ascending:false}).limit(1000),
 db.from('ap_path_assignments').select('id,staff_id,topic,due_date,created_at,learning_path_id').eq('school_id',SCHOOL).order('created_at',{ascending:false}).limit(1000),
 db.from('ap_path_suggestions').select('id',{count:'exact',head:true}).eq('school_id',SCHOOL).eq('status','pending')
 ])
 for(const r of [staff,plans,walks,assigned,completed])if(r.error)throw r.error
 const ids=(assigned.data||[]).map(x=>x.learning_path_id).filter(Boolean)
 const paths=ids.length?await db.from('educator_learning_paths').select('id,status,assignment_id').in('id',ids):{data:[],error:null}
 if(paths.error)throw paths.error
 const teachers=(staff.data||[]).filter(t=>t.role==='teacher'&&t.active).map(t=>({name:t.display_name,joined:!!t.auth_user_id,previous:(plans.data||[]).some(p=>p.staff_id===t.id&&p.week_of===previous),current:(plans.data||[]).some(p=>p.staff_id===t.id&&p.week_of===week),next:(plans.data||[]).some(p=>p.staff_id===t.id&&p.week_of===next)}))
 const names=new Map((staff.data||[]).map(t=>[t.id,t.display_name]))
 const visits=(walks.data||[]).map(w=>({id:w.id,name:names.get(w.staff_id)||'Staff member',date:schoolDate(w.created_at)})).filter(w=>w.date>=previous&&w.date<next)
 const assignments=(assigned.data||[]).map(a=>{const p=paths.data.find(p=>p.id===a.learning_path_id&&p.assignment_id===a.id);return {id:a.id,name:names.get(a.staff_id)||'Staff member',topic:a.topic,dueDate:a.due_date,status:p?.status==='completed'?'completed':p?.status==='started'?'started':'not_started'}})
 return res.json({teachers,walkthroughs:visits.filter(w=>w.date>=week).length,previousWalkthroughs:visits.filter(w=>w.date<week).length,visits,assignments,assigned:assignments.length,started:assignments.filter(a=>a.status==='started').length,completed:assignments.filter(a=>a.status==='completed').length,suggestions:completed.count})
 }catch(e){console.error('spa leadership metrics',e?.message);return res.status(503).json({error:'Metrics unavailable'})}
}
