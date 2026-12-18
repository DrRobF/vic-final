// Generic story player and toolkit. Content, dialogue, roles and budgets are supplied by a pack.
import {useEffect,useMemo,useState} from 'react';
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
// Presentation only: keep the manuscript's nodes and authored text untouched.
const isPhone=n=>n.presentation==='phone'||n.speaker.startsWith('Vic');
const isInteractive=n=>!!(n.form||n.choices||n.inspect||n.explore||n.adaptive||n.terminal||n.action||n.routes||n.interviewRoute||isPhone(n));
export function collectBeat(story,state){
 const first=currentNode(story,state),nodes=[first];
 if(isInteractive(first))return nodes;
 for(let i=1;i<(story.presentation?.beatLimit||5);i++){
  const prev=nodes[nodes.length-1],n=story.nodes.find(x=>x.id===prev.next);
  if(!n||isInteractive(n)||n.sceneTitle!==first.sceneTitle||nodes.some(x=>x.id===n.id))break;
  nodes.push(n);
 }
 return nodes;
}
const shownText=(n,state)=>fillText(n.presentationText??n.text,state);
const actorColor=(story,name)=>story.actors.find(a=>a.name===name)?.color||'#d6e0e9';
const silent=n=>n.presentation==='reference';
const showName=n=>n.speaker!=='Scene';
export function StoryPanel({story,state,onChange,onFinish,onFormChange,paused=false,onSpeaker=()=>{},onFocusActor=()=>{},phoneRequest=0}){
 const beat=useMemo(()=>collectBeat(story,state),[story,state.nodeId]);
 const n=beat[0],last=beat[beat.length-1],phone=isPhone(n);
 const [expanded,setExpanded]=useState(true),[history,setHistory]=useState(false),[auto,setAuto]=useState(true),[voice,setVoice]=useState(false),[draft,setDraft]=useState({}),[warning,setWarning]=useState(''),[inspect,setInspect]=useState(null),[talk,setTalk]=useState(null),[topic,setTopic]=useState(null),[reply,setReply]=useState(''),[replySaved,setReplySaved]=useState(false),[lineIndex,setLineIndex]=useState(0),[phoneOpen,setPhoneOpen]=useState(false);
 const visible=beat.filter(x=>!silent(x));
 const active=visible[Math.min(lineIndex,Math.max(0,visible.length-1))];
 const values=draft[n.id]||{};
 const conversation=story.conversations?.[talk];
 const interaction=(kind,detail)=>onChange({...state,interactions:[...(state.interactions||[]),{kind,nodeId:n.id,...detail,at:new Date().toISOString()}]},'story_interaction');
 const reset=()=>{setWarning('');setHistory(false);setInspect(null);setTalk(null);setTopic(null);setReply('');setReplySaved(false);setLineIndex(0);setPhoneOpen(false)};
 const next=(id,label,vals={})=>{reset();onChange(enterNode(story,state,id,vals,label))};
 const advanceBeat=()=>{let nextState=state;for(const item of beat){if(!item.next)break;nextState=enterNode(story,nextState,item.next,{},'Continue')}reset();onChange(nextState)};
 const send=()=>{const vals=Object.fromEntries(n.form.fields.map(f=>[f.id,String(values[f.id]||'').trim()]));if(n.form.fields.some(f=>!vals[f.id])){setWarning('Complete the fields, or continue if available.');return}next(n.next,n.form.button,vals)};
 useEffect(()=>{setLineIndex(0);setPhoneOpen(false)},[n.id]);
 useEffect(()=>{if(phone&&phoneRequest)setPhoneOpen(true)},[phoneRequest]);
 useEffect(()=>{onSpeaker(!phone&&active&&active.speaker!=='Scene'?active.speaker:null);return()=>onSpeaker(null)},[active?.id,phone]);
 useEffect(()=>{
  if(!auto||paused||history||!expanded||isInteractive(n)||talk||inspect||!last.next)return;
  if(!active){const timer=setTimeout(advanceBeat,200);return()=>clearTimeout(timer)}
  const ms=Math.max(1700,Math.min(11000,900+shownText(active,state).length*(voice?62:48)));
  const timer=setTimeout(()=>{if(lineIndex+1<visible.length)setLineIndex(i=>i+1);else advanceBeat()},ms);
  return()=>clearTimeout(timer);
 },[auto,paused,history,expanded,n.id,lineIndex,voice]);
 useEffect(()=>{
  if(!voice||paused||history||!expanded||phone||!active||!showName(active)||!shownText(active,state)||typeof window==='undefined'||!window.speechSynthesis)return;
  const synth=window.speechSynthesis,u=new SpeechSynthesisUtterance(shownText(active,state));
  const voices=synth.getVoices().filter(v=>v.lang?.startsWith('en')&&v.localService);
  if(!voices.length)return;
  const ix=story.actors.findIndex(a=>a.name===active.speaker);
  u.voice=voices[Math.max(0,ix)%voices.length];u.rate=.94;u.pitch=1+(Math.max(0,ix)%3-1)*.1;
  synth.cancel();synth.speak(u);return()=>synth.cancel();
 },[active?.id,voice,paused,history,expanded,phone]);
 const fields=n.form&&<div className="storyForm" key={n.id}>{n.form.id==='application'||n.form.id==='intro'?<p className="formHint">Use fictional character information, not real identifying information.</p>:null}{n.form.fields.map(f=><label key={f.id}>{f.label}{f.type==='textarea'?<textarea rows={3} maxLength={f.max||600} value={values[f.id]||''} onFocus={()=>onFormChange?.(true)} onChange={e=>setDraft({...draft,[n.id]:{...values,[f.id]:e.target.value}})}/>:<input maxLength={f.max||200} value={values[f.id]||''} onFocus={()=>onFormChange?.(true)} onChange={e=>setDraft({...draft,[n.id]:{...values,[f.id]:e.target.value}})}/>}</label>)}{warning&&<p role="alert" className="formHint">{warning}</p>}<div className="storyButtons"><button className="primary" onClick={send}>{n.form.button} →</button>{(n.optional||n.form.id!=='application')&&<button className="ghost" onClick={()=>next(n.next,'Skipped',Object.fromEntries(n.form.fields.map(f=>[f.id,''])))}>Continue for now</button>}</div></div>;
 if(phone)return <aside className={'phoneDock '+(phoneOpen?'open':'')} aria-label="Manager phone">
  {!phoneOpen?<button className="phonePing" onClick={()=>setPhoneOpen(true)}><span className="phoneGlyph">V</span><span><strong>Vic</strong><small>New private message</small></span><span>↗</span></button>:<div className="phoneScreen"><header><div><span className="phoneGlyph">V</span><div><b>Vic</b><small>Private conversation</small></div></div><button className="ghost" onClick={()=>setPhoneOpen(false)} aria-label="Minimize phone">−</button></header><div className="phoneBody"><p className="phoneBubble">{shownText(n,state)}</p>{fields}{!n.form&&<button className="primary" onClick={()=>n.terminal?onFinish():next(n.next,'Read message')}>{n.terminal?'Finish opening':'Back to the garage'} →</button>}</div></div>}
 </aside>;
 return <section className={'storyDeck cinematicDeck '+(expanded?'':'collapsed')} aria-label="Story conversation">
 <header><div><span className="eyebrow">{story.location} · {n.sceneTitle||story.id}</span><strong>{isInteractive(n)&&showName(n)?n.speaker:'In the room'}</strong></div><div className="storyActions"><button className="ghost" aria-pressed={voice} title="Optional device voice preview" onClick={()=>setVoice(!voice)}>{voice?'Voice on':'Voice off'}</button><button className="ghost" aria-pressed={auto} onClick={()=>setAuto(!auto)}>{auto?'Pause':'Play'}</button><button className="ghost" onClick={()=>setHistory(!history)} aria-expanded={history}>Log</button><button className="ghost" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded}>{expanded?'−':'+'}</button></div></header>
 {expanded&&<div className="storyBody">
 {history&&<div className="history">{state.transcript.length?state.transcript.filter(t=>!story.nodes.some(x=>silent(x)&&x.text===t.text)).map((t,i)=><p key={i}><b>{t.speaker}</b> {t.text}{t.choice&&t.choice!=='Continue'&&<small> · {t.choice}</small>}</p>):<p>Conversation just started.</p>}</div>}
 {visible.length>0&&<div className="beatLines" aria-live="polite">{visible.map((item,i)=><div key={item.id} className={'beatLine '+(item.presentation==='action'||!showName(item)?'stageLine':'')+' '+(i===lineIndex?'speaking':'')} style={{'--speaker':actorColor(story,item.speaker)}}>{showName(item)&&<button className="speakerName" onClick={()=>onFocusActor(item.speaker)}>{item.speaker}</button>}<p>{shownText(item,state)}</p></div>)}</div>}
 {n.contextField&&state.answers?.application?.[n.contextField]&&<details className="applicationContext"><summary>My application</summary><p>{state.answers.application[n.contextField]}</p></details>}
 {n.inspect&&<div className="storyButtons"><button className="ghost" onClick={()=>{setInspect(inspect?null:n.inspect);if(!inspect)interaction('inspect',{objectId:n.inspect.id})}}>{inspect?'Put the photo down':n.inspect.label}</button></div>}
 {inspect&&<div className="kitRow"><strong>{inspect.title}</strong><p>{inspect.text}</p></div>}
 {n.explore&&<div className="kitRow"><div className="storyButtons">{story.actors.map(a=><button key={a.id} style={{borderColor:a.color}} onClick={()=>{setTalk(a.id);onFocusActor(a.name);setTopic(null);setReply('');setReplySaved(false);interaction('approach',{actorId:a.id})}}>{a.name}</button>)}</div>{conversation&&<><p>{conversation.name}</p><div className="storyButtons">{conversation.topics.map((t,i)=><button key={i} onClick={()=>{setTopic(i);setReplySaved(false);interaction('conversation',{actorId:talk,topic:t[0]})}}>{t[0]}</button>)}</div>{topic!==null&&<><p className="spoken">{conversation.topics[topic][1]}</p><div className="storyForm"><label>Say something (optional)<textarea value={reply} onChange={e=>{setReply(e.target.value);setReplySaved(false)}} maxLength={500}/></label><button disabled={!reply.trim()||replySaved} onClick={()=>{interaction('character_reply',{actorId:talk,text:reply.trim()});setReplySaved(true)}}>Record reply</button>{replySaved&&<p className="formHint">Reply recorded. Live character response is not connected yet.</p>}</div></>}</>}</div>}
 {n.adaptive&&<details className="applicationContext"><summary>My application</summary>{Object.entries(state.answers?.application||{}).map(([k,v])=><p key={k}>{v}</p>)}</details>}
 {fields}
 {n.choices&&<div className="storyButtons">{n.choices.map(c=><button key={c.next} onClick={()=>next(c.next,c.label)}>{c.label}</button>)}</div>}
 {!n.form&&!n.choices&&!n.terminal&&<div className="beatFooter"><span>{!isInteractive(n)&&auto?'Playing scene':!isInteractive(n)?'Paused':'Your move'}</span><button className="primary" onClick={()=>isInteractive(n)?next(n.next,n.continueLabel||'Continue'):advanceBeat()}>{n.continueLabel||'Continue scene'} →</button></div>}
 {n.terminal&&<button className="primary" onClick={onFinish}>Finish opening →</button>}
 </div>}
 </section>
}
export function ManagerKit({story,state,tool,onClose,onChange,arrived,distance,location,destination}){
 const p=story.profile;
 const [draft,setDraft]=useState(state.notes||'');
 const currency=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
 const name=story.tools.find(t=>t.id===tool)?.label||tool;
 const [selectedTopic,setSelectedTopic]=useState(null);
 return <aside className={'tool kitPanel '+(tool==='vic'||tool==='messages'?'kitPhone':'')} role="dialog" aria-label={name}><header><div><span className="eyebrow">MANAGER KIT</span><h2>{name}</h2></div><button className="ghost" onClick={onClose}>Close ×</button></header>
 {tool==='vic'&&<>{state.transcript.filter(t=>t.speaker.startsWith('Vic')).map((t,i)=><p key={i} className="phoneBubble">{t.text}</p>)}<p className="vicSpeech">{state.hired?story.vic.hired:arrived?story.vic.general:story.vic.welcome}</p><p className="formHint">Scripted companion for this build. Live AI isn't connected; Vic will never answer an independent assessment.</p></>}
 {tool==='notes'&&<><label className="noteLabel">Your personal notebook<textarea rows={8} maxLength={5000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ideas, things to remember, plans…"/></label><button className="primary" onClick={()=>onChange({...state,notes:draft},'notebook_saved')}>Save notebook</button><p className="formHint" role="status">{draft===(state.notes||'')?'Saved in this browser.':'Unsaved changes.'}</p></>}
 {tool==='messages'&&<>{state.messages?.length?state.messages.map(m=><div className="kitRow" key={m.id}><strong>{m.from}</strong><p>{m.text}</p></div>):<p>No messages yet.</p>}<p className="formHint">Incoming story messages only. External messaging is not enabled.</p></>}
 {tool==='people'&&<div>{story.actors.map(a=><div className="kitRow" key={a.id}><strong>{a.name} <small>· {a.role}</small></strong><p>{arrived?a.detail:'Contact details become available at the rehearsal garage.'}</p>{arrived&&story.conversations?.[a.id]?.topics?.map((t,i)=><button key={i} onClick={()=>{setSelectedTopic({actor:a.name,text:t[1]});onChange({...state,interactions:[...(state.interactions||[]),{kind:'contact_conversation',actorId:a.id,topic:t[0],at:new Date().toISOString()}]},'story_interaction')}}>{t[0]}</button>)}</div>)}{selectedTopic&&<div className="kitRow"><strong>{selectedTopic.actor}</strong><p>{selectedTopic.text}</p></div>}</div>}
 {tool==='map'&&<><div className="miniMap" aria-label="Schematic route map"><span>{location}</span><div className="mapRoute"><i/><b/><i/></div><strong>{destination}</strong></div><p>{arrived?'You have reached your destination.':distance+' m to your destination.'}</p></>}
 {tool==='inventory'&&<>{story.inventory.map(i=><div className="kitRow" key={i.id}><strong>{i.name}</strong><p>{i.detail}</p></div>)}<p className="formHint">Tools are unlocked through the story.</p></>}
 {tool==='profile'&&<><h3>{p.name}</h3><p>{p.genre} · {p.stage}</p><p>Role: {state.hired?p.roleAfter:p.roleBefore}</p><div className="kitRow"><strong>Original music</strong>{p.songs.map(s=><p key={s}>{s}</p>)}</div><details className="applicationContext"><summary>Band dossier</summary>{story.nodes.filter(n=>n.presentation==='reference').map(n=><p key={n.id}>{n.text}</p>)}</details><p className="formHint">Song recordings will be added later.</p></>}
 {tool==='funds'&&<>{state.hired?<><div className="balance"><small>{p.fundsLabel}</small><strong>{currency(p.balanceCents)}</strong></div><p>No transactions recorded. Cable, strings and picks were discussed, not purchased.</p><p className="formHint">Fictional funds; nothing can be purchased yet.</p></>:<p>The account becomes available when the team hires you.</p>}</>}
 </aside>
}
