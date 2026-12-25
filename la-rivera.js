const $=id=>document.getElementById(id), pad=n=>String(n).padStart(2,'0');
$('textures').checked=$('textures').defaultChecked=false;
let book=1,active='All',current=1,zoom=1,mode='whole',floor=0,cut=.5,spin=false,angle=-.65,elev=.49,scale=1,hover=-99;
const levels=Array.from({length:16},(_,i)=>i-3);function levelName(f){return f<-1?'Basement '+(-f-1):f===-1?'Lower ground floor':f===0?'Ground floor':'Floor '+f}
$('floor').innerHTML=levels.map(f=>'<option value="'+f+'">'+levelName(f)+'</option>').join('');$('floor').value=0;
function setMode(m){if(mode!==m){c?.animate?.([{opacity:.3,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],{duration:400,easing:'ease-out'})}if(mode!==m)window.portfolioTrack?.('model_mode',{view_mode:m});mode=m;[...$('modes').children].forEach(b=>b.classList.toggle('active',b.dataset.mode===m));$('viewStatus').textContent=({whole:'Full model',floor:levelName(floor)+' · isolated',section:'Section cut · '+Math.round(cut*100)+'%',explode:'Exploded floor plates'})[m]}
[...$('modes').children].forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$('floor').onchange=e=>{floor=+e.target.value;setMode('floor')};$('cut').oninput=e=>{cut=+e.target.value/100;$('cutVal').textContent=e.target.value+'%';setMode('section')};$('autospin').onchange=e=>spin=e.target.checked;$('reset').onclick=()=>{angle=-.65;elev=.49;scale=1;cut=.5;$('cut').value=50;$('cutVal').textContent='50%';setMode('whole')};
const c=$('scene'),g=c.getContext('webgl2',{stencil:true,antialias:true,preserveDrawingBuffer:true});
async function init(){

const packed=Uint8Array.fromBase64?Uint8Array.fromBase64(raw):(()=>{const str=atob(raw),a=new Uint8Array(str.length);for(let i=0;i<str.length;i++)a[i]=str.charCodeAt(i);return a})();
let buf=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
// Seal the cropped west end of the context block at x = -133 m.
const closed=new Int16Array(buf.byteLength/2+36);
const corners=[[-1785,-98],[-1785,6922],[7165,6922],[7165,-98]];
[0,1,2,0,2,3].forEach((corner,i)=>closed.set([-29260,...corners[corner],0,0,867],6*i));
closed.set(new Int16Array(buf),36);buf=closed.buffer;
const sealedOffsets=storeyOffsets.map((v,i)=>i?v+6:v);
const showPeople = new URLSearchParams(location.search).get('people')!=='off';
if(showPeople){
// Optional scale figures. Placement includes independently surveyed foot levels.
function entourage(placements,units,origin){
 const mesh=[],cos=Math.cos,sin=Math.sin;
 for(const [x,y,z,degrees,pose,size,left,right,level] of placements){
  const yaw=degrees*Math.PI/180, C=cos(yaw),S=sin(yaw),tag=level*2048+31*64;
  function point([u,v,h]){
   if(pose==='swim'){
    const reach=h-.85;
    h=-.07-u*.78+.13*Math.max(0,reach);
    u=reach;
   }
   const p=[x+size*(C*u-S*v),y+size*(S*u+C*v),z+size*h];
   return [...p.map((a,i)=>Math.round((a-origin[i])*units[i])),0,0,tag];
  }
  function loft(rings){
   let prev;
   for(const [u,v,h,r,w=r] of rings){
    const row=Array.from({length:8},(_,i)=>point([u+r*cos(i*Math.PI/4),v+w*sin(i*Math.PI/4),h]));
    if(prev)for(let i=0;i<8;i++){
     const j=(i+1)%8;
     mesh.push(...prev[i],...prev[j],...row[j],...prev[i],...row[j],...row[i]);
    }
    prev=row;
   }
  }
  function limb(a,b,r,w){
   let d=b.map((v,i)=>v-a[i]),L=Math.hypot(...d);
   d=d.map(v=>v/L);
   let t=Math.hypot(d[0],d[1]),u=t?[-d[1]/t,d[0]/t,0]:[1,0,0],v=[-d[2]*u[1],d[2]*u[0],t];
   const ring=(p,s)=>Array.from({length:8},(_,i)=>point(p.map((h,j)=>h+s*(u[j]*cos(i*Math.PI/4)+v[j]*sin(i*Math.PI/4)))));
   let A=ring(a,r),B=ring(b,w);
   for(let i=0;i<8;i++){
    let j=(i+1)%8;
    mesh.push(...A[i],...A[j],...B[j],...A[i],...B[j],...B[i],...point(a),...A[j],...A[i],...point(b),...B[i],...B[j]);
   }
  }
  const sit=pose==='sit',step=pose==='run'?.34:pose==='stride'?.31:pose==='walk'?.235:.045;
  const H=sit?.112:.94-step*.21,lean=pose==='run'?.155:sit?(degrees===90?.105:.045):step*.14,wide=.19+(size-1)*.13+.018*sin(7*x+y);
  loft([[0,0,H-.11,0],[0,0,H-.066,.121,.161],[0,0,H+.1,.113,.144],[lean,0,H+.38,.142,wide],[lean,0,H+.48,.102,wide],[lean,0,H+.52,.072,.09],[lean,0,H+.62,.06],[lean,0,H+.635,0]]);
  const face=lean+(pose==='phone'?.08:.027);
  loft([[face,0,H+.545,0],[face,0,H+.565,.074,.063],[face,0,H+.68,.11,.088],[face,0,H+.77,.095,.08],[face,0,H+.805,.061,.052],[face,0,H+.82,0]]);
  for(let side of [-1,1]){
   const dz=(side<0?left:right)/size+(pose==="run"&&side<0?.28:0),py=.105*side,px=sit?.435:step*side;
   const knee=pose==="run"?[side>0?.292:.014,py,side>0?.57:.436]:[sit?.399:px*.52+.042,py,sit?.106:H*.519];
   limb([0,py*.83,H],knee,.092,.067);
   limb(knee.map((a,j)=>a+(j===2?.025:0)),[px,py,dz+.063],.068,.04);
   loft([[px+.05,py,dz,0],[px+.05,py,dz,.124,.052],[px+.05,py,dz+.045,.122,.053],[px,py,dz+.101,.053,.047],[px,py,dz+.11,0]]);
   let elbow=[lean-step*side*.45,.218*side,H+.177],hand=[lean+.082-step*side,.21*side,H-.064];
   if(sit){elbow=[.20,.207*side,H+.19];hand=[.36,.108*side,H+.056]}
   if(sit&&degrees!==90&&side===1){elbow=[.18,.24,H+.195];hand=[.14,.078,H+.535]}
   if(pose==='walk'&&Math.abs(x)%3===1&&side===-1){hand=[.235,-.166,H+.14]}
   if(pose==='wave'&&side===1){elbow=[.05,.374,H+.54];hand=[.13,.41,H+.83]}
   if(pose==='run'){elbow=[.11-.19*side,.214*side,H+.235];hand=[.32-.21*side,.178*side,H+.374]}
   if(pose==='swim'){
    const stroke=sin(x*2)*side;
    elbow=[-.085,.34*side,H+.42+.24*stroke];hand=[.04,.39*side,H+.43+.51*stroke];
   }
   if(pose==='photo'){elbow=[.22,.22*side,H+.39];hand=[.218,.065*side,H+.677]}
   if(pose==='phone'||(pose==='talk'&&side===1))hand=[.294,.06*side,H+.35];
   if(pose==='look'&&side===-1){elbow=[.21,-.23,H+.53];hand=[.147,-.048,H+.745]}
   limb([lean,wide*.9*side,H+.425],elbow,.067,.05);
   limb(elbow,hand,.052,.034);
   loft([-.068,0,.063].map(h=>[hand[0],hand[1],hand[2]+h,h?.018:.046]));
  }
  if(pose==='photo')limb([.221,-.08,H+.68],[.221,.08,H+.68],.045,.045);
 }
 return new Int16Array(mesh);
}

const figures=entourage([[-110, 65, 0.4492, 7, "walk", 1.05, 0.0, 0.0, 0], [-85, 72.43, 0.4492, 90, "sit", 1, -0.36, -0.36, 0], [-83.8, 72.53, 0.4492, 100, "sit", 1, -0.36, -0.36, 0], [-38, 72, 0.4492, 185, "stride", 0.98, 0.0, 0.0, 0], [12, 78, 0.4492, 90, "photo", 1.05, 0.0, 0.0, 0], [70, 76, 0.4492, 175, "walk", 0.98, 0.0, 0.0, 0], [-74, -11, 3.1, 115, "walk", 1.05, 0.0, 0.0, 3], [51, -18, 0.3, 0, "talk", 0.98, 0.0, 0.0, 2], [52.3, -18, 0.3, 177, "listen", 1.05, 0.0, 0.0, 2], [58, 62, 3.14, 100, "look", 0.98, 0.0, 0.0, 3], [42, 40.6, 39.0, 0, "talk", 1.019, 0.0, 0.0, 13], [43.3, 40.6, 39.0, 180, "listen", 0.955, 0.0, 0.0, 13], [46, 40.8, 39.0, 85, "look", 1.026, 0.0, 0.0, 13], [65, 40.6, 39.0, 180, "walk", 0.914, 0.0, 0.0, 13], [61, 40.65, 39.0, 80, "photo", 1.006, 0.0, 0.0, 13], [67, 40.6, 39.0, 80, "wave", 1.003, 0.0, 0.0, 13], [53, 51, 39.0, 270, "look", 0.993, 0.0, 0.0, 13], [44, 45, 39.0, 0, "swim", 0.998, 0, 0, 13], [55, 47, 39.0, 175, "swim", 1.028, 0, 0, 13], [62, 44, 39.0, 7, "swim", 1.018, 0, 0, 13], [50, 43, 39.0, 180, "swim", 0.939, 0, 0, 13], [-28.74, 78.23, 0.4492, 2, "photo", 0.903, 0.0, 0.0, 0], [75.91, 69.13, 3.1, 7, "walk", 1.038, 0.0, 0.0, 3], [85.37, 61.29, 3.1, 2, "stride", 1.032, 0.0, 0.0, 3], [64.85, -19.56, 0.3, 177, "look", 0.949, 0.0, 0.0, 2], [87.51, 68.52, 1.0, 169, "walk", 0.934, 0.0, 0.0, 2], [-75.91, -0.84, 3.1, 16, "look", 0.94, 0.0, 0.0, 3], [68.61, -23.42, 0.3, 191, "phone", 0.963, 0.0, 0.0, 2], [62.93, 61.55, 3.1, 180, "walk", 0.977, 0.0, 0.0, 3], [-48.13, 71.75, 0.4492, -2, "phone", 1.031, 0.0, 0.0, 0], [19.29, 62.31, 3.1, 180, "look", 1.04, 0.0, 0.0, 3], [33.27, -23.4, 0.3, 9, "talk", 1.05, 0.0, 0.0, 2], [34.59, -23.19, 0.3, 189, "listen", 1.047, 0.0, 0.0, 2], [-35.67, 67.92, 0.4492, 197, "look", 0.967, 0.0, 0.0, 0], [41.12, -19.72, 0.3, -10, "phone", 0.993, 0.0, 0.0, 2], [65.53, 67.33, 3.1, -4, "talk", 1.044, 0.0, 0.0, 3], [66.87, 67.24, 3.1, 176, "listen", 1.066, 0.0, 0.0, 3], [73.49, -17.95, 0.3, 171, "walk", 0.915, 0.0, 0.0, 2], [54.47, 57.65, 3.14, 169, "walk", 0.903, 0.0, 0.0, 3], [56.79, 78.35, 0.4492, 3, "walk", 0.915, 0.0, 0.0, 0], [62.49, -22.73, 0.3, 169, "talk", 1.018, 0.0, 0.0, 2], [61.17, -22.47, 0.3, 349, "listen", 1.068, 0.0, 0.0, 2], [54.81, 68.77, 3.1, -12, "walk", 0.955, 0.0, 0.0, 3], [44.54, -17.98, 0.3, -12, "run", 1.07, 0.0, 0.0, 2]],[220, 220, 650],[0, 0, 0]);
const merged=new Int16Array(buf.byteLength/2+figures.length);
 merged.set(new Int16Array(buf));merged.set(figures,buf.byteLength/2);buf=merged.buffer;
}
let p=g.createProgram();
function shader(type,src){let s=g.createShader(type);g.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;\n'+src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(p,s)}
shader(g.VERTEX_SHADER,`
layout(location=0) in vec3 xyz;layout(location=1) in vec3 extra;
uniform mat3 sunBasis;out vec3 solar;uniform vec4 cam,pan,clipper,opts;uniform int passId;uniform float perspectiveOn;out vec3 pos;out vec2 uv;out vec3 skin;flat out int tag;
void main(){tag=int(extra.z)&65535;uv=extra.xy/170.;
 // Octahedral vertex normals occupy unused UVs on the organic screen.
 vec2 o=extra.xy/30000.;
 skin=vec3(o,1.-abs(o.x)-abs(o.y));
 if(skin.z<0.) skin.xy=(1.-abs(o.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),o));
 skin=normalize(skin);pos=xyz/vec3(220.,220.,650.);
if(passId==2||passId==5){pos=xyz;tag=7<<11;}
if(passId==3){
vec2 pts[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
vec2 t=pts[gl_VertexID]*220.;
pos=clipper.x>.5?vec3(clipper.w,t):clipper.y>.5?vec3(t.x,clipper.w,t.y):vec3(t,clipper.w);tag=7<<11;}
// Keep terrain and foundations together while the upper floors separate in the opening.
int storey=tag>>11;
vec3 v=pos;v.z+=float(storey-7)*pan.z-pan.w;
solar=(sunBasis*vec3(v.xy,v.z+pan.w-12.))/vec3(183.,183.,210.);
if(passId==4){gl_Position=vec4(solar,1.);return;}
float a=cam.x,b=cam.y;
int mat=tag&63,kind=(tag>>6)&31;
// Submillimetre priority between overlapping finishes, pavement and soil.
float bias=kind==9?-.011:float((kind*7+mat)%13)*.0001;
if(kind==9&&mat==17)bias=-.018;if(kind==11&&mat==37)bias=.003;if(passId>=2)bias=0.;
vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xy;
gl_Position=vec4((q.x+pan.x)*cam.z,(q.y*sin(b)+v.z*cos(b)+pan.y)*cam.w,(q.y*cos(b)-v.z*sin(b)-bias)/460.,1.+perspectiveOn*(q.y*cos(b)-v.z*sin(b))/520.);}`);
shader(g.FRAGMENT_SHADER,`
uniform highp sampler2DShadow shadowTex;uniform vec3 sunlight;uniform float texel;
in vec3 solar;in vec3 pos;in vec2 uv;in vec3 skin;flat in int tag;layout(location=0) out vec4 frag;layout(location=1) out vec4 mask;
uniform highp sampler2DArray tex;uniform vec4 colors[64],opts,clipper;uniform int focusTag,passId;uniform float textured;

uniform vec4 cam;
uniform float seconds;uniform int waterPass;
float joint(float s,float halfWidth){
 float aa=max(fwidth(s)*.58,.001);
 return (1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(fract(s+.5)-.5)))*(1.-smoothstep(.36,1.,aa));
}
vec3 environment(vec3 r){
 float clouds=texture(tex,vec3(r.xy*.023+r.z*.017,63.)).r;
 return mix(vec3(.24,.31,.32),mix(vec3(.85,.91,.95),vec3(.28,.49,.68),smoothstep(.02,.9,r.z)),smoothstep(-.16,.09,r.z))+.065*(clouds-.5);
}

// The outer walk of the two connected basement slabs at -5.60 m.
bool excavated(vec3 p){
 if(p.z< -5.81||p.z>-.205||p.x< -56.||p.x>120.||p.y< -18.2||p.y>58.)return false;
 const vec2 ring[13]=vec2[13](vec2(-55.88,25.9),vec2(-45.,-1.44),vec2(18.5,23.8),vec2(22.7,13.4),vec2(30.7,13.4),vec2(30.7,-18.11),vec2(85.58,-18.11),vec2(85.58,13.4),vec2(87.6,13.4),vec2(98.,33.9),vec2(98.,42.1),vec2(119.87,42.1),vec2(119.87,54.6));
 bool inside=false;vec2 a=vec2(24.3,57.79);
 for(int j=0;j<14;j++){
  vec2 b=j==13?vec2(24.3,57.79):ring[min(j,12)];
  if((a.y>p.y)!=(b.y>p.y)&&p.x<a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y))inside=!inside;
  a=b;
 }
 return inside;
}
void main(){mask=vec4(0.,0.,1.,1.);if(passId==5&&excavated(pos))discard;if(passId==2||passId==3||passId==5){frag=vec4(125.,19.,42.,255.)/255.;return;}int k=(tag>>6)&31,m=tag&63,l=tag>>11;vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
if(k==9&&excavated(pos))discard;int filterId=int(opts.y);
if(filterId==1&&k!=8&&k!=15&&k!=16)discard;
if(filterId==2&&(k<4||k==10||k==11))discard;
if(filterId==3&&k<17)discard;if(filterId==4&&(k==9))discard;
if(opts.x>=0.&&(passId==1?float(l)>=opts.x:float(l)!=opts.x||pos.z>opts.w))discard;
if(dot(pos,clipper.xyz)>clipper.w)discard;
if(passId==4){frag=vec4(1.);return;}
if(waterPass==1&&passId==0&&(m==53))discard;
vec4 base=colors[m];
vec2 coords=vec2(uv.x,1.-uv.y);
vec3 col=base.a>.5?texture(tex,vec3(coords,float(m)),-.55).rgb:base.rgb;
if(m==53)col=mix(vec3(.35,.56,.66),col,.35);
if(m==50)col=vec3(.94,.93,.89);
if(m==37){
  vec3 f=normalize(skin);
  n=dot(n,f)<0.?-f:f;
  col=vec3(125.,19.,42.)/255.;
 }
 if(m==4&&abs(n.z)<.7){
  vec2 side=vec2(abs(n.x)>abs(n.y)?pos.y:pos.x,pos.z);
  col=texture(tex,vec3(side/4.,4.)).rgb;
 }
// Outline the envelope only. Glazing and doors belong to the same silhouette.
bool lawn=m==17;
// Evaluate visible architectural surfaces directly. Fade out plinths
// near grade without introducing a new edge across the surface.
bool shell=k<=3||k==8||k==10||k==15||k==16||(k==13&&m==35);
float weight=smoothstep(4.5,6.8,pos.z);
bool blocker=!shell&&!lawn&&(k==4||k==5||k==7||k>=17);
if(passId==0)mask=vec4(shell&&!lawn?weight:0.,0.,float(blocker),1.);
vec3 clay=(m>=14&&m<=16)?vec3(.58,.62,.64):vec3(.945);
if(lawn&&textured<1.){
 // Two fixed model-space scales, with a fine stipple at overview scale.
 vec2 q=pos.xy+pos.z*vec2(.31,.73);
 vec2 stepXY=fwidth(q);
 float fine=textureLod(tex,vec3(q/54.,63.),max(0.,log2(max(stepXY.x,stepXY.y)*3.))).r;
 float broad=textureLod(tex,vec3(q/123.,63.),0.).g;
 clay=vec3(.878+.205*(fine-.5)+.045*(broad-.5));
}

// Two channels carry 16-bit depth for contact occlusion.
float depth16=round(gl_FragCoord.z*65534.);
mask.ga=vec2(floor(depth16/256.),mod(depth16,256.))/255.;
vec3 eye=vec3(-sin(cam.x)*cos(cam.y),-cos(cam.x)*cos(cam.y),sin(cam.y));
vec3 normal0=n;
float shine=0.,gloss=24.,selfLight=0.;
if(textured>.001){
 bool glazing=(m==14||m==15||m==16);
 bool river=(m==53);
 vec2 uvM=abs(n.z)>.65?pos.xy:vec2(abs(n.x)>abs(n.y)?pos.y:pos.x,pos.z);
 vec3 tangent=normalize(cross(abs(n.z)>.65?vec3(0,1,0):vec3(0,0,1),n));
 vec3 bitangent=cross(n,tangent);
 // Packed signed tangent normal, roughness and albedo variation.
 vec4 detail=texture(tex,vec3(uvM/(lawn?3.7:2.4),63.));
 vec2 slope=detail.rg*2.-1.;
 float relief=lawn?.09:((m==1||m==2||m==3||m==48||m==49||m==50||m==52)?.035:.009);
 if(lawn){
  // World-space turf with a fine close-up grain and quiet distant tone.
  float tuft=texture(tex,vec3(pos.xy/44.,63.),-.35).g;
  float midTone=texture(tex,vec3(pos.xy/93.,63.)).a;
  float blades=texture(tex,vec3(pos.xy*vec2(.81,.43),63.)).r;
  vec3 turf=texture(tex,vec3(pos.xy/3.85,float(m)),-.35).rgb;
  col=mix(vec3(.405,.513,.283),turf,.33)
      *(.996+.066*(midTone-.5)+.16*(tuft-.5)+.14*(detail.a-.5)+.19*(blades-.5));
 }else if((m==1||m==2||m==3||m==48||m==49||m==50||m==52)){
  col*=.985+.03*detail.a;
  shine=.075*(1.-detail.b);
 }
 if(glazing||river){
  float band=0.,frame=0.,variation=0.;
  if(river){
   vec2 u=pos.xy;
   vec2 waves=texture(tex,vec3(u*vec2(.041,.132)+vec2(seconds*.019,.0),63.)).rg+
    texture(tex,vec3(u*vec2(.019,.054)-vec2(.009,.003)*seconds,63.)).gb-1.;
   waves.y+=.12*sin(u.y*6.7+sin(u.x*.76+seconds)+seconds*.8);
   slope=waves;relief=.122;shine=.42;gloss=86.;
  }else{
   slope*=.16;relief=.03;shine=.38;gloss=96.;

  }
  n=normalize(n+relief*(tangent*slope.x+bitangent*slope.y));
  vec3 r=reflect(-eye,n);
  float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  vec3 sky=environment(r);
  if(river){
   float current=texture(tex,vec3(pos.xy/76.+vec2(seconds*.002,0.),63.)).r;
   current+=.105*sin(pos.y*2.8+sin(pos.x*1.4+seconds*.8)+seconds*.62);
   col=mix(mix(vec3(.155,.351,.36),vec3(.235,.44,.45),current),sky,.21+.6*fresnel)+.043*slope.y;
  }else{
   col=mix(vec3(.17,.29,.34),sky,.43+.4*fresnel)+variation;
   col=mix(col,vec3(.17,.235,.255),band*.75);
   col=mix(col,vec3(.76,.78,.76),frame);
  }
  selfLight=.46;
 }else{
  n=normalize(n+relief*(tangent*slope.x+bitangent*slope.y));
  if((m==20||m==21||m==22||m==23||m==24||m==25||m==26)){shine=.32;gloss=38.;col=mix(col,environment(reflect(-eye,n)),.25);}
 }

 // Resolve physical tile joints independently of the source bitmap.
 if( m==52 && abs(normal0.z)>.8){
  vec2 grid=pos.xy/.30;
  float grout=max(joint(grid.x,.006),joint(grid.y,.006));
  float seedTile=fract(52.982*fract(dot(floor(grid),vec2(.06711,.00584))));
  float closeUp=1.-smoothstep(.16,.55,max(fwidth(grid.x),fwidth(grid.y)));
  col*=1.+.042*closeUp*(seedTile-.5)-.31*grout;
  shine*=1.-grout;
 }
 if(m==37){shine=.10;gloss=18.;}n=normalize(mix(normal0,n,textured));
}
col=mix(clay,col,textured);
 if(k==31){
 if(focusTag==-2)discard;
 col=mix(vec3(125.,19.,42.)/255.,vec3(.995),textured);
 shine=0.;selfLight=0.;
 }
if(passId==1){frag=vec4(col*.095,.14);return;}
if(focusTag==-2){frag=vec4(float(m+1),float(k+1),float(l+1),255.)/255.;return;}

float direct=max(dot(n,sunlight),0.);
float visibility=1.;
vec3 sc=solar*.5+.5;
vec3 receiver=cross(dFdx(sc),dFdy(sc));
vec2 gradient=abs(receiver.z)>1e-12?clamp(-receiver.xy/receiver.z,vec2(-3.),vec2(3.)):vec2(0.);
if(texel>0. && direct>0. && all(lessThan(abs(solar),vec3(.998)))){
 sc.z-=.00011+texel*1.0*min(4.,sqrt(max(0.,1.-direct*direct))/max(.05,direct));
 visibility=0.;
 for(int j=0;j<8;j++){
  float a=float(j)*2.4;
  vec2 tap=vec2(cos(a),sin(a))*sqrt(float(j)+.5)*texel*.71;visibility+=.125*texture(shadowTex,sc+vec3(tap,dot(tap,gradient)));
 }
}
float light=mix(.59+.10*n.z+.47*direct*visibility,.51+.13*n.z+.52*direct*visibility,textured);
light=mix(light,1.,selfLight*textured);
col+=vec3(1.,.97,.91)*textured*shine*visibility*pow(max(dot(reflect(-sunlight,n),eye),0.),gloss);
frag=vec4(mix(col*light,vec3(.75,.1,.22),tag==focusTag&&clipper.w>250.?.52:0.),waterPass==2?1.-.19*textured:1.);}`);
g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
let loc=n=>g.getUniformLocation(p,n);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,buf,g.STATIC_DRAW);
for(let i=0;i<2;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.SHORT,false,12,i*6)}
g.enable(g.DEPTH_TEST);g.disable(g.DITHER);g.bindTexture(g.TEXTURE_2D_ARRAY,g.createTexture());g.texStorage3D(g.TEXTURE_2D_ARRAY,9,g.RGBA8,256,256,64);

// Reserve the last, unused array layer for repeatable monochrome lawn grain.
const grain=new Uint8Array(256*256*4);
let seed=1947;
for(let i=0;i<grain.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;grain[i]=seed>>>24}
g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,63,256,256,1,g.RGBA,g.UNSIGNED_BYTE,grain);
g.generateMipmap(g.TEXTURE_2D_ARRAY);
const aniso=g.getExtension('EXT_texture_filter_anisotropic');
if(aniso)g.texParameterf(g.TEXTURE_2D_ARRAY,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
let colors=materials.map(([name,rgb])=>[...(/glass|glaz/i.test(name)?[.43,.56,.61]:rgb.map(x=>Math.pow(x,.45))),0]);
let a=.62,b=.51,x=0,y=0,gap=0,selectedTag=-1,drag,dirty=true,pt,last='',limit=100,axis=$('axis'),parts=$('parts');
const textureSwitch=$('textures'),perspectiveSwitch=$('perspective');
textureSwitch.onchange=perspectiveSwitch.onchange=()=>{dirty=true;$('proj').textContent=perspectiveSwitch.checked?'Perspective':'Orthographic'};
const values=new Int16Array(buf),capVAO=g.createVertexArray(),capBuffer=g.createBuffer();
// Draw only water indices over completed opaque surfaces.
const liquid=[],liquidBuffer=g.createBuffer();
for(let i=0;i<values.length;i+=18){const m=values[i+5]&63;if(m==53)liquid.push(i/6,i/6+1,i/6+2)}
g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,liquidBuffer);
g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint32Array(liquid),g.STATIC_DRAW);
g.bindVertexArray(capVAO);g.bindBuffer(g.ARRAY_BUFFER,capBuffer);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,12,0);g.bindVertexArray(null);
const sun=$('sunBox'),az=$('azimuth'),alt=$('altitude'),cast=$('shadows');
const res=Math.min(g.getParameter(g.MAX_TEXTURE_SIZE),matchMedia('(pointer:coarse)').matches||c.clientWidth<1000?2048:4096);
const depth=g.createTexture(),fb=g.createFramebuffer();
g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,depth);
g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,res,res);
for(let [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE]])g.texParameteri(g.TEXTURE_2D,k,v);
g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,depth,0);
g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Shadow buffer unavailable');
g.bindFramebuffer(g.FRAMEBUFFER,null);g.uniform1i(loc('shadowTex'),1);g.activeTexture(g.TEXTURE0);
const dummy=g.createTexture();
g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,dummy);
g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,1,1);
g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);
g.bindTexture(g.TEXTURE_2D,depth);g.activeTexture(g.TEXTURE0);
let shadowKey='';
function updateSun(){
 $('azVal').value=az.value+'°';$('altVal').value=alt.value+'°';dirty=true;
}
sun.oninput=updateSun;
$('sunReset').onclick=()=>{az.value=315;alt.value=42;cast.checked=true;updateSun()};
document.addEventListener('pointerdown',e=>{if(!sun.contains(e.target))sun.open=false});
function drawRange(pass){
 if(mode==='floor'){
  const start=sealedOffsets[floor+3],end=sealedOffsets[floor+4];
  g.drawArrays(g.TRIANGLES,pass===1?0:start,pass===1?start:end-start);
 }else if(reveal<300||(mode==='section'&&axis.selectedIndex===2)){
  let n=storeyMin.length;
  while(n>0&&storeyMin[n-1]>limit)n--;
  g.drawArrays(g.TRIANGLES,0,sealedOffsets[n]);
 if(showPeople)g.drawArrays(g.TRIANGLES,sealedOffsets.at(-1),buf.byteLength/12-sealedOffsets.at(-1));
 }else g.drawArrays(g.TRIANGLES,0,buf.byteLength/12);
}
function shadowPass(){
 const key=[az.value,alt.value,mode,floor,parts.selectedIndex,axis.selectedIndex,limit,gap,tour].join();
 g.uniform1f(loc('texel'),cast.checked?1/res:0);
 const A=az.value*Math.PI/180,H=alt.value*Math.PI/180,u=Math.cos(A),v=Math.sin(A),r=Math.cos(H),t=Math.sin(H);
 g.uniform3f(loc('sunlight'),v*r,-u*r,t);
 if(!cast.checked||key===shadowKey)return;
 shadowKey=key;
 g.uniformMatrix3fv(loc('sunBasis'),false,[u,-v*t,-v*r,v,u*t,u*r,0,r,-t]);
 g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,dummy);
 g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,res,res);g.clear(g.DEPTH_BUFFER_BIT);
 g.uniform1i(loc('passId'),4);drawRange(4);
 g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,c.width,c.height);g.bindTexture(g.TEXTURE_2D,depth);g.activeTexture(g.TEXTURE0);
}
let capKey='',count=0,terrainCount=0;
// During the rising section, only visit triangles spanning the current metre.
let bins=null;
function horizontalBins(){
 let rows=Array.from({length:144},()=>[]);
 for(let i=0;i<values.length;i+=18){
   let a=values[i+2],b=values[i+8],c=values[i+14];
   if(a===b&&a===c)continue;
   let first=Math.floor(Math.min(a,b,c)/650)+32,last=Math.floor(Math.max(a,b,c)/650)+32;
   for(let j=first;j<=last;j++)rows[j].push(i)
 }
 return rows.map(row=>Int32Array.from(row))
}
function drawContours(){
const d=reveal<300?2:axis.selectedIndex,filter=parts.selectedIndex,key=[limit,d,filter].join();
g.bindVertexArray(capVAO);
if(capKey!==key){
capKey=key;
const units=[220,220,650],origin=[0,0,0],plane=(limit-origin[d])*units[d]+.001,adj=new Map(),tris=[],soil=[],profile=[];
function intersect(i,j,group){
let t=(plane-values[i+d])/(values[j+d]-values[i+d]);
let p=[0,1,2].map(q=>(values[i+q]+t*(values[j+q]-values[i+q]))/units[q]+origin[q]);
p[d]=limit;
let id=group+':'+Math.round(p[(d+1)%3]*10000)+':'+Math.round(p[(d+2)%3]*10000);
if(!adj.has(id))adj.set(id,{p,edges:[]});return adj.get(id)}
const row=d===2?(bins??=horizontalBins())[Math.floor(plane/650)+32]:null;
for(let idx=0,N=row?row.length:values.length/18;idx<N;idx++){
let i=row?row[idx]:idx*18;
let a=values[i+d]<plane,b=values[i+6+d]<plane,c=values[i+12+d]<plane;
if(a===b&&b===c)continue;
let k=(values[i+5]>>6)&31,m=values[i+5]&63,ground=k==9;
if(filter===1&&![8,15,16].includes(k)||filter===2&&(k<4||k===10||k===11)||filter===3&&k<17||filter===4&&ground)continue;
let u=a!==b?intersect(i,i+6,k):intersect(i+6,i+12,k),v=c!==a?intersect(i+12,i,k):intersect(i+6,i+12,k);
if(u===v)continue;
if(ground&&d!==2){
 const r=1-d,A=u.p,B=v.p;
 if(Math.abs(A[r]-B[r])>1e-6)profile.push(A[r]<B[r]?[A,B]:[B,A]);
 continue
}
if(a!==b?a:b){let t=u;u=v;v=t}
if(ground&&d===2){u.ground=true;v.ground=true;}u.edges.push(v)
}
for(let start of adj.values()){
while(start.edges.length){
let path=[],seen=new Map(),q=start;
while(q){
if(seen.has(q)){
let n=seen.get(q);
for(let j=n+1;j+1<path.length;j++)(q.ground?soil:tris).push(...q.p,...path[j].p,...path[j+1].p);
while(path.length>n)seen.delete(path.pop())
}
seen.set(q,path.length);path.push(q);q=q.edges.pop()
}
}}
count=tris.length/3;for(const value of soil)tris.push(value);
// Build the earth face in section coordinates. Use actual upper and lower
// edges at each span so a sloping site remains stable when the camera orbits.
if(profile.length){
 const r=1-d, breaks=[...new Set(profile.flat().map(p=>p[r]))].sort((a,b)=>a-b);
 function at([a,b],x){let p=a.slice();p[r]=x;p[2]+=(b[2]-a[2])*(x-a[r])/(b[r]-a[r]);return p}
 for(let j=1;j<breaks.length;j++){
  let x=breaks[j-1],y=breaks[j],mid=(x+y)/2,lo=Infinity,hi=-Infinity,top,base;
  for(const edge of profile){
   if(edge[0][r]>mid||edge[1][r]<mid)continue;
   const z=at(edge,mid)[2];if(z<lo){lo=z;base=edge}if(z>hi){hi=z;top=edge}
  }
  if(hi-lo<.0001)continue;
  const A=at(base,x),B=at(base,y),C=at(top,y),D=at(top,x);
  tris.push(...A,...B,...C,...A,...C,...D)
 }
}
terrainCount=tris.length/3-count;g.bindBuffer(g.ARRAY_BUFFER,capBuffer);g.bufferData(g.ARRAY_BUFFER,new Float32Array(tris),g.DYNAMIC_DRAW)
}
g.uniform1i(loc('passId'),2);g.drawArrays(g.TRIANGLES,0,count);g.bindVertexArray(null)
}
// Store the visible architecture in a second attachment during the normal depth pass.
// Resolve both attachments together so the pen follows antialiased silhouettes.
const pen=g.createProgram(),screen=g.createVertexArray();
function attachPen(type,source){
 const sh=g.createShader(type);
 g.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source);
 g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
 g.attachShader(pen,sh);g.deleteShader(sh)
}
attachPen(g.VERTEX_SHADER,`
out vec2 st;
void main(){st=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(st*2.-1.,0.,1.);}`);
attachPen(g.FRAGMENT_SHADER,`
in vec2 st;out vec4 result;
uniform highp sampler2D imageTex,edgeTex;
uniform float widthPx,opacity;
float viewDepth(vec2 uv){
 ivec2 size=textureSize(edgeTex,0);vec4 s=texelFetch(edgeTex,clamp(ivec2(uv*vec2(size)),ivec2(0),size-1),0);
 return dot(s.ga,vec2(256.,1.))*255./65534.;
}
float contact(vec2 uv,vec2 pixel){
 float z=viewDepth(uv),sum=0.;
 if(z<.01)return 1.;
 // Opposing samples cancel the slope of planar faces.
 for(int j=0;j<8;j++){
  float a=float(j)*2.4;
  vec2 size=vec2(textureSize(edgeTex,0));vec2 v=round(vec2(cos(a),sin(a))*pixel*size*(2.5+float(j)*1.65))/size;
  float l=z-viewDepth(uv+v),r=z-viewDepth(uv-v);
  vec2 dz=vec2(l,r);
  vec2 valid=1.-smoothstep(vec2(.006),vec2(.038),abs(dz));
  sum+=max(0.,dot(valid,clamp(dz*750.,-1.,1.))-.12);
 }
 return 1.-min(.23,sum*.034);
}

void main(){
 vec4 color=texture(imageTex,st);
 vec2 pixel=widthPx/vec2(textureSize(edgeTex,0));
 if(opacity<1.&&color.a>.99)color.rgb*=mix(contact(st,pixel),1.,opacity);
 if(opacity<=1.){result=color;return;}
 vec3 center=texture(edgeTex,st).rgb;
 // Measure coverage across the actual MSAA boundary. Reject narrow
 // recesses and interior holes with samples along the outward normal.
 float line=0.;
 for(int j=0;j<4;j++){
  vec2 dir=j==0?vec2(1,0):j==1?vec2(0,1):j==2?vec2(.707,.707):vec2(.707,-.707);
  vec2 stepUV=dir*pixel;
  vec4 a=texture(edgeTex,st+stepUV),b=texture(edgeTex,st-stepUV);
  float edge=abs(a.r-b.r)*(1.-max(a.b,b.b));
  if(edge<.06)continue;
  vec2 ray=stepUV*sign(b.r-a.r);
  float enclosed=0.;
  for(int h=0;h<5;h++){
   vec2 at=st+ray*(3.5*exp2(float(h)));
   if(any(lessThan(at,vec2(0.)))||any(greaterThan(at,vec2(1.))))break;
   enclosed=max(enclosed,texture(edgeTex,at).r);
  }
  line=max(line,edge*(1.-smoothstep(.1,.85,enclosed)));
 }
 line=smoothstep(.07,1.,line);
 float ink=.87*opacity*line*(1.-center.b);
 result=mix(color,vec4(.045,.043,.042,1.),ink);
}`);
g.linkProgram(pen);if(!g.getProgramParameter(pen,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pen));
const slot=name=>g.getUniformLocation(pen,name);
g.useProgram(pen);g.uniform1i(slot('imageTex'),2);g.uniform1i(slot('edgeTex'),3);g.useProgram(p);
let target=null;
function paper(w,h){
 if(target&&target.w===w&&target.h===h)return target;
 if(target)target.release();
 const ms=g.createFramebuffer(),single=g.createFramebuffer(),storage=[],layers=[];
 const attachments=[g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1];
 const release=()=>{for(const a of storage)g.deleteRenderbuffer(a);for(const t of layers)g.deleteTexture(t);g.deleteFramebuffer(ms);g.deleteFramebuffer(single)};
 const samples=Math.min(4,g.getParameter(g.MAX_SAMPLES));
 g.bindFramebuffer(g.FRAMEBUFFER,ms);
 for(let i=0;i<3;i++){
  const r=g.createRenderbuffer();storage.push(r);g.bindRenderbuffer(g.RENDERBUFFER,r);
  g.renderbufferStorageMultisample(g.RENDERBUFFER,samples,i===2?g.DEPTH24_STENCIL8:g.RGBA8,w,h);
  g.framebufferRenderbuffer(g.FRAMEBUFFER,i===2?g.DEPTH_STENCIL_ATTACHMENT:attachments[i],g.RENDERBUFFER,r)
 }
 g.drawBuffers(attachments);
 let ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;
 g.bindFramebuffer(g.FRAMEBUFFER,single);
 for(let i=0;i<2;i++){
  const t=g.createTexture();layers.push(t);g.activeTexture(g.TEXTURE2+i);g.bindTexture(g.TEXTURE_2D,t);
  g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,w,h);
  for(const key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.LINEAR);
  for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE);
  g.framebufferTexture2D(g.FRAMEBUFFER,attachments[i],g.TEXTURE_2D,t,0)
 }
 ok=ok&&g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;
 g.bindFramebuffer(g.FRAMEBUFFER,null);g.activeTexture(g.TEXTURE0);
 if(!ok){release();return target={w,h,release(){}}}
 function resolve(amount){
  g.bindFramebuffer(g.DRAW_FRAMEBUFFER,single);
  for(let i=0;i<2;i++){
   g.readBuffer(attachments[i]);g.drawBuffers(i?[g.NONE,attachments[i]]:[attachments[0]]);
   g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT,g.NEAREST)
  }
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.DEPTH_TEST);g.bindVertexArray(screen);g.useProgram(pen);
  g.uniform1f(slot('widthPx'),Math.max(.85,Math.min(1.12,w/1250))*Math.min(1.5,devicePixelRatio));
  g.uniform1f(slot('opacity'),amount);g.drawArrays(g.TRIANGLES,0,3);
  g.bindVertexArray(null);g.useProgram(p);g.enable(g.DEPTH_TEST)
 }
 return target={w,h,ms,release,resolve}
}

function render(tag){
const amount=1-(tour==='running'?finish:+textureSwitch.checked);
const sheet=tag!==-2?paper(c.width,c.height):null;
if(sheet?.ms)g.bindFramebuffer(g.FRAMEBUFFER,sheet.ms);
g.uniform1i(loc('focusTag'),tag);g.uniform1f(loc('textured'),tour==='running'?finish:+textureSwitch.checked);
g.uniform1f(loc('perspectiveOn'),+perspectiveSwitch.checked);
g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
function draw(id){g.uniform1i(loc('passId'),id);if(id===3)g.drawArrays(g.TRIANGLES,0,6);else drawRange(id)}
const translucent=tag!==-2&&amount<1&&liquid.length>0;
g.uniform1i(loc('waterPass'),translucent?1:0);
draw(0);if(tag===-2)return;
if(translucent){
 g.uniform1i(loc('waterPass'),2);
 if(sheet?.ms)g.drawBuffers([g.COLOR_ATTACHMENT0,g.NONE]);
 // Only blend the nearest water surface, even where the mesh folds.
 g.colorMask(false,false,false,false);
 g.drawElements(g.TRIANGLES,liquid.length,g.UNSIGNED_INT,0);
 g.colorMask(true,true,true,true);g.depthFunc(g.EQUAL);
 g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);
 g.drawElements(g.TRIANGLES,liquid.length,g.UNSIGNED_INT,0);
 g.disable(g.BLEND);g.depthFunc(g.LESS);g.uniform1i(loc('waterPass'),0);
 if(sheet?.ms)g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);
}
if(mode==='floor'){
g.colorMask(false,false,false,false);draw(1);
g.colorMask(true,true,true,true);g.depthFunc(g.EQUAL);draw(1);g.depthFunc(g.LESS);
}
if((mode==='section'||reveal<300)&&g.getContextAttributes().stencil){
g.enable(g.STENCIL_TEST);g.stencilFunc(g.ALWAYS,0,255);
g.colorMask(false,false,false,false);g.disable(g.DEPTH_TEST);g.depthMask(false);
g.stencilOpSeparate(g.FRONT,g.KEEP,g.KEEP,g.INCR_WRAP);
g.stencilOpSeparate(g.BACK,g.KEEP,g.KEEP,g.DECR_WRAP);
drawContours();g.colorMask(true,true,true,true);g.enable(g.DEPTH_TEST);g.depthMask(true);
g.stencilFunc(g.NOTEQUAL,0,255);g.stencilOp(g.KEEP,g.KEEP,g.KEEP);
draw(3);g.disable(g.STENCIL_TEST);
if(terrainCount){g.bindVertexArray(capVAO);g.uniform1i(loc('passId'),5);g.drawArrays(g.TRIANGLES,count,terrainCount);g.bindVertexArray(null)}
}
sheet?.resolve?.(amount);
}
let waterFrame=0;let ready=false,tour=matchMedia('(prefers-reduced-motion: reduce)').matches?'done':'waiting';
let elapsed=0,prev=null,enteredAt=null,hovered=false,reveal=300,finish=1,orbitZoom=1;
const ease=t=>t*t*(3-2*t);
let restoreTexture=false;
function stopIntro(){
 if(tour==='running'){
   spin=$('autospin').checked=false;gap=0;textureSwitch.checked=restoreTexture;
   reveal=300;finish=1;orbitZoom=1;b=.51;dirty=true;
   $('viewStatus').textContent='Full model';
 }
 tour='done';dirty=true
}
function startIntro(){
 if(!ready){hovered=true;return}
 mode='whole';setMode('whole');x=y=gap=0;scale=1;parts.selectedIndex=0;
 perspectiveSwitch.checked=false;$('proj').textContent='Orthographic';
 if(tour!=='running')restoreTexture=textureSwitch.checked;
 textureSwitch.checked=true;spin=$('autospin').checked=true;
 tour='running';window.portfolioTrack?.('model_animation_start');elapsed=0;prev=null;pt=null;selectedTag=-1;dirty=true;
 $('hoverTip').style.display='none';
}
layout.addEventListener('pointerenter',()=>{hovered=true});
layout.addEventListener('pointerleave',()=>{hovered=false});
c.addEventListener('dblclick',e=>{e.preventDefault();startIntro()});
c.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();startIntro()}});
let tapped=-1000;
c.addEventListener('pointerup',e=>{
 if(e.pointerType!=='touch'||!drag||Math.hypot(e.offsetX-drag[0],e.offsetY-drag[1])>7)return;
 const now=performance.now();if(now-tapped<350){tapped=-1000;requestAnimationFrame(startIntro)}else tapped=now
});
layout.addEventListener('pointerdown',e=>{
 if(e.target.closest('#expand,#panel,.check'))return;
 if(e.target.closest('button,input,select,canvas,label'))stopIntro()
},true);
layout.addEventListener('keydown',e=>{
 if(e.target===c&&e.key==='Enter')return;
 if(['Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(e.key))stopIntro()
},true);

$('autospin').addEventListener('change',()=>{let manual=$('autospin').checked;stopIntro();spin=$('autospin').checked=manual;dirty=true});
document.addEventListener('visibilitychange',()=>{prev=null});
function tourStep(now,r){
 const visible=Math.min(innerHeight,r.bottom)-Math.max(0,r.top);
 if(tour==='waiting'&&mode!=='whole'){tour='done';dirty=true}
 if(tour==='waiting'&&ready){
   let ratio=visible/Math.min(innerHeight,r.height);
   if(ratio>=.62||(ratio>.22&&hovered)){enteredAt??=now}else enteredAt=null;
   if(enteredAt!==null&&now-enteredAt>=1400)startIntro()
 }
 if(tour!=='running')return;
 if(document.hidden||visible<.18*Math.min(r.height,innerHeight)||false){prev=null;return}
 if(prev!==null)elapsed+=Math.min(500,Math.max(0,now-prev));prev=now;
 const t=Math.min(elapsed/1000,20),ramp=(lo,hi)=>ease(Math.max(0,Math.min(1,(t-lo)/(hi-lo))));
 // A short acceleration and deceleration leave a steady orbit through the reveal.
 const phase=t<2?t*t/4:t>18?18-(20-t)*(20-t)/4:t-1;
 a=.62+Math.PI*2*phase/18;
 b=.51+.08*Math.sin(phase*Math.PI/18)-.35*(ramp(9,12.5)-ramp(16,19.9));
 orbitZoom=.79+.21*ramp(14,20);
 reveal=t<8?-10.4+58.4*(.68*t/8+.32*ramp(0,8)):300;
 gap=8.5*(ramp(9.6,12.3)-ramp(16.7,19.4));
 finish=1-ramp(12.6,13.45)+ramp(15.15,16.05)-(restoreTexture?0:ramp(18.8,20));
 textureSwitch.checked=finish>=.5;
 const status=t<8?'Horizontal section · '+Math.round(t/8*100)+'%':t<9.6?'Full model':t<16.7?'Exploded floors':'Reassembling floors';
 if($('viewStatus').textContent!==status)$('viewStatus').textContent=status;
 dirty=true;selectedTag=-1;pt=null;
 if(t===20){window.portfolioTrack?.('model_animation_complete');a=.62;stopIntro()}
}
function frame(){
requestAnimationFrame(frame);let r=c.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight){prev=null;enteredAt=null;return}
tourStep(performance.now(),r);
if(mode==='section')selectedTag=-1;let key=[mode,floor,cut,axis.selectedIndex,parts.selectedIndex,r.width,r.height,scale].join();
if(key!==last){last=key;dirty=true}
if(spin&&tour!=='running'){a+=.006;dirty=true}
let target=tour==='running'?gap:mode==='explode'?8.5:0,i=reveal<300?2:axis.selectedIndex,end=reveal<300?reveal:mode==='section'?[-133+266*cut,-107+214*cut,-10.4+58.4*cut][i]:300;
if(Math.abs(gap-target)>.01||limit!==end){gap+=(target-gap)*.18;limit=end;dirty=true}

if(textureSwitch.checked&&tour!=='running'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&performance.now()-waterFrame>66){dirty=true;waterFrame=performance.now()}
if(!dirty&&!pt)return;dirty=false;
let w=Math.round(r.width*Math.min(1.5,devicePixelRatio)),h=Math.round(r.height*Math.min(1.5,devicePixelRatio));if(c.width!==w||c.height!==h){c.width=w;c.height=h;g.viewport(0,0,w,h)}
let z=mode==='floor'?heights[floor+3]:12,s=Math.min(w/360,h/(201+gap*11))*2*scale*orbitZoom;
g.uniform1f(loc('seconds'),performance.now()*.001);g.uniform4f(loc('cam'),a,b,s/w,s/h);g.uniform4f(loc('pan'),x,y,gap,z);
g.uniform4f(loc('opts'),mode==='floor'?floor+3:tour==='running'?-2:-1,parts.selectedIndex,floor===-3?-15:z-.35,(heights[floor+4]??300));
g.uniform4f(loc('clipper'),+(i===0),+(i===1),+(i===2),limit);
shadowPass();if(pt){render(-2);let d=new Uint8Array(4);g.readPixels(Math.floor(pt[0]*w/r.width),h-1-Math.floor(pt[1]*h/r.height),1,1,g.RGBA,g.UNSIGNED_BYTE,d);
let [m,k,l]=Array.from(d,v=>v-1);selectedTag=m<0?-1:m+64*k+2048*l;let tip=$('hoverTip');tip.style.display=m<0?'none':'block';
if(m>=0){let info=kinds[k]+' · '+materials[m][0]+' · '+levelName(l-3)+' ('+heights[l]+' m)';tip.textContent=info;tip.style.left='12px';tip.style.top=(c.offsetTop+8)+'px';if(pt[2])$('details').textContent=info}pt=null}
render(selectedTag)}
g.uniform4fv(loc('colors[0]'),colors.flat());$('viewStatus').textContent='La Rivera · 16 levels';frame();
Promise.allSettled(materials.map(async([name,rgb,t],i)=>{if(!t)return;let im=new Image();im.src=pics[i];await im.decode();let tile=document.createElement("canvas");tile.width=tile.height=256;let ctx=tile.getContext("2d");ctx.drawImage(im,0,0);let pixels=new Uint8Array(ctx.getImageData(0,0,256,256).data.buffer);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,256,256,1,g.RGBA,g.UNSIGNED_BYTE,pixels);colors[i][3]=1})).then(()=>{g.generateMipmap(g.TEXTURE_2D_ARRAY);g.uniform4fv(loc('colors[0]'),colors.flat());ready=true;dirty=true});
const points=new Map();let pinch=null;
const gesture=()=>{let [p,q]=[...points.values()];return [Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1])),(p[0]+q[0])/2,(p[1]+q[1])/2]};
c.onpointerdown=e=>{points.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);
if(points.size>=2){pinch=[...gesture(),scale,x,y];drag=null;tapped=-1000;return}
drag=[e.offsetX,e.offsetY,a,b,x,y];c.setPointerCapture(e.pointerId)};
c.onpointermove=e=>{if(tour!=='done')return;if(points.has(e.pointerId))points.set(e.pointerId,[e.clientX,e.clientY]);
if(pinch&&points.size>=2){let [d,m,n]=gesture();scale=Math.max(.35,Math.min(25,pinch[3]*d/pinch[0]));let factor=Math.max(360/c.clientWidth,(201+gap*11)/c.clientHeight)/scale;x=pinch[4]+(m-pinch[1])*factor;y=pinch[5]-(n-pinch[2])*factor;dirty=true;pt=null;return}
if(!drag){pt=[e.offsetX,e.offsetY];return}let dx=e.offsetX-drag[0],dy=e.offsetY-drag[1];if(e.shiftKey){x=drag[4]+dx*360/c.clientWidth/scale;y=drag[5]-dy*360/c.clientWidth/scale}else{a=drag[2]+dx*.008;b=Math.min(1.57,Math.max(-1.5,drag[3]+dy*.008))}dirty=true};
c.onpointercancel=()=>{points.clear();pinch=drag=null};
c.onpointerup=e=>{points.delete(e.pointerId);if(pinch){if(!points.size)pinch=null;drag=null;return}if(drag&&Math.hypot(e.offsetX-drag[0],e.offsetY-drag[1])<5)pt=[e.offsetX,e.offsetY,true];drag=null};
c.onpointerleave=()=>{pt=null;selectedTag=-1;dirty=true;$('hoverTip').style.display='none'};
c.onwheel=e=>{if(tour!=='done'&&!e.ctrlKey)return;if(tour!=='done')stopIntro();e.preventDefault();scale=Math.min(25,Math.max(.35,scale*Math.exp(-e.deltaY*.001)))};
axis.onchange=()=>setMode('section');$('reset').addEventListener('click',()=>{a=.62;b=.51;x=y=0;parts.selectedIndex=axis.selectedIndex=0;textureSwitch.checked=false;spin=$('autospin').checked=false;dirty=true});
}
const layout=document.querySelector('.model-layout'),side=layout.querySelector('aside');
if(matchMedia('(pointer:coarse)').matches)document.querySelector('.viewbottom span').textContent='Drag to orbit · Pinch to zoom · Two fingers to pan';
function fold(hide){layout.classList.toggle('fold',hide);side.inert=hide;$('panel').setAttribute('aria-expanded',!hide);$('panel').textContent=hide?'Show settings':'Hide settings'}
fold(innerWidth<901);$('panel').onclick=()=>fold(!layout.classList.contains('fold'));
function enlarge(on){layout.classList.toggle('large',on);document.body.style.overflow=on?'hidden':'';$('expand').title=on?'Exit expanded view':'Expand view';$('expand').setAttribute('aria-label',$('expand').title);$('expand').setAttribute('aria-pressed',on);if(on)fold(true)}
$('expand').onclick=()=>enlarge(!layout.classList.contains('large'));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&layout.classList.contains('large'))enlarge(false)});
function showFilm(){
 if(layout.classList.contains('film'))return;
 layout.classList.add('film');
 const v=document.createElement('video'),hint=layout.querySelector('.viewbottom span');
 v.playsInline=true;v.muted=true;v.preload='metadata';v.tabIndex=0;
 v.setAttribute('aria-label','La Rivera model animation. Click to pause or resume. Double-click or press Enter to restart.');
 v.poster='la-rivera-still.jpg';v.src='la-rivera-orbit.mp4';
 c.replaceWith(v);$('viewStatus').textContent='Model animation · WebGL 2 unavailable';
 hint.textContent='Click to pause or resume · Double-click to replay';
 let automatic=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,resume=false,timer;
 function play(){automatic=false;resume=false;v.play().catch(()=>{hint.textContent='Tap the model to watch the animation'})}
 function replay(){v.currentTime=0;play()}
 function toggle(){if(v.ended)replay();else if(v.paused)play();else v.pause()}
 const watcher=new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>.18;
  if(!visible){if(!v.paused){resume=true;v.pause()}return}
  if(resume)play();else if(automatic&&(entry.intersectionRatio>=.62||entry.intersectionRect.height>innerHeight*.62||v.matches(':hover')))schedule()
 },{threshold:[0,.18,.4,.62,.9]});
 watcher.observe(v);
 function schedule(){setTimeout(()=>{if(visible&&automatic)play()},1400)}v.onpointerenter=schedule;
 let lastTap=-1000;
 v.onclick=()=>{let now=performance.now();clearTimeout(timer);if(now-lastTap<335){lastTap=-1000;replay()}else{lastTap=now;timer=setTimeout(toggle,340)}};
 v.ondblclick=e=>{e.preventDefault();clearTimeout(timer);replay()};
 v.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(e.key==='Enter')replay();else toggle()}};
 v.onended=()=>{hint.textContent='Double-click or tap twice to replay'};
 v.onplaying=()=>{hint.textContent='Click to pause or resume · Double-click to replay'};
 v.onerror=()=>{hint.textContent='Enable WebGL 2 to explore the model'};
}
if(g){
 let script=document.createElement('script');script.src='la-rivera-data.js';script.onload=()=>init().catch(err=>{console.error(err);showFilm()});script.onerror=showFilm;document.body.append(script);
}else showFilm();