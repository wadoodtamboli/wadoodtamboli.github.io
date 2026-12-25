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
let p=g.createProgram();
function shader(type,src){let s=g.createShader(type);g.shaderSource(s,'#version 300 es\nprecision highp float;precision highp int;\n'+src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(p,s)}
shader(g.VERTEX_SHADER,`
layout(location=0) in vec3 xyz;layout(location=1) in vec3 extra;
uniform mat3 sunBasis;out vec3 solar;uniform vec4 cam,pan,clipper,opts;uniform int passId;uniform float perspectiveOn;out vec3 pos;out vec2 uv;flat out int tag;
void main(){tag=int(extra.z)&65535;uv=extra.xy/170.;pos=xyz/vec3(220.,220.,650.);
if(passId==2){pos=xyz;tag=7<<11;}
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
if(passId>=2)bias=0.;
vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xy;
gl_Position=vec4((q.x+pan.x)*cam.z,(q.y*sin(b)+v.z*cos(b)+pan.y)*cam.w,(q.y*cos(b)-v.z*sin(b)-bias)/460.,1.+perspectiveOn*(q.y*cos(b)-v.z*sin(b))/520.);}`);
shader(g.FRAGMENT_SHADER,`
uniform highp sampler2DShadow shadowTex;uniform vec3 sunlight;uniform float texel;
in vec3 solar;in vec3 pos;in vec2 uv;flat in int tag;layout(location=0) out vec4 frag;layout(location=1) out vec4 mask;uniform highp sampler2D footprint;
uniform highp sampler2DArray tex;uniform vec4 colors[64],opts,clipper;uniform int focusTag,passId;uniform float textured;
void main(){mask=vec4(0.,0.,1.,1.);if(passId==2||passId==3){frag=vec4(125.,19.,42.,255.)/255.;return;}int k=(tag>>6)&31,m=tag&63,l=tag>>11;vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
int filterId=int(opts.y);
if(filterId==1&&k!=8&&k!=15&&k!=16)discard;
if(filterId==2&&(k<4||k==10||k==11))discard;
if(filterId==3&&k<17)discard;if(filterId==4&&(k==9))discard;
if(opts.x>=0.&&(passId==1?float(l)>=opts.x:float(l)!=opts.x||pos.z>opts.w))discard;
if(dot(pos,clipper.xyz)>clipper.w)discard;
if(passId==4){frag=vec4(1.);return;}
vec4 base=colors[m];
vec2 coords=vec2(uv.x,1.-uv.y);
vec3 col=base.a>.5?texture(tex,vec3(coords,float(m))).rgb:base.rgb;
if(m==53)col=mix(vec3(.35,.56,.66),col,.35);
if(m==50)col=vec3(.94,.93,.89);
if(m==37)col=vec3(.39,.53,.49);
// Outline the envelope only. Glazing and doors belong to the same silhouette.
vec2 plan=(pos.xy-vec2(0.))*vec2(220.,220.)/65536.+.5;
bool insidePlan=textureLod(footprint,plan,0.).r>.5;
bool lawn=m==17;
bool roof=(k==8&&m==50)&&pos.z>5.0;
bool structure=k<=3||k==6||k==7||k==8||k==10||k==11||k==15||k==16||roof||(false);
if(k==8&&(m!=50))structure=false;
bool building=insidePlan&&structure&&!lawn;
if(passId==0)mask=vec4(float(building),float(building&&roof&&n.z>.86),float(k==4||k>=17||k==5),1.);
vec3 clay=(m>=14&&m<=16)?vec3(.58,.62,.64):vec3(.945);
if(lawn&&textured<1.){
 // Two fixed model-space scales, with a fine stipple at overview scale.
 vec2 q=pos.xy+pos.z*vec2(.31,.73);
 vec2 stepXY=fwidth(q);
 float fine=textureLod(tex,vec3(q/54.,63.),max(0.,log2(max(stepXY.x,stepXY.y)*3.))).r;
 float broad=textureLod(tex,vec3(q/123.,63.),0.).g;
 clay=vec3(.878+.205*(fine-.5)+.045*(broad-.5));
}
col=mix(clay,col,textured);
if(passId==1){frag=vec4(col*.095,.14);return;}
if(focusTag==-2){frag=vec4(float(m+1),float(k+1),float(l+1),255.)/255.;return;}

float direct=max(dot(n,sunlight),0.);
float visibility=1.;
vec3 sc=solar*.5+.5;
if(texel>0. && direct>0. && all(lessThan(abs(solar),vec3(.998)))){
 sc.z-=.00011+texel*1.0*min(4.,sqrt(max(0.,1.-direct*direct))/max(.05,direct));
 visibility=texture(shadowTex,sc);
}
float light=.59+.10*n.z+.47*direct*visibility;
frag=vec4(mix(col*light,vec3(.75,.1,.22),tag==focusTag&&clipper.w>250.?.52:0.),1.);}`);
g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
let loc=n=>g.getUniformLocation(p,n);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,buf,g.STATIC_DRAW);
for(let i=0;i<2;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.SHORT,false,12,i*6)}
g.enable(g.DEPTH_TEST);g.disable(g.DITHER);g.bindTexture(g.TEXTURE_2D_ARRAY,g.createTexture());g.texStorage3D(g.TEXTURE_2D_ARRAY,9,g.RGBA8,256,256,64);
// Projected upper-storey footprint, stored as runs of occupied texels.
const occupancy=new Uint8Array(1024*1024);
const spans=new DataView(Uint8Array.from(atob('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'),v=>v.charCodeAt(0)).buffer);
for(let j=0;j<spans.byteLength;j+=8)occupancy.fill(255,spans.getUint32(j,true),spans.getUint32(j+4,true));
g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,g.createTexture());
g.texImage2D(g.TEXTURE_2D,0,g.R8,1024,1024,0,g.RED,g.UNSIGNED_BYTE,occupancy);
g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);
g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
g.uniform1i(loc('footprint'),4);g.activeTexture(g.TEXTURE0);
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
  const start=storeyOffsets[floor+3],end=storeyOffsets[floor+4];
  g.drawArrays(g.TRIANGLES,pass===1?0:start,pass===1?start:end-start);
 }else if(reveal<300||(mode==='section'&&axis.selectedIndex===2)){
  let n=storeyMin.length;
  while(n>0&&storeyMin[n-1]>limit)n--;
  g.drawArrays(g.TRIANGLES,0,storeyOffsets[n]);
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
const units=[220,220,650],origin=[0,0,0],plane=(limit-origin[d])*units[d]+.001,adj=new Map(),tris=[],profile=[];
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
u.edges.push(v)
}
for(let start of adj.values()){
while(start.edges.length){
let path=[],seen=new Map(),q=start;
while(q){
if(seen.has(q)){
let n=seen.get(q);
for(let j=n+1;j+1<path.length;j++)tris.push(...q.p,...path[j].p,...path[j+1].p);
while(path.length>n)seen.delete(path.pop())
}
seen.set(q,path.length);path.push(q);q=q.edges.pop()
}
}}
count=tris.length/3;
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
uniform sampler2D imageTex,edgeTex;
uniform float widthPx,opacity;
void main(){
 vec4 color=texture(imageTex,st);
 vec2 pixel=widthPx/vec2(textureSize(edgeTex,0));
 vec3 center=texture(edgeTex,st).rgb;
 vec2 edges=vec2(0.);
 for(int j=0;j<4;j++){
  vec2 dir=j==0?vec2(1,0):j==1?vec2(0,1):j==2?vec2(.707,.707):vec2(.707,-.707);
  vec4 a=texture(edgeTex,st+dir*pixel),b=texture(edgeTex,st-dir*pixel);
  vec2 stroke=abs(a.rg-b.rg);
  
  // Ignore gaps enclosed by the building rather than tracing every recess.
  if(stroke.x>.15){
   vec2 ray=dir*pixel*sign(b.r-a.r);
   float closed=max(texture(edgeTex,st+ray*4.).r,texture(edgeTex,st+ray*8.).r);
   stroke.x*=1.-smoothstep(.15,.9,closed);
  }
  edges=max(edges,stroke*(1.-max(a.b,b.b)));
 }
 float line=max(smoothstep(.16,.93,edges.x),.48*smoothstep(.32,1.,edges.y));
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
  g.uniform1f(slot('widthPx'),Math.max(.86,Math.min(1.34,w/1100))*Math.min(1.5,devicePixelRatio));
  g.uniform1f(slot('opacity'),amount);g.drawArrays(g.TRIANGLES,0,3);
  g.bindVertexArray(null);g.useProgram(p);g.enable(g.DEPTH_TEST)
 }
 return target={w,h,ms,release,resolve}
}

function render(tag){
const amount=1-(tour==='running'?finish:+textureSwitch.checked);
const sheet=tag!==-2&&amount>0?paper(c.width,c.height):null;
if(sheet?.ms)g.bindFramebuffer(g.FRAMEBUFFER,sheet.ms);
g.uniform1i(loc('focusTag'),tag);g.uniform1f(loc('textured'),tour==='running'?finish:+textureSwitch.checked);
g.uniform1f(loc('perspectiveOn'),+perspectiveSwitch.checked);
g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
function draw(id){g.uniform1i(loc('passId'),id);if(id===3)g.drawArrays(g.TRIANGLES,0,6);else drawRange(id)}
draw(0);if(tag===-2)return;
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
if(terrainCount){g.bindVertexArray(capVAO);g.uniform1i(loc('passId'),2);g.drawArrays(g.TRIANGLES,count,terrainCount);g.bindVertexArray(null)}
}
sheet?.resolve?.(amount);
}
let ready=false,tour=matchMedia('(prefers-reduced-motion: reduce)').matches?'done':'waiting';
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

if(!dirty&&!pt)return;dirty=false;
let w=Math.round(r.width*Math.min(1.5,devicePixelRatio)),h=Math.round(r.height*Math.min(1.5,devicePixelRatio));if(c.width!==w||c.height!==h){c.width=w;c.height=h;g.viewport(0,0,w,h)}
let z=mode==='floor'?heights[floor+3]:12,s=Math.min(w/360,h/(201+gap*11))*2*scale*orbitZoom;
g.uniform4f(loc('cam'),a,b,s/w,s/h);g.uniform4f(loc('pan'),x,y,gap,z);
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