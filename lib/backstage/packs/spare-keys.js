// Content pack only. No renderer, assessment logic, or account data.
export const spareKeys = {
  id: 'spare-keys',
  title: 'The Spare Keys',
  role: 'Band manager',
  chapter: 'A band nobody knows',
  subtitle: 'Every great band starts somewhere.',
  description: 'Six musicians. One garage. A chance to make something bigger.',
  start: { x: 0, z: 16, yaw: 0 },
  location: 'Maplewood',
  scene: {
    id: 'arrival',
    objective: 'Find the rehearsal garage',
    arrivalText: 'You have reached the garage. Noah is waiting inside.',
    bounds: { minX: -4.7, maxX: 4.7, minZ: -3.5, maxZ: 18 },
    target: { x: 0, z: -3, radius: 2.2, label: 'Rehearsal garage' },
    palette: { sky: [0.73,0.77,0.78], fog: [0.73,0.77,0.78] },
    objects: []
  }
};
const o=spareKeys.scene.objects;
const box=(x,y,z,w,h,d,color,ry=0)=>o.push({kind:'box',position:[x,y,z],size:[w,h,d],color,ry});
const roof=(x,y,z,w,h,d,color)=>o.push({kind:'roof',position:[x,y,z],size:[w,h,d],color});
const tree=(x,z,s=1)=>{
  box(x,1.4*s,z,.27*s,2.8*s,.27*s,'#6e5540');
  o.push({kind:'crown',position:[x,3.15*s,z],size:[2.1*s,2.5*s,2.1*s],color:'#506d4e'});
  o.push({kind:'crown',position:[x+.5*s,2.85*s,z+.25*s],size:[1.5*s,1.7*s,1.5*s],color:'#6c8258'});
};
box(0,-.12,0,95,.2,100,'#8b9976');
box(0,-.01,16,10,.1,35,'#6d7678');
box(0,.02,3,4.8,.1,20,'#a4a29a');
for(const x of [-5.9,5.9]){box(x,.06,10,1.3,.18,30,'#b3afa2');}
for(let i=0;i<6;i++){const z=2+i*5;box(0,.055,z,4.6,.015,.035,'#858984');}
// Garage structure: open front, separate props and materials.
box(0,.08,-7.5,8.8,.18,7.8,'#a4a39a');
box(-4.25,1.6,-7.5,.3,3.2,7.8,'#c3b8a2');
box(4.25,1.6,-7.5,.3,3.2,7.8,'#c3b8a2');
box(0,1.6,-11.3,8.6,3.2,.3,'#aa9d89');
box(0,3.05,-3.7,8.6,.65,.35,'#d4c8ad');
box(-3.55,1.5,-3.7,1.4,3,.35,'#d4c8ad');
box(3.55,1.5,-3.7,1.4,3,.35,'#d4c8ad');
roof(0,3.35,-7.5,9.4,1.35,8.5,'#515b60');
box(0,2.74,-3.5,6.1,.25,.18,'#69757b');
box(0,2.55,-6,5.4,.08,.2,'#f1d19c');
box(-2.7,.55,-9.9,1.15,1.1,.6,'#30383b');
box(-2.7,.55,-9.57,.91,.83,.05,'#65716f');
box(2.1,.42,-9.6,1.7,.84,.65,'#343e43');
box(2.1,.42,-9.24,1.4,.62,.05,'#5c686c');
box(-1.0,.39,-10.1,1.2,.78,.7,'#8f6b4b');
box(1.6,1.08,-10.6,2.4,.17,.35,'#a99779');
// Architectural details and landscaping.
for(let x of [-4.1,4.1]){box(x,.2,-3.3,.5,.4,.65,'#6b7860');}
for(let s of [-1,1]){
 for(let i=0;i<3;i++){
   const x=s*(12+i*2), z=-4+i*14;
   box(x,1.8,z,7.8,3.6,8.2,['#c3b5a4','#a7b3b0','#c8c5b4'][i]);
   roof(x,3.6,z,8.5,1.55,8.9,'#657074');
   box(x-s*3.93,1.95,z,0.08,1.25,2.1,'#526b79');
   box(x-s*3.99,1.95,z,0.05,1.25,.10,'#d7d2bf');
   box(x,0.92,z+4.13,1.05,1.84,.12,'#74604f');
   tree(s*(7.8+i*.65),z+5.5,1.05+i*.13);
   box(s*8,.25,z-1,1.6,.5,3,'#778c61');
 }
}
for(let i=0;i<8;i++){box(-4.9,.22,-10+i*1.5,.18,.44,.18,'#b7b0a1');}
box(-4.9,.39,-4.75,.12,.12,11,'#b7b0a1');
for(let s of [-1,1]){box(s*4.6,1.25,12,.12,2.5,.12,'#475250');box(s*4.6,2.56,12,.48,.15,.36,'#cdbb90');}
// Scene descriptor and stable actor/asset anchors survive a renderer upgrade.
spareKeys.interior = {
  start: {x:0,z:-4.6,yaw:0},
  scene: {
    ...spareKeys.scene,
    id:'rehearsal-garage',
    bounds:{minX:-3.7,maxX:3.7,minZ:-10.4,maxZ:-3.9},
    target:{x:0,z:-8,radius:1.2,label:'Rehearsal space'}
  },
  assets:{environment:null,format:'glTF/GLB',actors:{}}
};

// Rehearsal set dressing is a separate replaceable asset layer.
// Geometry here is deliberately temporary; future models use the same scene anchors.
const rehearsalProps=[];
const prop=(kind,x,y,z,w,h,d,color,ry=0,motion=0,emission=0)=>rehearsalProps.push({kind,position:[x,y,z],size:[w,h,d],color,ry,motion,emission});
const b=(...args)=>prop('box',...args);
const cyl=(...args)=>prop('cylinder',...args);
const ball=(...args)=>prop('sphere',...args);
b(0,.19,-8,6.8,.035,5.9,'#28333b');
b(0,3.05,-7.5,8.1,.12,7.5,'#42474d');
for(let i=0;i<7;i++){b(-3.92,1.55,-4.3-i,.08,1.45,.64,i%2?'#383c43':'#454955');b(3.92,1.55,-4.3-i,.08,1.45,.64,i%2?'#383c43':'#454955')}
for(let i=0;i<11;i++)b(-3.65+i*.73,2.05,-11.05,.62,1.05,.12,i%2?'#353e47':'#4c535b');
for(let x of [-2.8,0,2.8]){b(x,2.94,-7.7,1.5,.06,.22,'#f4d9ac',0,0,.8);b(x,2.9,-10.2,1.2,.07,.14,'#a6d0f1',0,0,.65);}
function cabinet(x,z,w=.8,h=1){b(x,h/2+.2,z,w,h,.6,'#1f242b');b(x,h/2+.2,z+.31,w*.9,h*.85,.05,'#454b51');for(let i=0;i<7;i++)b(x,h*.15+.2+i*h*.11,z+.345,w*.88,.025,.015,'#252b31');b(x-w*.3,h+.13,z+.33,.065,.035,.018,'#a8eea6',0,0,1);}
cabinet(-3.05,-9.1,.85,1.05);cabinet(3.1,-8.7,.9,1.15);cabinet(-3.25,-6.3,.62,.7);
function guitar(x,z,color,angle=0){b(x,.29,z,.62,.12,.33,'#22272c');ball(x,.77,z,.43,.55,.16,color,angle);ball(x,.91,z,.34,.43,.16,color,angle);b(x,1.23,z,.09,.67,.09,'#bda274',angle);b(x,1.59,z,.15,.15,.12,'#9e7955',angle);b(x,.95,z+.095,.17,.055,.035,'#ced3cc');b(x,.78,z+.095,.18,.04,.03,'#24272b');for(let i=0;i<5;i++)b(x-.04+i*.02,1.21,z+.068,.009,.69,.009,'#d0c7b5');}
guitar(-2.15,-8.05,'#a26a40');guitar(2.05,-7.95,'#b8a875');guitar(-2.6,-9.55,'#4e7185');guitar(3.52,-6.3,'#774e4a');
// Drums, cymbals and small moving stage lights.
cyl(0,.62,-9.9,.87,.65,.87,'#35546d',0,0);cyl(-.5,1.03,-10.03,.48,.34,.48,'#35546d');cyl(.45,1.08,-10.1,.43,.32,.43,'#35546d');cyl(.74,.63,-10.55,.62,.63,.62,'#35546d');
for(const [x,z] of [[-.95,-10.15],[.95,-9.9],[.8,-10.8]]){b(x,.89,z,.045,1.38,.045,'#9ba0a2');cyl(x,1.6,z,.66,.035,.66,'#c7aa63',0,.015);}
b(2.75,1.0,-9.3,1.55,.15,.47,'#282e36');for(let i=0;i<22;i++)b(2.06+i*.065,1.09,-9.24,.049,.04,.3,'#e6dfd2');for(let i=0;i<15;i++)b(2.1+i*.093,1.13,-9.37,.035,.035,.15,'#171b22');for(const x of [2.17,3.33])b(x,.59,-9.3,.06,.8,.06,'#737d82');
b(0,.24,-6.9,.51,.055,.5,'#202a31');b(0,.98,-6.9,.035,1.5,.035,'#a6adb2');b(0,1.73,-6.9,.12,.1,.22,'#292f35');
for(let i=0;i<12;i++){b(-3.5+i*.22,.22,-5.25+Math.sin(i*.7)*.11,.23,.025,.04,'#1d2328');}
for(let i=0;i<6;i++){b(3.6,1.13+i*.18,-10.6,.4,.12,.3,['#8a9da6','#5f686d','#4f7390'][i%3]);}
b(-3.4,.54,-5.9,.65,.64,.64,'#9d815d');b(-3.4,.88,-5.9,.68,.06,.67,'#b19a75');
spareKeys.interior.scene.objects=[...spareKeys.scene.objects,...rehearsalProps];
spareKeys.interior.scene.ambient=[.91,.96,1.05];
spareKeys.interior.scene.palette={sky:[.39,.47,.54],fog:[.39,.47,.54]};

export const adventurePacks=[spareKeys];
