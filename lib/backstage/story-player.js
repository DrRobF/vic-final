// Generic story player and toolkit. Content, dialogue, roles and budgets are supplied by a pack.
import {useEffect,useState} from 'react';
export const createStoryState=story=>({revision:story.revision,nodeId:story.first,visited:[],transcript:[],answers:{},evidence:[],hired:false,notes:'',messages:[],interactions:[]});
export function currentNode(story,state){return story.nodes.find(n=>n.id===state?.nodeId)||story.nodes.find(n=>n.id===story.first)}
export function fillText(s,state){return String(s||'').replaceAll('{name}',state?.answers?.application?.name||'manager')}
export function enterNode(story,state,next,values={},label){
 const n=currentNode(story,state);
 if(n.routes){const match=n.routes.find(r=>r.keywords.some(k=>String(state.answers?.application?.[r.field]||'').toLowerCase().includes(k)));next=match?.next||n.defaultNext||next;}
 if(n.interviewRoute){const done=new Set([...state.visited,n.id]);next=n.interviewRoute.questions.find(id=>!done.has(id))||n.interviewRoute.after;}
 const dest=story.nodes.find(x=>x.id===next);
 if(!dest)return state;
 const answers=n.form?{...state.answers,[n.form.id]:values}:state.answers;
 let evidence=state.evidence||[];
 if(n.form?.evidence){
  let check=null;
  if(n.form.expectedCents!==undefined){
   const value=String(values.answer||'').trim().replace(/^\$/,'').replace(/,/g,'');
   if(/^\d+(\.\d{1,2})?$/.test(value))check=Math.round(Number(value)*100)===n.form.expectedCents;
  }
  evidence=[...evidence,{id:n.id,skill:n.form.skill,phase:'baseline',mode:Object.values(values).some(Boolean)?'independent-attempt':'not-attempted',response:values,correct:check,at:new Date().toISOString(),mastery:false}];
 }
 const hired=state.hired||dest.action==='hire'||n.action==='hire';
 return {...state,nodeId:dest.id,answers,evidence,hired,visited:[...state.visited,n.id],transcript:[...state.transcript,{speaker:n.speaker,text:fillText(n.text,state),choice:label||null}],messages:hired&&!state.hired?[...state.messages,{id:'hire',from:'Team',text:'Welcome aboard. The next chapter begins at our next rehearsal.'}]:state.messages};
}
export function StoryPanel({story,state,onChange,onFinish,onFormChange,paused=false}){
 const n=currentNode(story,state);
 const [expanded,setExpanded]=useState(true);
 const [history,setHistory]=useState(false);
 const [auto,setAuto]=useState(true);
 const [draft,setDraft]=useState({});
 const [warning,setWarning]=useState('');
 const [inspect,setInspect]=useState(null);
 const [talk,setTalk]=useState(null);
 const [topic,setTopic]=useState(null);
 const [reply,setReply]=useState('');
 const [replySaved,setReplySaved]=useState(false);
 const conversation=story.conversations?.[talk];
 const interaction=(kind,detail)=>onChange({...state,interactions:[...(state.interactions||[]),{kind,nodeId:n.id,...detail,at:new Date().toISOString()}]},'story_interaction');
 const values=draft[n.id]||{};
 const next=(id,label,vals={})=>{setWarning('');setHistory(false);setInspect(null);setTalk(null);setTopic(null);setReply('');setReplySaved(false);onChange(enterNode(story,state,id,vals,label));};
 useEffect(()=>{if(!auto||paused||history||!expanded||n.form||n.choices||n.inspect||n.explore||n.adaptive||talk||inspect||n.terminal||!n.next)return;const timer=setTimeout(()=>next(n.next,'Continue'),Math.max(2400,Math.min(12000,1300+fillText(n.text,state).length*45)));return()=>clearTimeout(timer)},[auto,paused,history,expanded,n.id,talk,inspect]);
 const send=()=>{
  const vals=Object.fromEntries(n.form.fields.map(f=>[f.id,String(values[f.id]||'').trim()]));
  if(n.form.fields.some(f=>!vals[f.id])){setWarning('Complete the fields, or use the skip option if available.');return;}
  next(n.next,n.form.button,vals);
 };
 return <section className={'storyDeck '+(expanded?'':'collapsed')} aria-label="Story conversation">
 <header><div><span className="eyebrow">{story.location} · {n.sceneTitle||story.id}</span><strong>{n.speaker}</strong></div><div className="storyActions"><button className="ghost" aria-pressed={auto} onClick={()=>setAuto(!auto)}>{auto?'Pause auto':'Auto-play'}</button><button className="ghost" onClick={()=>setHistory(!history)} aria-expanded={history}>Conversation log</button><button className="ghost" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded}>{expanded?'Minimize':'Expand'}</button></div></header>
 {expanded&&<div className="storyBody">{history&&<div className="history">{state.transcript.length?state.transcript.map((t,i)=><p key={i}><b>{t.speaker}</b> {t.text}{t.choice&&<small> · {t.choice}</small>}</p>):<p>Conversation just started.</p>}</div>}
 <p className="spoken" aria-live="polite">{fillText(n.text,state)}</p>
 {n.contextField&&state.answers?.application?.[n.contextField]&&<div className="kitRow"><small>From your application</small><p>{state.answers.application[n.contextField]}</p></div>}
 {n.inspect&&<div className="storyButtons"><button className="ghost" onClick={()=>{setInspect(inspect?null:n.inspect);if(!inspect)interaction('inspect',{objectId:n.inspect.id})}}>{inspect?'Put the photo down':n.inspect.label}</button></div>}
 {inspect&&<div className="kitRow"><strong>{inspect.title}</strong><p>{inspect.text}</p></div>}
 {n.explore&&<div className="kitRow"><strong>Who's nearby?</strong><div className="storyButtons">{story.actors.map(a=><button key={a.id} onClick={()=>{setTalk(a.id);setTopic(null);setReply('');setReplySaved(false);interaction('approach',{actorId:a.id})}}>{a.name}</button>)}</div>{conversation&&<><p>{conversation.name}</p><div className="storyButtons">{conversation.topics.map((t,i)=><button key={i} onClick={()=>{setTopic(i);setReplySaved(false);interaction('conversation',{actorId:talk,topic:t[0]})}}>{t[0]}</button>)}</div>{topic!==null&&<><p className="spoken">{conversation.topics[topic][1]}</p><div className="storyForm"><label>Say something (optional)<textarea value={reply} onChange={e=>{setReply(e.target.value);setReplySaved(false)}} maxLength={500}/></label><button disabled={!reply.trim()||replySaved} onClick={()=>{interaction('character_reply',{actorId:talk,text:reply.trim()});setReplySaved(true)}}>Record reply</button>{replySaved&&<p className="formHint">Reply recorded. Live character response is not connected yet.</p>}</div></>}</>}</div>}
 {n.adaptive&&<div className="kitRow"><strong>Your application</strong>{Object.entries(state.answers?.application||{}).map(([k,v])=><p key={k}>{v}</p>)}</div>}
 {n.form&&<div className="storyForm" key={n.id}><p className="formHint">Fictional character information only. Do not enter real identifying information.</p>{n.form.fields.map(f=><label key={f.id}>{f.label}{f.type==='textarea'?<textarea rows={3} maxLength={f.max||600} value={values[f.id]||''} onFocus={()=>onFormChange?.(true)} onBlur={()=>onFormChange?.(false)} onChange={e=>setDraft({...draft,[n.id]:{...values,[f.id]:e.target.value}})}/>:<input maxLength={f.max||200} value={values[f.id]||''} onFocus={()=>onFormChange?.(true)} onBlur={()=>onFormChange?.(false)} onChange={e=>setDraft({...draft,[n.id]:{...values,[f.id]:e.target.value}})}/>}</label>)}{warning&&<p role="alert" className="formHint">{warning}</p>}<div className="storyButtons"><button className="primary" onClick={send}>{n.form.button} →</button>{n.optional||n.form.id!=='application'&&<button className="ghost" onClick={()=>next(n.next,'Skipped',Object.fromEntries(n.form.fields.map(f=>[f.id,''])))}>Continue for now</button>}</div></div>}
 {n.choices&&<div className="storyButtons">{n.choices.map(c=><button key={c.next} onClick={()=>next(c.next,c.label)}>{c.label}</button>)}</div>}
 {!n.form&&!n.choices&&!n.terminal&&<button className="primary" onClick={()=>next(n.next,n.continueLabel||'Continue')}>{n.continueLabel||'Continue'} →</button>}
 {n.terminal&&<div className="storyButtons"><button className="primary" onClick={onFinish}>Finish opening →</button><span className="formHint">Next chapter is not yet implemented.</span></div>}
 </div>}
 </section>
}
export function ManagerKit({story,state,tool,onClose,onChange,arrived,distance,location,destination}){
 const p=story.profile;
 const [draft,setDraft]=useState(state.notes||'');
 const currency=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
 const name=story.tools.find(t=>t.id===tool)?.label||tool;
 const [selectedTopic,setSelectedTopic]=useState(null);
 return <aside className="tool kitPanel" role="dialog" aria-label={name}><header><div><span className="eyebrow">MANAGER KIT</span><h2>{name}</h2></div><button className="ghost" onClick={onClose}>Close ×</button></header>
 {tool==='vic'&&<><p className="vicSpeech">{state.hired?story.vic.hired:arrived?story.vic.general:story.vic.welcome}</p><p className="formHint">Scripted companion for this build. Live AI isn't connected; Vic will never answer an independent assessment.</p></>}
 {tool==='notes'&&<><label className="noteLabel">Your personal notebook<textarea rows={8} maxLength={5000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ideas, things to remember, plans…"/></label><button className="primary" onClick={()=>onChange({...state,notes:draft},'notebook_saved')}>Save notebook</button><p className="formHint" role="status">{draft===(state.notes||'')?'Saved in this browser.':'Unsaved changes.'}</p></>}
 {tool==='messages'&&<>{state.messages?.length?state.messages.map(m=><div className="kitRow" key={m.id}><strong>{m.from}</strong><p>{m.text}</p></div>):<p>No messages yet.</p>}<p className="formHint">Incoming story messages only. External messaging is not enabled.</p></>}
 {tool==='people'&&<div>{story.actors.map(a=><div className="kitRow" key={a.id}><strong>{a.name} <small>· {a.role}</small></strong><p>{arrived?a.detail:'Contact details become available at the rehearsal garage.'}</p>{arrived&&story.conversations?.[a.id]?.topics?.map((t,i)=><button key={i} onClick={()=>{setSelectedTopic({actor:a.name,text:t[1]});onChange({...state,interactions:[...(state.interactions||[]),{kind:'contact_conversation',actorId:a.id,topic:t[0],at:new Date().toISOString()}]},'story_interaction')}}>{t[0]}</button>)}</div>)}{selectedTopic&&<div className="kitRow"><strong>{selectedTopic.actor}</strong><p>{selectedTopic.text}</p></div>}</div>}
 {tool==='map'&&<><div className="miniMap" aria-label="Schematic route map"><span>{location}</span><div className="mapRoute"><i/><b/><i/></div><strong>{destination}</strong></div><p>{arrived?'You have reached your destination.':distance+' m to your destination.'}</p></>}
 {tool==='inventory'&&<>{story.inventory.map(i=><div className="kitRow" key={i.id}><strong>{i.name}</strong><p>{i.detail}</p></div>)}<p className="formHint">Tools are unlocked through the story.</p></>}
 {tool==='profile'&&<><h3>{p.name}</h3><p>{p.genre} · {p.stage}</p><p>Role: {state.hired?p.roleAfter:p.roleBefore}</p><div className="kitRow"><strong>Original music</strong>{p.songs.map(s=><p key={s}>{s}</p>)}</div><p className="formHint">Song recordings will be added later.</p></>}
 {tool==='funds'&&<>{state.hired?<><div className="balance"><small>{p.fundsLabel}</small><strong>{currency(p.balanceCents)}</strong></div><p>No transactions recorded. Cable, strings and picks were discussed, not purchased.</p><p className="formHint">Fictional funds; nothing can be purchased yet.</p></>:<p>The account becomes available when the team hires you.</p>}</>}
 </aside>
}
