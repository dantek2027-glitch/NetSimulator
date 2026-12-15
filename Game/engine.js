(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rgb(hex,k=1){let n=parseInt(hex.replace("#",""),16);return [((n>>16)&255)/255*k,((n>>8)&255)/255*k,(n&255)/255*k]}
class Mesh{
constructor(){this.v=[]}
tri(a,b,c,col){for(let p of [a,b,c])this.v.push(...p,...col)}
quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
box(x,y,z,w,h,d,col,yaw=0){let a=w/2,b=d/2,cs=Math.cos(yaw),sn=Math.sin(yaw);let p=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b],[-a,h,-b],[a,h,-b],[a,h,b],[-a,h,b]].map(v=>[x+v[0]*cs+v[2]*sn,y+v[1],z-v[0]*sn+v[2]*cs]);for(let f of [[0,1,5,4,.88],[1,2,6,5,.74],[2,3,7,6,.95],[3,0,4,7,.82],[4,5,6,7,1.06],[3,2,1,0,.70]])this.quad(p[f[0]],p[f[1]],p[f[2]],p[f[3]],rgb(col,f[4]));}
// Shaded low-poly silhouette: connected rectangular rings, tapered corners.
loft(x,y,z,rings,col,yaw=0){
 const cs=Math.cos(yaw),sn=Math.sin(yaw);
 const points=rings.map(([h,w,d,offset=0])=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[x+a*cs+(b+offset)*sn,y+h,z-a*sn+(b+offset)*cs]));
 for(let k=0;k<points.length-1;k++)for(let j=0;j<4;j++){const a=points[k],b=points[k+1],i=(j+1)%4;this.quad(a[j],a[i],b[i],b[j],rgb(col,[.83,.73,.98,.89][j]))}
 const a=points.at(-1);this.quad(a[0],a[1],a[2],a[3],rgb(col,1.07));
}
disc(x,y,z,rx,rz,color,yaw=0,n=16){
 const cs=Math.cos(yaw),sn=Math.sin(yaw),p=k=>{let a=Math.PI*2*k/n,u=Math.cos(a)*rx,v=Math.sin(a)*rz;return[x+cs*u+sn*v,y,z-sn*u+cs*v]};
 for(let k=0;k<n;k++)this.tri([x,y,z],p(k),p(k+1),rgb(color))
}
cylinder(x,y,z,r,h,col,n=10,r2=r){
 for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,A=[x+r*Math.cos(a),y,z+r*Math.sin(a)],B=[x+r*Math.cos(b),y,z+r*Math.sin(b)],C=[x+r2*Math.cos(b),y+h,z+r2*Math.sin(b)],D=[x+r2*Math.cos(a),y+h,z+r2*Math.sin(a)];this.quad(A,B,C,D,rgb(col,.8+.17*Math.cos(a-.8)));this.tri([x,y+h,z],D,C,rgb(col,1.06))}
}
limb(a,b,w,d,col){
 let dir=b.map((v,i)=>v-a[i]),len=Math.hypot(...dir);if(len<.001)return;
 dir=dir.map(v=>v/len);let u=[dir[2],0,-dir[0]],ul=Math.hypot(...u);u=ul>.001?u.map(v=>v/ul):[1,0,0];let v=[dir[1]*u[2]-dir[2]*u[1],dir[2]*u[0]-dir[0]*u[2],dir[0]*u[1]-dir[1]*u[0]];
 let ring=(q)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([j,k])=>q.map((n,i)=>n+j*u[i]*w/2+k*v[i]*d/2)),A=ring(a),B=ring(b);
 // Arms/legs keep their thickness while joints bend.
 for(let i=0;i<4;i++)this.quad(A[i],A[(i+1)%4],B[(i+1)%4],B[i],rgb(col,[.92,.76,.88,1][i]));this.quad(B[0],B[1],B[2],B[3],rgb(col,.85));
}
line(x1,y,z1,x2,z2,w,col){let dx=x2-x1,dz=z2-z1;this.box((x1+x2)/2,y,(z1+z2)/2,w,w,Math.max(w,Math.hypot(dx,dz)),col,Math.atan2(dx,dz))}
plane(x,y,z,w,d,col){this.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],rgb(col))}
roof(x,y,z,w,d,col){let l=x-w*.56,r=x+w*.56,f=z-d*.55,b=z+d*.55;let a=[l,y,f],q=[r,y,f],e=[r,y,b],d0=[l,y,b],m=[x,y+1.9,f],n=[x,y+1.9,b];this.quad(a,d0,n,m,rgb(col,1));this.quad(q,e,n,m,rgb(col,.76));this.tri(a,q,m,rgb(col,.86));this.tri(d0,e,n,rgb(col,.94));}
}
// Static geometry is grouped into 24m tiles; large surfaces remain in a common batch.
function chunkMesh(mesh){
 const bins=new Map();
 for(let i=0;i<mesh.v.length;i+=18){const a=mesh.v, xs=[a[i],a[i+6],a[i+12]],zs=[a[i+2],a[i+8],a[i+14]],wide=Math.max(...xs)-Math.min(...xs)>24||Math.max(...zs)-Math.min(...zs)>24,tx=Math.floor((xs[0]+xs[1]+xs[2])/72),tz=Math.floor((zs[0]+zs[1]+zs[2])/72),key=wide?"global":tx+","+tz;
 if(!bins.has(key))bins.set(key,{x:tx*24+12,z:tz*24+12,global:wide,v:[]});
 const b=bins.get(key);for(let j=i;j<i+18;j++)b.v.push(a[j]);
 }return [...bins.values()].map(b=>({...b,v:new Float32Array(b.v)}))
}
function visibleChunk(b,cam,range=105){if(b.global)return true;let dx=b.x-cam.eye[0],dz=b.z-cam.eye[2],dist=Math.hypot(dx,dz);if(dist>=range)return false;if(dist<31)return true;return dx*cam.forward[0]+dz*cam.forward[2]>-28}
function renderScale(canvas,quality,software=false){let dpr=typeof devicePixelRatio==="number"?devicePixelRatio:1;let target=quality==="retro"?.72:Math.min(2,dpr||1.5);if(software)target=Math.min(target,1.05);return Math.min(target,Math.sqrt((software?600000:2200000)/Math.max(1,canvas.clientWidth*canvas.clientHeight)))}
function init(canvas){
const gl=canvas.getContext("webgl",{antialias:true,alpha:false,powerPreference:"high-performance"});if(!gl)return initSoftware(canvas);
const vs=`attribute vec3 aPos,aColor;uniform vec3 uEye,uRight,uUp,uForward,uLight;uniform float uAspect;varying mediump vec3 vColor;varying mediump vec3 vWorld;varying mediump float vDepth;void main(){vWorld=aPos;vec3 d=aPos-uEye;float z=dot(d,uForward);gl_Position=vec4(dot(d,uRight)*1.55/uAspect,dot(d,uUp)*1.55,z*1.00182-.40036,z);vColor=aColor*uLight;vDepth=z;}`;
const fs=`precision mediump float;varying mediump vec3 vColor;varying mediump vec3 vWorld;varying mediump float vDepth;uniform vec3 uFog;uniform float uRetro;void main(){float fog=smoothstep(48.,142.,vDepth);float grain=fract(dot(mod(floor(vWorld*7.0),17.0),vec3(.1031,.11369,.13787)));vec3 shaded=vColor*(.975+.05*grain);vec3 c=mix(shaded,uFog,fog);float dith=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)*.006;gl_FragColor=vec4(mix(clamp(c,0.,1.),floor(clamp(c+dith,0.,1.)*48.)/48.,uRetro),1.);}`;
function shader(type,src){let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const loc={};["uEye","uRight","uUp","uForward","uLight","uFog","uAspect","uRetro"].forEach(n=>loc[n]=gl.getUniformLocation(prog,n));
const ap=gl.getAttribLocation(prog,"aPos"),ac=gl.getAttribLocation(prog,"aColor"),dyn=gl.createBuffer();let chunks=[],camera=null;
function upload(mesh){chunks.forEach(c=>gl.deleteBuffer(c.buf));chunks=chunkMesh(mesh).map(c=>{let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,c.v,gl.STATIC_DRAW);return {buf,len:c.v.length,x:c.x,z:c.z,global:c.global}})}
function draw(buf,len){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(ac);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(ac,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,len/6)}
function render(mesh,cam,light,sky,quality){let scale=renderScale(canvas,quality);let w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}camera={...cam,aspect:w/h};gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(let [key,val]of [["uEye",cam.eye],["uRight",cam.right],["uUp",cam.up],["uForward",cam.forward],["uLight",light],["uFog",sky]])gl.uniform3fv(loc[key],val);gl.uniform1f(loc.uAspect,w/h);gl.uniform1f(loc.uRetro,quality==="retro"?1:0);for(let c of chunks)if(visibleChunk(c,cam,155))draw(c.buf,c.len);let a=new Float32Array(mesh.v);gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);draw(dyn,a.length)}
function project(x,y,z){if(!camera)return null;let d=[x-camera.eye[0],y-camera.eye[1],z-camera.eye[2]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),dep=dot(d,camera.forward);return {x:dot(d,camera.right)*1.55/camera.aspect/Math.max(.1,dep),y:dot(d,camera.up)*1.55/Math.max(.1,dep),dep}}
return {upload,render,project}
}
function initSoftware(canvas){
 const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("Motor gráfico no disponible");
 let staticMesh=[],camera=null;
 function upload(mesh){staticMesh=chunkMesh(mesh)}
 function project(x,y,z){if(!camera)return null;let d=[x-camera.eye[0],y-camera.eye[1],z-camera.eye[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],dep=dot(d,camera.forward);return{x:dot(d,camera.right)*1.55/camera.aspect/Math.max(.1,dep),y:dot(d,camera.up)*1.55/Math.max(.1,dep),dep}}
 function render(mesh,cam,light,sky,quality){
  let scale=renderScale(canvas,quality,true),w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  camera={...cam,aspect:w/h};let color=sky.map(v=>Math.round(v*255));ctx.fillStyle="rgb("+color.join(",")+")";ctx.fillRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
  const far=[],ground=[],near=.22,ex=cam.eye[0],ey=cam.eye[1],ez=cam.eye[2],r=cam.right,u=cam.up,f=cam.forward,k=h*.775;
  function calc(arr,i){let x=arr[i]-ex,y=arr[i+1]-ey,z=arr[i+2]-ez;return [r[0]*x+r[1]*y+r[2]*z,u[0]*x+u[1]*y+u[2]*z,f[0]*x+f[1]*y+f[2]*z]}
  function inspect(arr){for(let i=0;i<arr.length;i+=18){
   let v0=calc(arr,i),v1=calc(arr,i+6),v2=calc(arr,i+12);
   if(v0[2]<near&&v1[2]<near&&v2[2]<near)continue;
   if(Math.min(v0[2],v1[2],v2[2])>110)continue;
   let pts=[v0,v1,v2];if(pts.some(v=>v[2]<near)){let clipped=[];for(let j=0;j<pts.length;j++){let a=pts[j],b=pts[(j+1)%pts.length],ain=a[2]>=near,bin=b[2]>=near;if(ain)clipped.push(a);if(ain!==bin){let q=(near-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,near])}}pts=clipped;if(pts.length<3)continue}
   let poly=[],minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9,dep=0;
   for(let v of pts){let X=w/2+v[0]*k/v[2],Y=h/2-v[1]*k/v[2];poly.push(X,Y);minX=Math.min(minX,X);maxX=Math.max(maxX,X);minY=Math.min(minY,Y);maxY=Math.max(maxY,Y);dep+=v[2]}
   if(maxX<0||minX>w||maxY<0||minY>h||maxX-minX<.20||maxY-minY<.20)continue;
   dep/=pts.length;let fog=clamp((dep-48)/94,0,1),col=[0,1,2].map(j=>Math.round(clamp(arr[i+3+j]*light[j]*(1-fog)+sky[j]*fog,0,1)*255)),flat=Math.max(arr[i+1],arr[i+7],arr[i+13])<.185;
   let item={poly,depth:dep,color:"rgb("+col.join(",")+")",y:Math.max(arr[i+1],arr[i+7],arr[i+13])};(flat?ground:far).push(item)
  }}
  for(let c of staticMesh)if(visibleChunk(c,cam,85))inspect(c.v);inspect(mesh.v);ground.sort((a,b)=>a.y-b.y||b.depth-a.depth);far.sort((a,b)=>b.depth-a.depth);
  function draw(list){for(let item of list){let p=item.poly;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fillStyle=item.color;ctx.fill();ctx.strokeStyle=item.color;ctx.lineWidth=.35;ctx.stroke()}}
  draw(ground);draw(far)
 }
 return {upload,render,project};
}
function map(){
const m=new Mesh(),obstacles=[],buildings=[],roads=[];
const bounds={minX:-90,maxX:90,minZ:-76,maxZ:116};
function building(x,z,w,d,h,col,r,side=1,flat=false){
m.plane(x+.65,.045,z+.65,w+1.8,d+1.8,"#738b6d");m.box(x,.05,z,w,h,d,col);
m.box(x,.05,z,w+.18,.25,d+.18,"#798381");m.box(x,h-.2,z,w+.14,.18,d+.14,"#d0ccba");
 // Window frames, glass and floor lines across all facades give each building depth.
 let floors=Math.max(1,Math.floor(h/2.75)), rows=Math.max(2,Math.floor(w/2.25)),cols=Math.max(2,Math.floor(d/2.35));
 for(let fl=0;fl<floors;fl++){let yy=1.3+fl*2.55;
  if(yy+1.1>h-.18)break;
  for(let n=0;n<rows;n++){let xx=x-w/2+(n+.5)*w/rows;
   for(let zz of [-1,1]){m.box(xx,yy,z+zz*(d/2+.035),1.22,1.15,.08,"#bfc3b9");m.box(xx,yy+.12,z+zz*(d/2+.085),1.03,.92,.065,"#416775");m.box(xx-.26,yy+.68,z+zz*(d/2+.12),.13,.29,.035,"#8aa7aa");m.box(xx,yy-.07,z+zz*(d/2+.16),1.40,.09,.18,"#a5a49b")}
  }
  for(let n=0;n<cols;n++){let zz=z-d/2+(n+.5)*d/cols;for(let xx of [-1,1]){m.box(x+xx*(w/2+.045),yy,zz,.08,1.15,1.26,"#c4c7ba");m.box(x+xx*(w/2+.1),yy+.12,zz,.055,.94,1.06,"#507888");m.box(x+xx*(w/2+.146),yy+.25,zz+.29,.04,.57,.06,"#8aabaf")}}
 }
 if(h>7){for(let k=2.7;k<h-.45;k+=2.65)m.box(x,k,z,w+.15,.10,d+.15,"#abaeaa")}
 
if(flat){m.box(x,h+.04,z,w+.45,.25,d+.45,r);for(let i=0;i<3;i++){m.box(x-w*.26+i*w*.26,h+.3,z,.95,.55,1.1,"#71898b");m.box(x-w*.26+i*w*.26,h+.85,z,.8,.045,.9,"#9cb0a4")}}
else m.roof(x,h+.08,z,w,d,r);
let f=x-side*(w/2+.03);m.box(f,.05,z,.12,2.05,1.38,"#6b5446");m.box(f-side*.08,.92,z+.40,.06,.10,.11,"#e4cd87");
m.box(x-side*(w/2+1.35),.06,z,2.6,.06,1.7,"#c8c4a5");m.box(x-side*(w/2+.55),.14,z,1.1,.13,1.9,"#abac96");
for(let i=0;i<4;i++)m.box(f-side*.04,.35+i*.3,z+d*.43,.07,.14,.35,"#a98c72");
buildings.push({x,z,w,d});obstacles.push([x-w/2-.15,x+w/2+.15,z-d/2-.15,z+d/2+.15])
}
function tree(x,z,k=1){obstacles.push([x-.25*k,x+.25*k,z-.25*k,z+.25*k]);
m.disc(x+.55*k,.052,z+.45*k,1.7*k,1.05*k,"#6e895f");m.cylinder(x,0,z,.18*k,2.2*k,"#77634a",7,.105*k);
let evergreen=Math.abs(Math.sin(x*17+z*19))>.62;
if(evergreen){for(let q=0;q<3;q++)m.cylinder(x,(1.2+q*.7)*k,z,(1.0-q*.23)*k,1.5*k,["#315f4d","#437a55","#608a5c"][q],8,.12*k)}
else{m.cylinder(x,1.25*k,z,.56*k,1.1*k,"#3d7351",8,1.05*k);m.cylinder(x,2.35*k,z,1.05*k,.86*k,"#588e59",8,.50*k);m.cylinder(x+.60*k,1.9*k,z-.15*k,.62*k,.75*k,"#78a262",7,.35*k);m.cylinder(x-.60*k,1.85*k,z+.3*k,.66*k,.85*k,"#4b8257",7,.30*k)}
}
function pole(x,z){obstacles.push([x-.19,x+.19,z-.19,z+.19]);m.plane(x,.06,z,.55,.55,"#8e9075");m.box(x,.04,z,.26,5.1,.26,"#776958");m.box(x,4.84,z,1.32,.17,.22,"#585e5a");m.box(x-.46,5.01,z,.13,.20,.13,"#bcd3be");m.box(x+.46,5.01,z,.13,.20,.13,"#bcd3be");m.box(x+.14,2.6,z,.22,.55,.4,"#626f68")}
m.box(0,-.31,20,212,.31,218,"#86a878");
for(let i=0;i<120;i++){let x=Math.sin(i*85.771)*43,z=(i*12.917)%95-37;if(Math.abs(x)>8&&Math.abs(z)>3&&Math.abs(z-28)>3)m.plane(x,.012,z,.8+(i%3)*1.3,.8+(i%4)*.8,["#86a66d","#9ab77c","#93af73"][i%3])}
function road(x,z,w,d){roads.push({x,z,w,d});m.box(x,.014,z,w,.035,d,"#4f5a65")}
road(0,20,9,195);for(let z of [-40,0,28,68,104])road(0,z,184,7.8);
for(let x of [-78,-40,40,78])road(x,20,8.2,195);
for(let x of [-78,-40,40,78])for(let z=-74;z<116;z+=6)if(![-40,0,28,68,104].some(q=>Math.abs(q-z)<5))m.plane(x,.061,z,.13,2.5,"#e6cf8b");
for(let z of [-40,0,28,68,104])for(let x=-89;x<90;x+=6)if(![-78,-40,0,40,78].some(q=>Math.abs(x-q)<5))m.plane(x,.062,z,2.4,.13,"#e6cf8b");
for(let z=-73;z<116;z+=5)if((z<-42||z>64)&&![-40,68,104].some(q=>Math.abs(q-z)<5))m.plane(0,.061,z,.13,2.3,"#e6cf8b");
for(let x of [-78,-40,40,78])for(let side of [-1,1])for(let [z,d] of [[-59,28],[-20,30],[14,18],[48,29],[86,25],[111,5]])m.box(x+side*4.9,.055,z,1.4,.085,d,"#c3c6b7");
for(let z of [-40,68,104])for(let side of [-1,1])for(let x of [-59,-20,20,59])m.box(x,.055,z+side*4.7,29,.08,1.3,"#c3c6b7");
for(let s of [-1,1]){
 for(let [z,d] of [[-21,36],[14,18],[49,30]])m.box(s*5.2,.044,z,1.4,.105,d,"#c4c7b4");
 for(let z=-34;z<64;z+=2.5)if(Math.abs(z)>5&&Math.abs(z-28)>5)m.box(s*5.18,.153,z,1.35,.01,.042,"#979e90");
 for(let zz of [0,28]){m.box(s*21,.076,zz-4.65,30,0.09,1.35,"#c4c7b4");m.box(s*21,.076,zz+4.65,30,.09,1.35,"#c4c7b4")}
 for(let z=-30;z<64;z+=6)if(Math.abs(z)>5&&Math.abs(z-28)>6)m.box(s*4.38,.052,z,.12,.013,2.2,"#afbaa9");
}
for(let z=-41;z<61;z+=4.8)if(Math.abs(z)>5&&Math.abs(z-28)>5)m.box(0,.06,z,.13,.012,2.0,"#e3d6a0");
for(let zz of [0,28]){for(let xx=-34;xx<34;xx+=5)if(Math.abs(xx)>6)m.box(xx,.084,zz,2.15,.01,.12,"#ded29e");for(let xx=-3.5;xx<4;xx+=1.15){m.box(xx,.1,zz-4.0,.60,.012,1.5,"#e0dfc6");m.box(xx,.1,zz+4.0,.60,.012,1.5,"#e0dfc6")}}
building(15,11,9,8,3.6,"#dbb98e","#8e6254",1);building(-15,11,9,8,3.8,"#b4c9bf","#61798a",-1);building(15,21,9,7,3.7,"#c7b0cb","#776c91",1);building(-15,20,10,7,4.1,"#e1c69a","#8e7762",-1,true);
building(16,39,11,11,5.2,"#9ebfc3","#678691",1,true);building(-15,39,9,10,4.2,"#d0b7a0","#845c66",-1);building(15,-13,9,9,3.5,"#b3cfa9","#778f65",1);building(-15,-15,10,9,4.8,"#607c82","#516f76",-1,true);
building(28,13,9,9,5.5,"#97aeba","#647682",1,true);building(-28,13,9,9,5.6,"#c6b69f","#8a7f73",-1,true);
building(-28,39,9,9,3.6,"#aebfa4","#7f9479",-1);building(28,40,10,10,4.1,"#e1c9a8","#946f66",1);building(-28,-13,9,9,4.5,"#b6bbcf","#686980",-1,true);
for(let s of [-1,1]){for(let z of [-26,-21,-6,5,16,23,35,48,55]){pole(s*6,z);if(z<55){let zz=[-26,-21,-6,5,16,23,35,48,55],nz=zz[zz.indexOf(z)+1];m.line(s*6,5.12,z,s*6,nz,.045,"#424f4f")}}for(let z=-28;z<60;z+=6){if(Math.abs(z)>5&&Math.abs(z-28)>6){tree(s*20.5,z,.8+(Math.abs(Math.sin(z))*.4));if(z%3===0)tree(s*33,z+1,1.3)}}}
for(let i=0;i<6;i++){m.box(-8-.32*i,.14,33,.25,1.1,.25,"#8c7356");m.box(-8-.32*i,.72,33,.34,.12,.20,"#8c7356")}
for(let i=0;i<7;i++){m.box(20.5+i*.45,.1,-5,.32,.26,.33,"#5e8a57");m.box(20.5+i*.45,.36,-5,.25,.18,.25,"#d39a74")}

for(let [x,z]of [[-7,-16],[8.5,8],[-8.3,20],[9.3,39]]){m.plane(x,.108,z,2.0,2.0,"#b5c6a0");m.box(x,.11,z,1.2,.1,1.2,"#b9c3aa")}
// West: the park and residential streets. East: downtown & logistics. North/south connect through full avenue grid.
const wallColors=["#d1b697","#b3c6b3","#d1a99b","#b7bdc9","#e1cfaa","#a9c3c7"],roofColors=["#925d51","#647e7e","#536e67","#82686e","#8e795b"];
for(let x of [-59,59])for(let z of [-58,-20,14,47,86]){
 if(x===-59&&z===47)continue;
 if(x===59&&z===86)continue;
 let downtown=x===59&&z>=14&&z<=47;
 let industrial=x===59&&z<0;
 if(industrial){building(x,z,23,17,5.6,"#8fa5a5","#516a73",1,true);for(let q=-2;q<=2;q++)m.box(x+q*4,.08,z-8.62,2.9,3.25,.12,"#526773");continue}
 for(let j of [-1,1])for(let k of [-1,1]){
 let xx=x+j*8,zz=z+k*7,idx=Math.abs(Math.round(xx*13+zz*7))%wallColors.length,h=downtown?8+idx*2.6:3.4+idx*.25;
 building(xx,zz,downtown?11.3:9.6,downtown?10.1:8.3,h,wallColors[idx],roofColors[idx%5],j,downtown||idx%3===0);
 if(!downtown)tree(xx+j*6.5,zz+k*4.8,.85)
 }
}
// Lower and upper neighborhoods close the original main avenue.
for(let z of [-58,86])for(let x of [-28,-15,15,28]){
 let i=Math.abs(Math.round(x+z))%wallColors.length;building(x,z,10.2,13,4.4+i*.72,wallColors[i],roofColors[i%5],x>0?1:-1,i%2===0);tree(x+(x>0?6:-6),z+8,.9)
}
for(let x of [-86,86])for(let z of [-58,-20,14,47,86]){if(Math.abs(x)===86)tree(x,z,1.05)}
// Urban park with paths, circular fountain, trees, beds and benches.
m.plane(-59,.06,47,27,28,"#94b47b");m.plane(-59,.074,47,3.2,26,"#d6cdb0");m.plane(-59,.075,47,26,3,"#d6cdb0");
for(let x of [-69,-49])for(let z of [38,43,51,56])tree(x,z,1.12);
m.cylinder(-59,.08,47,3.35,.42,"#bebdb4",24,3.35);m.disc(-59,.516,47,2.98,2.98,"#679ba6",0,24);m.cylinder(-59,.52,47,.35,1.16,"#b9c7c5",10,.20);m.cylinder(-59,1.53,47,.72,.18,"#a4bec0",12,.48);m.cylinder(-59,1.66,47,.05,.45,"#a9d7dd",8,.045);obstacles.push([-62.4,-55.6,43.6,50.4]);
for(let x of [-65,-53])for(let z of [43,51]){obstacles.push([x-1.1,x+1.1,z-.4,z+.4]);m.box(x,.08,z,2.2,.18,.8,"#65766d");m.box(x,.58,z,2.2,.15,.8,"#ab835b");m.box(x,.85,z-.3,2.2,.35,.14,"#b18a61");for(let q of [-.83,.83])m.box(x+q,.18,z,.13,.42,.62,"#4c5758")}
for(let i=0;i<22;i++){let xx=-72+(i%11)*2.6,zz=i<11?34:60;m.cylinder(xx,.10,zz,.32,.12,"#587d55",6,.22);m.cylinder(xx,.22,zz,.11,.20,i%3?"#daa567":"#cb797d",6,.05)}
// Motorsport plaza: wide asphalt, colored curbs, track obstacles supplied by physics.
m.plane(59,.065,86,28,28,"#626b73");m.plane(59,.067,86,20,19,"#778180");
for(let x=-13;x<=13;x+=1.3)for(let z of [-13,13])m.plane(59+x,.085,86+z,1.3,.45,Math.round(x/1.3)%2?"#ebdfcb":"#c9776b");
for(let z=-12;z<=12;z+=1.3)for(let x of [-13,13])m.plane(59+x,.085,86+z,.45,1.3,Math.round(z/1.3)%2?"#ebdfcb":"#c9776b");
for(let i=0;i<8;i++)m.plane(52+i*2,.082,75,1.4,.18,"#e8e6d6");
// Lights, crosswalks and decorative utility boxes on extended road corridors.
for(let x of [-40,40,-78,78])for(let z of [-63,-30,10,43,82,110]){let side=x>0?1:-1,xx=x+side*5.85;obstacles.push([xx-.18,xx+.18,z-.18,z+.18]);m.cylinder(xx,.06,z,.14,4.2,"#536368",8,.09);m.box(xx-side*.45,4.12,z,1.05,.11,.16,"#65747a");m.box(xx-side*.93,4.02,z,.45,.17,.38,"#e0dbab")}
for(let z of [-40,68,104])for(let x of [-40,0,40])for(let j=-3;j<=3;j++)for(let side of [-1,1])m.plane(x+j*.96,.075,z+side*3.7,.55,1.25,"#d9ded1");
// Distinct corners with traffic lights, painted curb islands and street lamps.
for(let z of [0,28,68])for(let x of [0,40,-40]){
 for(let side of [-1,1]){let xx=x+side*5.55,zz=z+side*5.35;obstacles.push([xx-.17,xx+.17,zz-.17,zz+.17]);
  m.cylinder(xx,.06,zz,.13,3.18,"#52676b",8,.08);m.box(xx,2.75,zz,.34,.61,.28,"#2c3e47");
  for(let j=0;j<3;j++)m.box(xx,2.83+j*.16,zz-side*.159,.19,.105,.06,["#86c77e","#c5a35c","#a85e55"][j]);
 }
}
// Grassy outer rim and mountain silhouettes allow a distant skyline with no abrupt void.
for(let i=0;i<30;i++){let z=-80+i*7,xx=i%2?94:-94;tree(xx,z,.9+(i%3)*.3)}
for(let i=0;i<21;i++){let xx=-108+i*10.8,zz=119+(i%3)*8,h=3+(i%5)*2.1;m.box(xx,0,zz,8+((i*3)%5),h,9,"#819c98");m.box(xx,h,zz,8.2,.18,9.2,"#859e9d")}
return {mesh:m,buildings,obstacles,roads,bounds,zone:(x,z)=>x<-40?(z>=29&&z<68?"PARQUE LOS PINOS":"BARRIO OESTE"):x>40?(z>=68?"PISTA MOTOR":z>=0?"DISTRITO CENTRAL":"ZONA LOGÍSTICA"):z>67?"BARRIO NORTE":z<-40?"BARRIO SUR":"LOS PINOS"}
}
function person(m,x,z,yaw,t,walk,vest="#d8b34f",skin="#d4a787",phase=0){
 const cs=Math.cos(yaw),sn=Math.sin(yaw),p=walk?Math.sin(t*10+phase):0,stride=walk?.27:0,bob=walk?Math.abs(Math.sin(t*10+phase))*.045:Math.sin(t*2+phase)*.012;
 const tech=vest==="#d8b34f",shirt=tech?"#365a66":vest,boots="#28343e",trousers=tech?"#37505e":"#48565f";
 function P(a,b,c){return[x+a*cs+c*sn,b+bob,z-a*sn+c*cs]}
 function q(px,py,pz,w,h,d,c){let [xx,yy,zz]=P(px,py,pz);m.box(xx,yy,zz,w,h,d,c,yaw)}
 function tapered(px,py,pz,rings,c){let [xx,yy,zz]=P(px,py,pz);m.loft(xx,yy,zz,rings,c,yaw)}
 m.disc(x+.10,.057,z+.10,.53,.34,"#607363",yaw,12);
 for(let sign of [-1,1]){
  let qv=p*sign,knee= P(sign*.15,.40,.17*qv),hip=P(sign*.15,.83,0),ankle=P(sign*.15,.15,stride*qv-.035),foot=Math.max(0,qv)*.085;
  ankle[1]+=foot; m.limb(hip,knee,.24,.23,trousers);m.limb(knee,ankle,.20,.19,trousers);q(sign*.15,.045+foot,stride*qv+.05,.25,.15,.37,boots);q(sign*.15,.04+foot,stride*qv+.05,.25,.043,.39,"#9ca6a6");
  let shoulder=P(sign*.36,1.29,0),elbow=P(sign*.43,1.02,-qv*.19),hand=P(sign*.42,.79,-qv*.27+.055);
  m.limb(shoulder,elbow,.19,.22,shirt);m.limb(elbow,hand,.15,.16,skin);q(sign*.42,.75,-qv*.27+.04,.17,.13,.17,skin);
 }
 tapered(0,.79,0,[[0,.49,.29],[.20,.57,.36],[.52,.66,.34],[.58,.46,.30]],shirt);
 q(0,.79,0,.51,.07,.33,"#253d47");
 if(tech){q(-.225,.91,.182,.13,.39,.04,"#e6bd52");q(.225,.91,.182,.13,.39,.04,"#e6bd52");q(0,.97,-.18,.54,.26,.035,"#e6bd52");q(0,1.04,.20,.54,.055,.025,"#e8efcf");q(0,1.14,-.225,.37,.32,.13,"#324b60");q(0,1.19,-.30,.26,.065,.025,"#d4e9c4")}
 q(0,1.37,0,.20,.10,.20,skin);
 tapered(0,1.44,0,[[0,.34,.32],[.08,.42,.39],[.34,.43,.39],[.39,.35,.32]],skin);
 for(let side of [-1,1])q(side*.226,1.53,0,.06,.13,.11,skin);
 q(-.106,1.62,.197,.075,.075,.025,"#f4e9d0");q(.106,1.62,.197,.075,.075,.025,"#f4e9d0");
 q(-.105,1.63,.218,.035,.047,.018,"#263e4c");q(.105,1.63,.218,.035,.047,.018,"#263e4c");q(0,1.50,.201,.085,.025,.023,"#946959");
 let hair=tech?"#e8bd53":vest==="#b57481"?"#824b3a":"#4b4345";
 tapered(0,1.76,-.02,[[0,.47,.44],[.10,.46,.43],[.16,.34,.32]],hair);if(tech){q(0,1.77,.09,.50,.055,.52,"#e9c868");q(0,1.83,0,.075,.035,.40,"#f7d784")}else q(0,1.50,-.19,.39,.26,.06,hair);
}
function car(m,x,z,yaw,col="#e1e5cc",van=true,profile="",spin=0,steer=0){
 const cs=Math.cos(yaw),sn=Math.sin(yaw);function P(a,b,c){return[x+a*cs+c*sn,b,z-a*sn+c*cs]}
 function q(px,py,pz,w,h,d,c){const [xx,yy,zz]=P(px,py,pz);m.box(xx,yy,zz,w,h,d,c,yaw)}
 function loft(px,py,pz,rings,c){const [xx,yy,zz]=P(px,py,pz);m.loft(xx,yy,zz,rings,c,yaw)}
 // First a 2-triangle shadow: the physics layer deliberately leaves it on the ground.
 m.quad(P(-1.18,.057,-2.27),P(1.18,.057,-2.27),P(1.18,.057,2.27),P(-1.18,.057,2.27),rgb("#3c4c51"));
 let sport=profile==="sport"||profile==="drift",dark="#324956",glass="#688a9a",metal="#b8c5c7",top=van?2.0:sport?1.20:1.40;
 q(0,.31,0,1.75,.30,4.08,"#303b40");
 loft(0,.48,0,[[0,1.83,4.06],[.18,2.07,4.33],[.52,2.02,4.19],[.65,1.90,3.96]],col);
 if(van){
  loft(0,1.03,-.80,[[0,1.90,2.58],[.75,1.91,2.58],[.91,1.76,2.49]],col);
  loft(0,1.04,1.00,[[0,1.9,1.7],[.58,1.77,1.43],[.68,1.73,1.34]],dark);
  q(0,1.71,1.02,1.76,.105,1.45,col);q(0,1.21,-2.10,1.55,.51,.035,glass);
  for(let side of [-1,1]){q(side*.944,1.25,.95,.053,.43,1.08,glass);q(side*.971,1.13,-.6,.035,.11,1.30,"#50a591");q(side*.97,1.42,-.37,.06,.08,.22,metal)}
  q(0,2.04,-.9,1.36,.10,1.98,"#536c75");for(let side of [-1,1])q(side*.45,2.15,-.94,.12,.14,1.96,"#c6b18b");
 }else{
  let roof=top-.93;
  loft(0,.95,-.24,[[0,1.75,2.77],[roof,1.42,1.62,-.16],[roof+.10,1.38,1.48,-.16]],dark);
  // Glass strips follow the sloping windshield and rear window.
  m.quad(P(-.85,.985,1.12),P(.85,.985,1.12),P(.67,top+.015,.36),P(-.67,top+.015,.36),rgb(glass,1.04));
  m.quad(P(.82,.98,-1.59),P(-.82,.98,-1.59),P(-.67,top+.01,-1.16),P(.67,top+.01,-1.16),rgb(glass,.81));
  for(let side of [-1,1]){m.quad(P(side*.861,1.01,-1.40),P(side*.859,1.01,.99),P(side*.70,top+.01,.31),P(side*.70,top+.01,-1.13),rgb(glass,side===1?.79:.97));q(side*.88,1.02,-.23,.07,.27,.095,dark);q(side*.98,.85,-.18,.055,.06,.28,metal)}
  q(0,top+.06,-.40,1.39,.095,1.46,col);
  if(profile==="sport"){q(0,1.04,-1.88,1.82,.10,.36,"#303e48");q(-.58,.91,-1.9,.12,.19,.12,dark);q(.58,.91,-1.9,.12,.19,.12,dark)}
 }
 q(0,.65,2.13,1.78,.24,.12,dark);q(0,.80,2.19,1.2,.105,.055,"#a7b6b7");
 q(0,.51,-2.16,1.85,.18,.13,dark);q(0,.78,-2.12,.44,.15,.045,"#e2e4d6");
 for(let side of [-1,1]){
 q(side*.67,.90,2.12,.48,.19,.095,"#e8e7c5");q(side*.67,.84,-2.13,.46,.17,.09,"#ca5954");
 q(side*1.04,1.05,.70,.28,.13,.22,col);
 for(let zz of [-1.39,1.39]){
  let center=P(side*1.005,.44,zz),radius=.43,ww=.30,turn=zz>0?steer*.23:0,ca=Math.cos(yaw+turn),sa=Math.sin(yaw+turn);
  function wheelPoint(a,b,rad){return[center[0]+ca*a+sa*Math.sin(b)*rad,center[1]+Math.cos(b)*rad,center[2]-sa*a+ca*Math.sin(b)*rad]}
  let n=12;for(let i=0;i<n;i++){let a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
   m.quad(wheelPoint(-ww/2,a,radius),wheelPoint(ww/2,a,radius),wheelPoint(ww/2,b,radius),wheelPoint(-ww/2,b,radius),rgb("#252e34",.72+.22*Math.cos(a)));
   let edge=side*(ww/2+.003),hub=[center[0]+ca*edge,center[1],center[2]-sa*edge];
   m.tri(hub,wheelPoint(edge,a,radius),wheelPoint(edge,b,radius),rgb("#354149"));
   m.tri(hub,wheelPoint(edge+side*.012,a,.25),wheelPoint(edge+side*.012,b,.25),rgb("#aebcc2",.85+.16*Math.cos(a+spin)));
  }
  for(let i=0;i<5;i++){let a=spin+i*2*Math.PI/5,edge=side*(ww/2+.022);m.tri(wheelPoint(edge,a,.06),wheelPoint(edge,a-.13,.22),wheelPoint(edge,a+.13,.22),rgb("#455762"))}
 }
 }
}
window.NW={Mesh,init,map,person,car,clamp,chunkMesh};
})();
