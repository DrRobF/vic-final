// Small dependency-free 3D renderer; accepts content-pack geometry, not story rules.
// A future glTF/Three.js renderer can implement the same mountWorld contract.
const VS=`
attribute vec3 aPosition;
attribute vec3 aColor;
uniform vec3 uCamera;
uniform vec2 uAngles;
uniform float uAspect;
varying vec3 vColor;
varying float vDistance;
void main(){
 vec3 d=aPosition-uCamera;
 float s=sin(uAngles.x),c=cos(uAngles.x);
 float right=c*d.x+s*d.z,forward=s*d.x-c*d.z;
 float sp=sin(uAngles.y),cp=cos(uAngles.y);
 float up=cp*d.y-sp*forward;
 float depth=cp*forward+sp*d.y;
 float f=1.65;
 gl_Position=vec4(right*f/uAspect,up*f,depth*1.002-0.2002,depth);
 vColor=aColor;vDistance=max(0.0,depth);
}`;
const FS=`
precision mediump float;
varying vec3 vColor;varying float vDistance;
uniform vec3 uFog;
void main(){
 float fog=smoothstep(24.0,72.0,vDistance);
 gl_FragColor=vec4(mix(vColor,uFog,fog),1.0);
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
function geometry(objects){const result=[];for(const obj of objects){let [verts,faces]=obj.kind==='roof'?[ROOF,RF]:obj.kind==='crown'?crown():[CUBE,FACES];let color=rgb(obj.color),angle=obj.ry||0,co=Math.cos(angle),si=Math.sin(angle);const world=verts.map(p=>{let [x,y,z]=p.map((n,i)=>n*obj.size[i]);return [obj.position[0]+co*x+si*z,obj.position[1]+y,obj.position[2]-si*x+co*z]});for(const face of faces){const n=normal(world[face[0]],world[face[1]],world[face[2]]);let light=.60+.38*Math.max(0,n[0]*-.45+n[1]*.85+n[2]*.28);let shaded=color.map(x=>Math.min(1,x*light+.025));for(let i=1;i<face.length-1;i++)for(let idx of [face[0],face[i],face[i+1]])result.push(...world[idx],...shaded)}}return new Float32Array(result)}
export function mountWorld(canvas,pack,{onStatus=()=>{},onArrival=()=>{},onError=()=>{}}={}){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl){onError('This browser does not support WebGL.');return null}
 let frame=0,dead=false,drag=null,last=0,arrived=false,reported=0;
 const p=gl.createProgram(),vs=compile(gl,gl.VERTEX_SHADER,VS),fs=compile(gl,gl.FRAGMENT_SHADER,FS);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);
 const data=geometry(pack.scene.objects),buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 for(const [name,offset] of [['aPosition',0],['aColor',12]]){const a=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset)}
 const uniforms=Object.fromEntries(['uCamera','uAngles','uAspect','uFog'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const camera={...pack.start,pitch:0};const keys=new Set(),bounds=pack.scene.bounds,target=pack.scene.target;
 gl.enable(gl.DEPTH_TEST);gl.clearColor(...pack.scene.palette.sky,1);
 const distance=()=>Math.hypot(camera.x-target.x,camera.z-target.z);
 const emit=()=>onStatus({distance:Math.round(distance()),arrived,x:camera.x,z:camera.z});
 const keydown=e=>{if(e.target?.closest?.('input,textarea,select,[contenteditable=true],button')||e.altKey||e.ctrlKey||e.metaKey)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D'].includes(e.key)){e.preventDefault();keys.add(e.key.toLowerCase())}};
 const keyup=e=>keys.delete(e.key.toLowerCase());
 const blur=()=>{keys.clear();drag=null};
 const down=e=>{canvas.focus();drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)};
 const move=e=>{if(!drag)return;camera.yaw+=(e.clientX-drag.x)*.004;camera.pitch=clamp(camera.pitch-(e.clientY-drag.y)*.003,-.5,.5);drag={x:e.clientX,y:e.clientY}};
 const up=()=>{drag=null};
 const lost=e=>{e.preventDefault();dead=true;cancelAnimationFrame(frame);onError('The 3D context was interrupted. Return to the entrance and try again.')};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('webglcontextlost',lost);window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
 function render(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;
  const speed=3.7,forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),side=(keys.has('d')?1:0)-(keys.has('a')?1:0);
  camera.yaw+=((keys.has('arrowright')?1:0)-(keys.has('arrowleft')?1:0))*dt*1.6;
  camera.x=clamp(camera.x+(Math.sin(camera.yaw)*forward+Math.cos(camera.yaw)*side)*speed*dt,bounds.minX,bounds.maxX);
  camera.z=clamp(camera.z+(-Math.cos(camera.yaw)*forward+Math.sin(camera.yaw)*side)*speed*dt,bounds.minZ,bounds.maxZ);
  if(!arrived&&distance()<=target.radius){arrived=true;onArrival()}
  const w=Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2))),h=Math.max(1,Math.round(canvas.clientHeight*Math.min(devicePixelRatio||1,2)));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(uniforms.uCamera,camera.x,1.65,camera.z);gl.uniform2f(uniforms.uAngles,camera.yaw,camera.pitch);gl.uniform1f(uniforms.uAspect,w/h);gl.uniform3fv(uniforms.uFog,pack.scene.palette.fog);gl.drawArrays(gl.TRIANGLES,0,data.length/6);
  if(now-reported>150){reported=now;emit()}frame=requestAnimationFrame(render)
 }
 frame=requestAnimationFrame(render);emit();
 return {press:k=>keys.add(k),release:k=>keys.delete(k),clearKeys:()=>keys.clear(),guide:()=>{camera.x=target.x;camera.z=target.z+target.radius*.7;camera.yaw=0;camera.pitch=0;emit()},dispose:()=>{dead=true;cancelAnimationFrame(frame);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('webglcontextlost',lost);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);gl.deleteBuffer(buf);gl.deleteProgram(p)}}
}
