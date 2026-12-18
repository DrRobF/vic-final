// Small dependency-free 3D renderer; accepts content-pack geometry, not story rules.
// A future glTF/Three.js renderer can implement the same mountWorld contract.
const VS=`
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec2 aEffects;
uniform float uTime;
uniform vec3 uCamera;
uniform vec2 uAngles;
uniform float uAspect;
varying vec3 vColor;
varying float vDistance;
varying vec3 vWorld;
varying float vEmission;
void main(){
 vec3 pos=aPosition;pos.y+=sin(uTime*2.2+pos.x*.8)*aEffects.x;
 vec3 d=pos-uCamera;
 float s=sin(uAngles.x),c=cos(uAngles.x);
 float right=c*d.x+s*d.z,forward=s*d.x-c*d.z;
 float sp=sin(uAngles.y),cp=cos(uAngles.y);
 float up=cp*d.y-sp*forward;
 float depth=cp*forward+sp*d.y;
 float f=1.65;
 gl_Position=vec4(right*f/uAspect,up*f,depth*1.002-0.2002,depth);
 vColor=aColor;vDistance=max(0.0,depth);vWorld=pos;vEmission=aEffects.y;
}`;
const FS=`
precision mediump float;
varying vec3 vColor;varying float vDistance;varying vec3 vWorld;varying float vEmission;
uniform vec3 uFog;uniform vec3 uAmbient;uniform float uTime;
void main(){
 float fog=smoothstep(24.0,72.0,vDistance);
 float grain=fract(sin(dot(floor(vWorld*83.0),vec3(12.9898,78.233,43.217)))*43758.5453);vec3 base=vColor*uAmbient*(.93+grain*.12);base=mix(base,min(vec3(1.0),vColor*1.7+.10),vEmission*(.83+.17*sin(uTime*1.8+vWorld.x)));gl_FragColor=vec4(mix(base,uFog,fog),1.0);
}`;
const CUBE=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
const FACES=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
const ROOF=[[-.5,0,-.5],[.5,0,-.5],[0,1,-.5],[-.5,0,.5],[.5,0,.5],[0,1,.5]];
const RF=[[0,2,1],[3,4,5],[0,3,5,2],[1,2,5,4],[0,1,4,3]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function compile(gl,type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const err=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(err)}return sh}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
function normal(a,b,c){const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;return n.map(x=>x/l)}
function crown(){const v=[[0,.5,0],[0,-.5,0]],f=[];for(let r=0;r<2;r++)for(let j=0;j<8;j++){const a=j*Math.PI/4+r*Math.PI/8;v.push([Math.cos(a)*.43,r===0?.22:-.22,Math.sin(a)*.43]);}for(let j=0;j<8;j++){let a=2+j,b=2+(j+1)%8,c=10+j,d=10+(j+1)%8;f.push([0,b,a],[1,c,d],[a,b,c],[b,d,c]);}return [v,f]}
function cylinder(){const v=[],f=[];const count=20;for(let k=0;k<2;k++)for(let j=0;j<count;j++){const a=j*2*Math.PI/count;v.push([Math.cos(a)*.5,k-.5,Math.sin(a)*.5])}for(let j=0;j<count;j++){const k=(j+1)%count;f.push([j,k,k+count,j+count])}f.push(Array.from({length:count},(_,i)=>i),Array.from({length:count},(_,i)=>2*count-1-i));return [v,f]}
function sphere(){const v=[],f=[];const rings=10,segments=16;for(let i=0;i<=rings;i++){const a=Math.PI*i/rings;for(let j=0;j<segments;j++){const b=2*Math.PI*j/segments;v.push([.5*Math.sin(a)*Math.cos(b),.5*Math.cos(a),.5*Math.sin(a)*Math.sin(b)])}}for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){const k=(j+1)%segments;f.push([i*segments+j,(i+1)*segments+j,(i+1)*segments+k,i*segments+k])}return [v,f]}
const CYL=cylinder(),BALL=sphere();
function geometry(objects){const result=[];for(const obj of objects){let [verts,faces]=obj.kind==='roof'?[ROOF,RF]:obj.kind==='crown'?crown():obj.kind==='cylinder'?CYL:obj.kind==='sphere'?BALL:[CUBE,FACES];let color=rgb(obj.color),angle=obj.ry||0,co=Math.cos(angle),si=Math.sin(angle);const world=verts.map(p=>{let [x,y,z]=p.map((n,i)=>n*obj.size[i]);return [obj.position[0]+co*x+si*z,obj.position[1]+y,obj.position[2]-si*x+co*z]});for(const face of faces){const n=normal(world[face[0]],world[face[1]],world[face[2]]);let light=.60+.38*Math.max(0,n[0]*-.45+n[1]*.85+n[2]*.28);let shaded=color.map(x=>Math.min(1,x*light+.025));for(let i=1;i<face.length-1;i++)for(let idx of [face[0],face[i],face[i+1]])result.push(...world[idx],...shaded,obj.motion||0,obj.emission||0)}}return new Float32Array(result)}
export function mountWorld(canvas,pack,{onStatus=()=>{},onArrival=()=>{},onError=()=>{}}={}){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl){onError('This browser does not support WebGL.');return null}
 let frame=0,dead=false,drag=null,last=0,arrived=false,reported=0,focus=null;const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const p=gl.createProgram(),vs=compile(gl,gl.VERTEX_SHADER,VS),fs=compile(gl,gl.FRAGMENT_SHADER,FS);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);
 const data=geometry(pack.scene.objects),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 for(const [name,offset,size] of [['aPosition',0,3],['aColor',12,3],['aEffects',24,2]]){const a=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,32,offset)}
 const uniforms=Object.fromEntries(['uCamera','uAngles','uAspect','uFog','uTime','uAmbient'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const camera={...pack.start,pitch:0};const keys=new Set(),bounds=pack.scene.bounds,target=pack.scene.target;
 gl.enable(gl.DEPTH_TEST);gl.clearColor(...pack.scene.palette.sky,1);
 const distance=()=>Math.hypot(camera.x-target.x,camera.z-target.z);
 const project=anchor=>{const [ax,ay,az]=anchor,dX=ax-camera.x,dY=ay-1.65,dZ=az-camera.z,co=Math.cos(camera.yaw),si=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch),right=co*dX+si*dZ,forward=si*dX-co*dZ,up=cp*dY-sp*forward,depth=cp*forward+sp*dY,aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);const x=(right*1.65/aspect/depth+1)*50,y=(1-up*1.65/depth)*50;return {x,y,visible:depth>.5&&x>3&&x<97&&y>8&&y<75,depth}};
 const emit=()=>onStatus({distance:Math.round(distance()),arrived,x:camera.x,z:camera.z,anchors:(pack.scene.anchors||[]).map(a=>({...a,...project(a.position)}))});
 const keydown=e=>{if(e.target?.closest?.('input,textarea,select,[contenteditable=true],button')||e.altKey||e.ctrlKey||e.metaKey)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D'].includes(e.key)){e.preventDefault();focus=null;keys.add(e.key.toLowerCase())}};
 const keyup=e=>keys.delete(e.key.toLowerCase());
 const blur=()=>{keys.clear();drag=null};
 const down=e=>{focus=null;canvas.focus();drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)};
 const move=e=>{if(!drag)return;camera.yaw+=(e.clientX-drag.x)*.004;camera.pitch=clamp(camera.pitch-(e.clientY-drag.y)*.003,-.5,.5);drag={x:e.clientX,y:e.clientY}};
 const up=()=>{drag=null};
 const lost=e=>{e.preventDefault();dead=true;cancelAnimationFrame(frame);onError('The 3D context was interrupted. Return to the entrance and try again.')};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('webglcontextlost',lost);window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
 function render(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;
  const speed=3.7,forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),side=(keys.has('d')?1:0)-(keys.has('a')?1:0);
  if(focus){const yaw=Math.atan2(focus[0]-camera.x,camera.z-focus[2]),delta=Math.atan2(Math.sin(yaw-camera.yaw),Math.cos(yaw-camera.yaw)),pitch=Math.atan2(focus[1]-1.65,Math.hypot(focus[0]-camera.x,focus[2]-camera.z));const t=reduce?1:Math.min(1,dt*5);camera.yaw+=delta*t;camera.pitch+=(clamp(pitch,-.4,.4)-camera.pitch)*t;if(Math.abs(delta)<.01)focus=null}camera.yaw+=((keys.has('arrowright')?1:0)-(keys.has('arrowleft')?1:0))*dt*1.6;
  camera.x=clamp(camera.x+(Math.sin(camera.yaw)*forward+Math.cos(camera.yaw)*side)*speed*dt,bounds.minX,bounds.maxX);
  camera.z=clamp(camera.z+(-Math.cos(camera.yaw)*forward+Math.sin(camera.yaw)*side)*speed*dt,bounds.minZ,bounds.maxZ);
  if(!arrived&&distance()<=target.radius){arrived=true;onArrival()}
  const w=Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2))),h=Math.max(1,Math.round(canvas.clientHeight*Math.min(devicePixelRatio||1,2)));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(uniforms.uCamera,camera.x,1.65,camera.z);gl.uniform2f(uniforms.uAngles,camera.yaw,camera.pitch);gl.uniform1f(uniforms.uAspect,w/h);gl.uniform3fv(uniforms.uFog,pack.scene.palette.fog);gl.uniform3fv(uniforms.uAmbient,pack.scene.ambient||[1,1,1]);gl.uniform1f(uniforms.uTime,reduce?0:now/1000);gl.drawArrays(gl.TRIANGLES,0,data.length/8);
  if(now-reported>150){reported=now;emit()}frame=requestAnimationFrame(render)
 }
 frame=requestAnimationFrame(render);emit();
 return {press:k=>{focus=null;keys.add(k)},release:k=>keys.delete(k),focusAt:point=>{focus=point},clearKeys:()=>keys.clear(),guide:()=>{camera.x=target.x;camera.z=target.z+target.radius*.7;camera.yaw=0;camera.pitch=0;emit()},dispose:()=>{dead=true;cancelAnimationFrame(frame);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('webglcontextlost',lost);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);gl.deleteBuffer(buf);gl.deleteProgram(p)}}
}
