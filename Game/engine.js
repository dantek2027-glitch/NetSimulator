(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rgb(hex,k=1){let n=parseInt(hex.replace("#",""),16);return [((n>>16)&255)/255*k,((n>>8)&255)/255*k,(n&255)/255*k]}
class Mesh{
constructor(){this.v=[]}
tri(a,b,c,col){for(let p of [a,b,c])this.v.push(...p,...col)}
quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
box(x,y,z,w,h,d,col,yaw=0){let a=w/2,b=d/2,cs=Math.cos(yaw),sn=Math.sin(yaw);let p=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b],[-a,h,-b],[a,h,-b],[a,h,b],[-a,h,b]].map(v=>[x+v[0]*cs+v[2]*sn,y+v[1],z-v[0]*sn+v[2]*cs]);for(let f of [[0,1,5,4,.88],[1,2,6,5,.74],[2,3,7,6,.95],[3,0,4,7,.82],[4,5,6,7,1.06],[3,2,1,0,.70]])this.quad(p[f[0]],p[f[1]],p[f[2]],p[f[3]],rgb(col,f[4]));}
line(x1,y,z1,x2,z2,w,col){let dx=x2-x1,dz=z2-z1;this.box((x1+x2)/2,y,(z1+z2)/2,w,w,Math.max(w,Math.hypot(dx,dz)),col,Math.atan2(dx,dz))}
plane(x,y,z,w,d,col){this.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],rgb(col))}
roof(x,y,z,w,d,col){let l=x-w*.56,r=x+w*.56,f=z-d*.55,b=z+d*.55;let a=[l,y,f],q=[r,y,f],e=[r,y,b],d0=[l,y,b],m=[x,y+1.9,f],n=[x,y+1.9,b];this.quad(a,d0,n,m,rgb(col,1));this.quad(q,e,n,m,rgb(col,.76));this.tri(a,q,m,rgb(col,.86));this.tri(d0,e,n,rgb(col,.94));}
}
function init(canvas){
const gl=canvas.getContext("webgl",{antialias:false,alpha:false,powerPreference:"high-performance"});if(!gl)return initSoftware(canvas);
const vs=`attribute vec3 aPos,aColor;uniform vec3 uEye,uRight,uUp,uForward,uLight;uniform float uAspect;varying vec3 vColor;varying float vDepth;void main(){vec3 d=aPos-uEye;float z=dot(d,uForward);gl_Position=vec4(dot(d,uRight)*1.55/uAspect,dot(d,uUp)*1.55,z*1.00267-.40053,z);vColor=aColor*uLight;vDepth=z;}`;
const fs=`precision mediump float;varying vec3 vColor;varying float vDepth;uniform vec3 uFog;void main(){float fog=clamp((vDepth-32.)/75.,0.,1.);vec3 c=mix(vColor,uFog,fog);float dith=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)*.012;gl_FragColor=vec4(floor(clamp(c+dith,0.,1.)*42.)/42.,1.);}`;
function shader(type,src){let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const loc={};["uEye","uRight","uUp","uForward","uLight","uFog","uAspect"].forEach(n=>loc[n]=gl.getUniformLocation(prog,n));
const ap=gl.getAttribLocation(prog,"aPos"),ac=gl.getAttribLocation(prog,"aColor"),stat=gl.createBuffer(),dyn=gl.createBuffer();let count=0,camera=null;
function upload(mesh){let a=new Float32Array(mesh.v);gl.bindBuffer(gl.ARRAY_BUFFER,stat);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);count=a.length}
function draw(buf,len){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(ac);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(ac,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,len/6)}
function render(mesh,cam,light,sky,quality){let scale=quality==="retro"?.68:1.1;let w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}camera={...cam,aspect:w/h};gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(let [key,val]of [["uEye",cam.eye],["uRight",cam.right],["uUp",cam.up],["uForward",cam.forward],["uLight",light],["uFog",sky]])gl.uniform3fv(loc[key],val);gl.uniform1f(loc.uAspect,w/h);draw(stat,count);let a=new Float32Array(mesh.v);gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);draw(dyn,a.length)}
function project(x,y,z){if(!camera)return null;let d=[x-camera.eye[0],y-camera.eye[1],z-camera.eye[2]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),dep=dot(d,camera.forward);return {x:dot(d,camera.right)*1.55/camera.aspect/Math.max(.1,dep),y:dot(d,camera.up)*1.55/Math.max(.1,dep),dep}}
return {upload,render,project}
}
function initSoftware(canvas){
 const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("Motor gráfico no disponible");
 let staticMesh=[],camera=null;
 function upload(mesh){staticMesh=mesh.v.slice()}
 function project(x,y,z){if(!camera)return null;let d=[x-camera.eye[0],y-camera.eye[1],z-camera.eye[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],dep=dot(d,camera.forward);return{x:dot(d,camera.right)*1.55/camera.aspect/Math.max(.1,dep),y:dot(d,camera.up)*1.55/Math.max(.1,dep),dep}}
 function render(mesh,cam,light,sky,quality){
  let scale=quality==="retro"?.53:.8,w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  camera={...cam,aspect:w/h};let color=sky.map(v=>Math.round(v*255));ctx.fillStyle="rgb("+color.join(",")+")";ctx.fillRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
  const far=[],ground=[],near=.22,ex=cam.eye[0],ey=cam.eye[1],ez=cam.eye[2],r=cam.right,u=cam.up,f=cam.forward,k=h*.775;
  function calc(arr,i){let x=arr[i]-ex,y=arr[i+1]-ey,z=arr[i+2]-ez;return [r[0]*x+r[1]*y+r[2]*z,u[0]*x+u[1]*y+u[2]*z,f[0]*x+f[1]*y+f[2]*z]}
  function inspect(arr){for(let i=0;i<arr.length;i+=18){
   let v0=calc(arr,i),v1=calc(arr,i+6),v2=calc(arr,i+12);
   if(v0[2]<near&&v1[2]<near&&v2[2]<near)continue;
   if(Math.min(v0[2],v1[2],v2[2])>100)continue;
   let pts=[v0,v1,v2];if(pts.some(v=>v[2]<near)){let clipped=[];for(let j=0;j<pts.length;j++){let a=pts[j],b=pts[(j+1)%pts.length],ain=a[2]>=near,bin=b[2]>=near;if(ain)clipped.push(a);if(ain!==bin){let q=(near-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,near])}}pts=clipped;if(pts.length<3)continue}
   let poly=[],minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9,dep=0;
   for(let v of pts){let X=w/2+v[0]*k/v[2],Y=h/2-v[1]*k/v[2];poly.push(X,Y);minX=Math.min(minX,X);maxX=Math.max(maxX,X);minY=Math.min(minY,Y);maxY=Math.max(maxY,Y);dep+=v[2]}
   if(maxX<0||minX>w||maxY<0||minY>h||maxX-minX<.20||maxY-minY<.20)continue;
   dep/=pts.length;let fog=clamp((dep-32)/75,0,1),col=[0,1,2].map(j=>Math.round(clamp(arr[i+3+j]*light[j]*(1-fog)+sky[j]*fog,0,1)*255)),flat=Math.max(arr[i+1],arr[i+7],arr[i+13])<.185;
   let item={poly,depth:dep,color:"rgb("+col.join(",")+")",y:Math.max(arr[i+1],arr[i+7],arr[i+13])};(flat?ground:far).push(item)
  }}
  inspect(staticMesh);inspect(mesh.v);ground.sort((a,b)=>a.y-b.y||b.depth-a.depth);far.sort((a,b)=>b.depth-a.depth);
  function draw(list){for(let item of list){let p=item.poly;ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();ctx.fillStyle=item.color;ctx.fill();ctx.strokeStyle=item.color;ctx.lineWidth=.35;ctx.stroke()}}
  draw(ground);draw(far)
 }
 return {upload,render,project};
}
function map(){
const m=new Mesh(),obstacles=[],buildings=[];
function building(x,z,w,d,h,col,r,side=1,flat=false){
m.plane(x+.4,.045,z+.4,w+1.1,d+.9,"#6c895e");m.box(x,.05,z,w,h,d,col);
if(flat){m.box(x,h+.04,z,w+.45,.25,d+.45,r);for(let i=0;i<3;i++){m.box(x-w*.26+i*w*.26,h+.3,z,.95,.55,1.1,"#71898b");m.box(x-w*.26+i*w*.26,h+.85,z,.8,.045,.9,"#9cb0a4")}}
else m.roof(x,h+.08,z,w,d,r);
let f=x-side*(w/2+.03);m.box(f,.05,z,.12,2.05,1.38,"#6b5446");m.box(f-side*.08,.92,z+.40,.06,.10,.11,"#e4cd87");
for(let j of [-d*.33,d*.29]){m.box(f,1.48,z+j,.14,1.37,1.50,"#e1d8b5");m.box(f-side*.09,1.61,z+j,.12,1.10,1.23,"#669aab");m.box(f-side*.16,1.61,z+j,.06,1.10,.10,"#d3dfd3");m.box(f-side*.16,2.1,z+j,.06,.08,1.23,"#d3dfd3");}
for(let j of [-w*.24,w*.24]){m.box(x+j,1.52,z-d/2-.05,1.25,1.16,.12,"#b8c8b4");m.box(x+j,1.65,z-d/2-.12,1.0,.92,.07,"#608ca0")}
m.box(x-side*(w/2+1.35),.06,z,2.6,.06,1.7,"#c8c4a5");m.box(x-side*(w/2+.55),.14,z,1.1,.13,1.9,"#abac96");
for(let i=0;i<4;i++)m.box(f-side*.04,.35+i*.3,z+d*.43,.07,.14,.35,"#a98c72");
buildings.push({x,z,w,d});obstacles.push([x-w/2-.15,x+w/2+.15,z-d/2-.15,z+d/2+.15])
}
function tree(x,z,k=1){obstacles.push([x-.30*k,x+.30*k,z-.30*k,z+.30*k]);m.plane(x+.3,.052,z+.2,2.2*k,1.8*k,"#74945c");m.box(x,0,z,.34*k,2.2*k,.34*k,"#765d42");m.box(x,1.5*k,z,2.1*k,1.3*k,2.0*k,"#527d51");m.box(x+.3,2.15*k,z-.18,1.67*k,1.1*k,1.75*k,"#80a05c");m.box(x-.44*k,1.85*k,z+.42*k,1.24*k,1.06*k,1.36*k,"#6b9757")}
function pole(x,z){obstacles.push([x-.19,x+.19,z-.19,z+.19]);m.plane(x,.06,z,.55,.55,"#8e9075");m.box(x,.04,z,.26,5.1,.26,"#776958");m.box(x,4.84,z,1.32,.17,.22,"#585e5a");m.box(x-.46,5.01,z,.13,.20,.13,"#bcd3be");m.box(x+.46,5.01,z,.13,.20,.13,"#bcd3be");m.box(x+.14,2.6,z,.22,.55,.4,"#626f68")}
m.box(0,-.31,10,100,.31,120,"#91ad74");
for(let i=0;i<120;i++){let x=Math.sin(i*85.771)*43,z=(i*12.917)%95-37;if(Math.abs(x)>8&&Math.abs(z)>3&&Math.abs(z-28)>3)m.plane(x,.012,z,.8+(i%3)*1.3,.8+(i%4)*.8,["#86a66d","#9ab77c","#93af73"][i%3])}
m.box(0,.014,8,9,.035,101,"#596470");for(let z of [0,28])m.box(0,.035,z,75,.035,7.8,"#596470");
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
return {mesh:m,buildings,obstacles}
}
function person(m,x,z,yaw,t,walk,vest="#d8b34f",skin="#d4a787"){
const cs=Math.cos(yaw),sn=Math.sin(yaw),step=walk?Math.sin(t*12)*.19:0,bob=walk?Math.abs(step)*.16:0;
function q(px,py,pz,w,h,d,c){m.box(x+px*cs+pz*sn,py+bob,z-px*sn+pz*cs,w,h,d,c,yaw)}
m.plane(x+.14,.06,z+.12,.83,.68,"#657d63");q(-.14,.04,step,.23,.65,.28,"#304957");q(.14,.04,-step,.23,.65,.28,"#304957");q(-.14,.01,step+.09,.26,.14,.39,"#24353d");q(.14,.01,-step+.09,.26,.14,.39,"#24353d");q(0,.66,0,.64,.65,.36,vest);q(-.4,.70,-step,.17,.5,.21,skin);q(.4,.7,step,.17,.5,.21,skin);q(0,1.31,0,.42,.4,.39,skin);q(0,1.62,0,.48,.14,.46,vest==="#d8b34f"?"#f0cf64":"#555361");q(-.11,1.48,.201,.07,.07,.025,"#32404d");q(.11,1.48,.201,.07,.07,.025,"#32404d");
if(vest==="#d8b34f"){q(0,.79,-.02,.66,.08,.39,"#f0efa9");q(0,.82,-.26,.44,.42,.21,"#34515c")}
}
function car(m,x,z,yaw,col="#e1e5cc",van=true){
const cs=Math.cos(yaw),sn=Math.sin(yaw);function q(px,py,pz,w,h,d,c){m.box(x+px*cs+pz*sn,py,z-px*sn+pz*cs,w,h,d,c,yaw)}
m.plane(x,.056,z,2.4,4.6,"#46565b");q(0,.4,0,2,van?1.6:1.0,4.3,col);q(0,1.3,1.15,1.92,van?.75:.62,1.45,col);
q(0,1.55,1.88,1.71,.48,.055,"#759ca7");q(.99,1.51,1.16,.055,.44,1.04,"#759ca7");q(-.99,1.51,1.16,.055,.44,1.04,"#759ca7");
q(0,.81,2.19,1.84,.34,.13,"#53625f");q(-.64,.90,2.27,.38,.22,.08,"#e9dfaa");q(.64,.90,2.27,.38,.22,.08,"#e9dfaa");q(-.68,.75,-2.16,.32,.3,.08,"#d16e61");q(.68,.75,-2.16,.32,.3,.08,"#d16e61");
for(let xx of [-1,1])for(let zz of [-1.36,1.36]){q(xx,.12,zz,.39,.69,.78,"#28353f");q(xx*1.21,.30,zz,.055,.32,.35,"#929da1")}
if(van){q(0,2.05,-1.13,1.25,.15,1.65,"#738a80");q(0,2.2,-1.0,.87,.14,1.40,"#d1b37a");q(.995,1.16,-.46,.035,.16,1.3,"#4d9d7c");q(-.995,1.16,-.46,.035,.16,1.3,"#4d9d7c")}
}
window.NW={Mesh,init,map,person,car,clamp};
})();
