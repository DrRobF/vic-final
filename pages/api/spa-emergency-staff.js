import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { matchStaff } from '../../lib/staff-attendance.mjs'
import { schoolClock } from '../../lib/assistant-principal-rules.mjs'

const SCHOOL='823743d7-467a-45ef-9473-4bcbd74f1d61'
export const config={api:{bodyParser:{sizeLimit:'2kb'}}}
async function q(request){const {data,error}=await request;if(error)throw error;return data||[]}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed'})}
 const secret=process.env.SPA_VIC_DASHBOARD_SECRET,provided=req.headers['x-spa-dashboard-secret']
 if(!secret||typeof provided!=='string'||Buffer.byteLength(secret)!==Buffer.byteLength(provided)||!timingSafeEqual(Buffer.from(secret),Buffer.from(provided)))return res.status(401).json({error:'Unauthorized'})
 const date=schoolClock(new Date(),'America/New_York').date
 if(req.body?.date!==date)return res.status(400).json({error:'Only current school day is available'})
 try{
 const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
 const [staff,punches,sheet,links,marks]=await Promise.all([
 q(db.from('ap_staff').select('id,display_name').eq('school_id',SCHOOL).eq('active',true).limit(1000)),
 q(db.from('ap_punches').select('staff_id,clock_in,clock_out').eq('school_id',SCHOOL).eq('day',date).limit(1000)),
 q(db.from('ap_attendance').select('staff_key,clock_in,clock_out').eq('school_id',SCHOOL).eq('day',date).limit(1000)),
 q(db.from('ap_sheet_links').select('kind,aliases,last_synced_at,last_error').eq('school_id',SCHOOL).eq('kind','attendance')),
 q(db.from('ap_day_marks').select('staff_id,kind').eq('school_id',SCHOOL).eq('day',date).limit(1000))
 ])
 if(!staff.length||staff.length>=1000||punches.length>=1000||sheet.length>=1000||marks.length>=1000)throw Error('Incomplete staff records')
 const aliases=Object.assign({},...links.map(l=>l.aliases||{}))
 const rows=staff.map(s=>{
 const punch=punches.find(p=>p.staff_id===s.id)
 const fallback=links.some(l=>l.last_synced_at&&!l.last_error)?sheet.filter(p=>matchStaff(p.staff_key,staff,aliases)?.id===s.id):[]
 const mark=marks.find(m=>m.staff_id===s.id)
 const legacy=punch?null:fallback.length===1?fallback[0]:null
 const record=punch||legacy
 const valid=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(t)
 const clockIn=valid(record?.clock_in)?record.clock_in:''
 const clockOut=valid(record?.clock_out)?record.clock_out:''
 let status='unconfirmed'
 if(record&&((record.clock_in&&!clockIn)||(record.clock_out&&!clockOut)||(!clockIn&&clockOut)||(clockIn&&clockOut&&clockOut<=clockIn)))status='review'
 else if(clockIn)status=clockOut?'out':'in'
 else if(mark?.kind==='present')status='marked_present'
 else if(['sick','personal','excused','unpaid'].includes(mark?.kind))status='reported_absent'
 return {teacher:s.display_name,clockIn,clockOut,status,source:punch?'AskVic':legacy?'Synced legacy log':mark?'Office record':'No record'}
 })
 return res.json({date,updatedAt:new Date().toISOString(),rows})
 }catch{ return res.status(503).json({error:'Staff attendance unavailable'}) }
}
