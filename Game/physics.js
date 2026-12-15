/* NETWORLD - lightweight, deterministic arcade rigid body simulation. */
(()=>{
"use strict";
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const hypot=Math.hypot;
function body(id,name,x,z,yaw,color,kind="car",ai=0){return {id,name,x,z,yaw,color,kind,ai,homeX:x,homeZ:z,homeYaw:yaw,homeAI:ai,vx:0,vz:0,y:0,vy:0,damage:0,spin:0,pitch:0,roll:0,r:kind==="van"?1.30:1.18,rampCooldown:0,top:kind==="van"?12.5:15.5,power:kind==="van"?12:13.3,grip:7.5}}
function create(van,obstacles,notify=()=>{},bounds={minX:-90,maxX:90,minZ:-76,maxZ:116}){
  const fleet=[
    body("van","Camioneta",van.x,van.z,van.yaw,"#e0e4c9","van"),
    body("red","Deportivo rojo",3.1,-14.1,0,"#c76f64"),
    body("blue","Sedán azul",-3.15,11.2,Math.PI,"#79aab7"),
    body("yellow","Compacto amarillo",3.35,20.5,0,"#d5b76c"),
    body("green","Auto verde",-3.1,39,Math.PI,"#72a68a"),
    body("traffic1","Sedán de ciudad",2.15,-24,0,"#bca66e","car",1),
    body("traffic2","Auto de ciudad",-2.10,49,Math.PI,"#96a4bc","car",-1),
    body("traffic3","Sedán ejecutivo",42.1,-61,0,"#9ab4bc","car",1),
    body("traffic4","Compacto",37.9,104,Math.PI,"#cb9a70","car",-1),
    body("traffic5","Auto familiar",-37.9,-19,0,"#adc2a4","car",1),
    body("traffic6","Sedán",-42.1,85,Math.PI,"#986f83","car",-1),
    body("park-blue","Coupé costero",58,74,0,"#5d9ab4","car"),
    body("park-gray","Sedán grafito",-45,49,Math.PI,"#81878e","car"),
    body("park-white","Camioneta de carga",44.6,-22,0,"#d9d9ce","van")

  ];
  for(let v of fleet)if(v.ai)v.laneX=v.x;
  fleet[0].damage=cap(Number(van.damage)||0,0,100);
  const props=[],particles=[],pedestrians=[],ramps=[{x:2.3,z:27.5,yaw:0},{x:-2.4,z:-1.8,yaw:Math.PI},{x:54,z:86,yaw:0},{x:64,z:86,yaw:Math.PI},{x:42,z:68,yaw:0}];
  function prop(type,x,z,yaw=0){props.push({type,x,z,yaw,homeX:x,homeZ:z,r:type==="bench"?.8:type==="pole"?.32:type==="cone"?.27:.48,mass:type==="bench"?1.5:type==="pole"?2.3:.65,vx:0,vz:0,y:0,vy:0,spin:0,tilt:0,hit:false})}
  // Objects line the curb; several are also grouped in a stunt area.
  for(const side of [-1,1])for(const z of [-21,-10,8,16,22,36,47]){prop((Math.abs(z)%3===1)?"cone":"bin",side*4.65,z);if(z===8||z===22||z===36)prop("bench",side*6.9,z+1.8,side>0?Math.PI/2:-Math.PI/2);}
  for(let i=0;i<5;i++){prop("cone",9+i*.7,27.3);prop("crate",-9-i*.6,-.9)}
  for(const side of [-1,1])for(const z of [-6,16,35])prop("sign",side*5.8,z+.8);
  for(let i=0;i<4;i++)prop("crate",10.3+i*.6,-2.8);
  for(let side of [-1,1])for(let z of [-56,-36,10,42,80,108]){prop("cone",side*43.9,z);prop("bin",side*44.65,z+1.6)}
  for(let i=0;i<8;i++){prop("cone",48+i*3.0,96.5);if(i<5)prop("crate",49+i*3.8,90.5)}
  // Moving sidewalk NPCs are simulated bodies, not merely drawn scenery.
  const streets=[0,40,-40,78,-78],shirts=["#916d8f","#708ba0","#b17d72","#77966d","#b1915e"];
  for(let i=0;i<30;i++){
   let street=streets[i%5],side=i%2?1:-1,homeX=street+side*5.35,homeZ=bounds.minZ+5+(i*23)%(bounds.maxZ-bounds.minZ-10);
   pedestrians.push({id:"ped-"+i,x:homeX,z:homeZ,homeX,homeZ,yaw:0,phase:i*1.3,shirt:shirts[i%shirts.length],direction:i%3===0?-1:1,walking:true,y:0,vx:0,vz:0,vy:0,spin:0,tilt:0,down:0,r:.28});
  }
  // Some pedestrians deliberately use zebra crossings; they can recover after slapstick impacts.
  for(let i=0;i<6;i++){let road=streets[i%5],z=[0,28,68][i%3]+3.7,x=road-4.4;
    pedestrians.push({id:"cross-"+i,x,z,homeX:x,homeZ:z,cross:true,center:road,yaw:Math.PI/2,phase:i,shirt:shirts[(i+2)%5],direction:1,walking:true,y:0,vx:0,vz:0,vy:0,spin:0,tilt:0,down:0,r:.28});
  }
  function inBox(x,z,cx,cz,yaw,w,d,pad){
    let dx=x-cx,dz=z-cz,C=Math.cos(yaw),S=Math.sin(yaw),xx=dx*C-dz*S,zz=dx*S+dz*C;
    return Math.abs(xx)<w/2+pad&&Math.abs(zz)<d/2+pad
  }
  function carSize(c){return c.profile==="city"?[1.88,3.55]:c.profile==="sport"?[2.20,4.75]:c.profile==="drift"?[2.1,4.4]:[2.12,4.4]}
  function playerBlocked(x,z,pad=.28,ignore=null,extra=[]){
   if(x<bounds.minX+pad||x>bounds.maxX-pad||z<bounds.minZ+pad||z>bounds.maxZ-pad)return true;
   if(obstacles.some(b=>x>b[0]-pad&&x<b[1]+pad&&z>b[2]-pad&&z<b[3]+pad))return true;
   for(let c of fleet){if(c!==ignore&&c.y<1.65&&inBox(x,z,c.x,c.z,c.yaw,...carSize(c),pad))return true}
   for(let p of props){if(p.y>.9)continue;let dims=p.type==="bench"?[1.66,.70]:p.type==="cone"?[.64,.64]:p.type==="sign"?[.65,.42]:[.78,.78];if(inBox(x,z,p.x,p.z,p.yaw,...dims,pad))return true}
   for(let r of ramps)if(inBox(x,z,r.x,r.z,r.yaw,2,2.7,pad))return true;
   for(let p of pedestrians){if(p.y<1.1&&hypot(x-p.x,z-p.z)<pad+p.r)return true}
   for(let p of extra){if(hypot(x-p[0],z-p[1])<pad+(p[2]||.3))return true}
   return false
  }
  function movePlayer(x,z,dx,dz,extra=[]){
   let steps=Math.max(1,Math.ceil(hypot(dx,dz)/.14));for(let i=0;i<steps;i++){let X=x+dx/steps,Z=z+dz/steps;if(!playerBlocked(X,z,.26,null,extra))x=X;if(!playerBlocked(x,Z,.26,null,extra))z=Z}return{x,z}
  }
  function hitPedestrian(c,p,driver){
   if(c.y>.8||p.down>0||p.y>.35)return;
   const speed=hypot(c.vx,c.vz);if(speed<2.4||!inBox(p.x,p.z,c.x,c.z,c.yaw,...carSize(c),.21))return;
   const dx=p.x-c.x,dz=p.z-c.z,C=Math.cos(c.yaw),S=Math.sin(c.yaw);
   let sign=(dx*C-dz*S)>=0?1:-1,sideX=C*sign,sideZ=-S*sign;
   p.x+=sideX*.65;p.z+=sideZ*.65;p.vx=c.vx*.72+sideX*3.4;p.vz=c.vz*.72+sideZ*3.4;p.vy=cap(3.6+speed*.32,4.5,9);p.y=.12;p.spin=(sign*4.5);p.tilt=.22;p.down=4.2;p.walking=false;
   c.vx*=.94;c.vz*=.94;if(c===driver)impact(c,p.x,p.z,speed,"pedestrian",0)
  }
  function movePedestrians(dt){
   for(let p of pedestrians){
    if(p.down>0){p.down=Math.max(0,p.down-dt);p.x=cap(p.x+p.vx*dt,bounds.minX+.4,bounds.maxX-.4);p.z=cap(p.z+p.vz*dt,bounds.minZ+.4,bounds.maxZ-.4);p.y+=p.vy*dt;p.vy-=12*dt;p.yaw+=p.spin*dt;p.tilt=Math.min(1.65,p.tilt+dt*4.1);
     if(p.y<0){p.y=0;p.vy=p.vy<-2?-p.vy*.22:0;p.vx*=Math.exp(-dt*3.4);p.vz*=Math.exp(-dt*3.4);p.spin*=Math.exp(-dt*5)}
     if(p.down<=0){p.x=p.homeX;p.z=p.homeZ;p.y=p.vx=p.vz=p.vy=p.spin=p.tilt=0;p.walking=true}
     continue;
    }
    let nx=p.x+(p.cross?p.direction*dt*1.25:0),nz=p.z+(p.cross?0:p.direction*dt*.95);
    if(p.cross&&(Math.abs(nx-p.center)>5.4)){p.direction*=-1;nx=p.x}
    if(!p.cross&&(nz>bounds.maxZ-5||nz<bounds.minZ+5)){p.direction*=-1;nz=p.z}
    if(obstacles.some(b=>nx>b[0]-.22&&nx<b[1]+.22&&nz>b[2]-.22&&nz<b[3]+.22)||fleet.some(c=>hypot(c.vx,c.vz)<2&&c.y<.65&&inBox(nx,nz,c.x,c.z,c.yaw,...carSize(c),.27))){p.direction*=-1;nx=p.x;nz=p.z}
    p.walking=nx!==p.x||nz!==p.z;p.x=nx;p.z=nz;p.yaw=p.cross?p.direction*Math.PI/2:p.direction>0?0:Math.PI;p.phase+=dt*.72;
   }
  }
  let chaos=0,shake=0,eventCooldown=0,smokeTime=0,combo=0,comboTime=0;
  function emit(x,y,z,color,n=8,speed=5){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=Math.random()*speed;particles.push({x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:1+Math.random()*3,life:.35+Math.random()*.75,age:0,color,size:.05+Math.random()*.16})}while(particles.length>90)particles.shift()}
  function impact(car,x,z,amount,kind,points=0){
    if(amount<1.4)return;
    if(points){chaos+=points;combo++;comboTime=2.6;}
    shake=Math.max(shake, Math.min(.5,amount*.027));
    emit(x,.35,z,"#f4cb75",Math.min(14,Math.round(amount)),Math.min(8,amount*.5));
    emit(x,.2,z,"#b2b4ab",Math.min(6,Math.round(amount*.4)),2.5);
    if(eventCooldown<=0){notify({kind,points,amount,chaos,combo});eventCooldown=.22}
  }
  function nearest(x,z,range=4.1){let v=null,d=range;for(let c of fleet){if(c.police)continue;let dd=hypot(c.x-x,c.z-z);if(dd<d){d=dd;v=c}}return v}
  function car(id){return fleet.find(v=>v.id===id)||null}
  function addOwned(model,index){
    let id="owned-"+model.id,existing=car(id);if(existing)return existing;
    const v=body(id,model.name,10+index*4.7,-5.6,0,model.color,model.kind||"car");
    v.top=model.top;v.power=model.power;v.grip=model.grip;v.profile=model.id;v.owned=true;fleet.push(v);return v;
  }
  function spawnPolice(x,z){
    let p=car("patrol");if(p)return p;
    let zz=cap(z+(z>22?-20:22),bounds.minZ+4,bounds.maxZ-4),lane=Math.round(x/40)*40,xx=cap(lane+(x>=lane?2.1:-2.1),bounds.minX+3,bounds.maxX-3);
    p=body("patrol","Patrulla",xx,zz,z<zz?Math.PI:0,"#6389b4","car",0);
    p.police=true;p.top=13;p.power=14;p.grip=9;fleet.push(p);return p;
  }
  function clearPolice(){let i=fleet.findIndex(v=>v.police);if(i>=0)fleet.splice(i,1)}
  function restoreVehicle(c){if(!c)return;c.x=c.homeX;c.z=c.homeZ;c.yaw=c.homeYaw;c.ai=c.homeAI;c.vx=c.vz=c.vy=c.y=c.spin=c.roll=c.pitch=0;c.damage=0}

  function resolveWorld(c,dt,driver){
    if(c.y>.5)return;
    // Sphere vs axis-aligned building footprint, with separation and inelastic rebound.
    for(let b of obstacles){let nx=cap(c.x,b[0],b[1]),nz=cap(c.z,b[2],b[3]),dx=c.x-nx,dz=c.z-nz,d=hypot(dx,dz);
      if(d>=c.r)continue;
      if(d<1e-5){let ds=[c.x-b[0],b[1]-c.x,c.z-b[2],b[3]-c.z],k=ds.indexOf(Math.min(...ds));dx=k===0?-1:k===1?1:0;dz=k===2?-1:k===3?1:0;d=-Math.min(...ds);}
      else{dx/=d;dz/=d}
      c.x+=dx*(c.r-d+.026);c.z+=dz*(c.r-d+.026);let along=c.vx*dx+c.vz*dz;
      if(along<0){c.vx-=1.45*along*dx;c.vz-=1.45*along*dz;c.vx*=.72;c.vz*=.72;c.spin+=cap(along*.13,-2.2,2.2);c.damage=cap(c.damage+Math.abs(along)*1.7,0,100);if(c===driver&&Math.abs(along)>2)impact(c,c.x-dx*c.r,c.z-dz*c.r,-along,"wall",Math.ceil(-along*1.8));else if(c.ai&&Math.abs(along)>3)c.ai=0}
    }
    for(let [coord,vkey,min,max] of [["x","vx",bounds.minX,bounds.maxX],["z","vz",bounds.minZ,bounds.maxZ]]){if(c[coord]<min||c[coord]>max){let speed=Math.abs(c[vkey]);c[coord]=cap(c[coord],min,max);c[vkey]*=-.4;if(c===driver&&speed>2)impact(c,c.x,c.z,speed,"wall",0)}}
  }
  function hitProp(c,p,driver){
    if(c.y>.5)return;
    let dx=p.x-c.x,dz=p.z-c.z,d=hypot(dx,dz),radius=c.r+p.r;if(d>=radius)return;
    if(d<.001){dx=Math.sin(c.yaw);dz=Math.cos(c.yaw);d=.001}else{dx/=d;dz/=d}
    let rel=(c.vx-p.vx)*dx+(c.vz-p.vz)*dz;
    p.x+=dx*(radius-d+.06);p.z+=dz*(radius-d+.06);
    if(rel<.55)return;
    let impulse=rel*(p.mass>1?1.1:1.55);
    p.vx+=dx*impulse;p.vz+=dz*impulse;p.vy=Math.max(p.vy,Math.min(6.5,rel*.33));p.spin+=rel*.8*(dx>.0?1:-1);p.tilt=Math.max(p.tilt,.18);p.hit=true;
    c.vx*=p.mass>1?.87:.94;c.vz*=p.mass>1?.87:.94;
    if(c===driver)impact(c,p.x,p.z,rel,"prop",p.type==="bench"?35:p.type==="sign"?30:15)
  }
  function pair(a,b,driver){
    if(a.y>.55||b.y>.55)return;
    let dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz),R=a.r+b.r;if(d>=R)return;
    if(d<.001){dx=1;dz=0;d=.001}else{dx/=d;dz/=d}
    let dep=(R-d+.03)/2;a.x-=dx*dep;a.z-=dz*dep;b.x+=dx*dep;b.z+=dz*dep;
    let closing=(a.vx-b.vx)*dx+(a.vz-b.vz)*dz;if(closing<=0)return;
    let impulse=closing*.78;a.vx-=dx*impulse;a.vz-=dz*impulse;b.vx+=dx*impulse;b.vz+=dz*impulse;
    a.spin-=cap(closing*.19,-3,3);b.spin+=cap(closing*.22,-3,3);
    a.damage=cap(a.damage+closing*1.2,0,100);b.damage=cap(b.damage+closing*1.2,0,100);
    if(closing>3){a.ai=0;b.ai=0}
    if(a===driver||b===driver)impact(driver,(a.x+b.x)/2,(a.z+b.z)/2,closing,"car",Math.ceil(closing*4))
  }
  function substep(dt,driver,input,boost,brake,motor,player){
    for(let c of fleet){
      c.rampCooldown=Math.max(0,c.rampCooldown-dt);
      let speed=hypot(c.vx,c.vz),throttle=0,steering=0,top=0;
      if(c===driver){throttle=cap(input.y,-1,1);steering=cap(input.x,-1,1);top=c.top*(boost?1.34:1)*(motor&&c.kind==="van"?1.18:1);
        let signed=c.vx*Math.sin(c.yaw)+c.vz*Math.cos(c.yaw);
        // Steering works at low speeds too, but reverse steering follows the wheels.
        c.yaw+=steering*(.45+Math.min(speed/8,1)*1.6)*dt*(signed<-.8?-1:1);
        if(c.y<=.08){let thrust=throttle*(throttle<0?6:c.power)*(boost?1.4:1);c.vx+=Math.sin(c.yaw)*thrust*dt;c.vz+=Math.cos(c.yaw)*thrust*dt}
        const sx=Math.cos(c.yaw),sz=-Math.sin(c.yaw),slip=c.vx*sx+c.vz*sz;
        let traction=brake?2:c.grip;c.vx-=slip*sx*Math.min(1,dt*traction);c.vz-=slip*sz*Math.min(1,dt*traction);
        let drag=brake?6:Math.abs(throttle)>.05?.63:1.9;c.vx*=Math.exp(-dt*drag);c.vz*=Math.exp(-dt*drag);
        let sp=hypot(c.vx,c.vz);if(sp>top){c.vx*=top/sp;c.vz*=top/sp}
        c.roll+=(steering*cap(speed*.013,0,.16)-c.roll)*Math.min(1,dt*8);
        if(brake&&speed>4&&Math.random()<dt*13)emit(c.x,.04,c.z,"#919b91",1,1.8);
      }else if(c.police){
        if(player){
          let tx=player.x,tz=player.z,dist=hypot(tx-c.x,tz-c.z),desired=Math.atan2(tx-c.x,tz-c.z);
          // Turn toward the nearest clear heading if a building blocks the short forward path.
          function clear(a){let x=c.x+Math.sin(a)*3.3,z=c.z+Math.cos(a)*3.3;return !obstacles.some(o=>x>o[0]-1.3&&x<o[1]+1.3&&z>o[2]-1.3&&z<o[3]+1.3)}
          if(!clear(desired)){let plus=desired+1.1,minus=desired-1.1;desired=clear(plus)?plus:clear(minus)?minus:desired+Math.PI*.82}
          let delta=angle(c.yaw,desired);c.yaw+=cap(delta,-dt*3.8,dt*3.8);let speedTarget=dist<2.4?1.2:Math.min(12,4+dist*.5);
          c.vx+=(Math.sin(c.yaw)*speedTarget-c.vx)*Math.min(1,dt*3);c.vz+=(Math.cos(c.yaw)*speedTarget-c.vz)*Math.min(1,dt*3);
        }
      }else if(c.ai!==0){
        let targetX=c.laneX??(c.ai>0?2.15:-2.10),desired=c.ai>0?0:Math.PI;
        let blocked=fleet.some(o=>o!==c&&Math.abs(o.x-c.x)<2.3&&(o.z-c.z)*c.ai>0&&Math.abs(o.z-c.z)<7);
        if(player&&!driver&&Math.abs(player.x-c.x)<1.9&&(player.z-c.z)*c.ai>0&&Math.abs(player.z-c.z)<6)blocked=true;
        let vel=blocked?0:5.2;c.vz+=(vel*c.ai-c.vz)*Math.min(1,dt*2);c.vx+=((targetX-c.x)*1.4-c.vx)*Math.min(1,dt*2);c.yaw+=angle(c.yaw,desired)*Math.min(1,dt*4)
      }else{
        c.vx*=Math.exp(-dt*1.45);c.vz*=Math.exp(-dt*1.45);c.roll*=Math.exp(-dt*4);
      }
      c.wheelSpin=(c.wheelSpin||0)+speed*dt/.43;c.steering=(c.steering||0)+(steering-(c.steering||0))*Math.min(1,dt*12);c.yaw+=c.spin*dt;c.spin*=Math.exp(-dt*3.7);
      c.x+=c.vx*dt;c.z+=c.vz*dt;
      if(c.ai&&c.z>bounds.maxZ-.5){c.z=bounds.minZ+1;c.x=c.laneX??2.15}if(c.ai&&c.z<bounds.minZ+.5){c.z=bounds.maxZ-1;c.x=c.laneX??-2.1}
      if(c===driver&&c.rampCooldown<=0&&c.y<.08&&speed>6){
        for(const r of ramps)if(hypot(c.x-r.x,c.z-r.z)<1.25&&Math.cos(c.yaw-r.yaw)>.45){c.vy=5.5+speed*.14;c.y=.07;c.rampCooldown=1.7;impact(c,c.x,c.z,speed*.5,"jump",50);break}
      }
      if(c.y>0||c.vy>0){c.y+=c.vy*dt;c.vy-=13*dt;c.pitch=cap(c.vy*.04,-.25,.22);if(c.y<0){let f=-c.vy;c.y=0;c.vy=0;c.pitch=0;if(c===driver)impact(c,c.x,c.z,f*.43,"land",10)}}else c.pitch*=Math.exp(-dt*7);
      resolveWorld(c,dt,driver);
      for(const p of props)if(Math.abs(p.x-c.x)<3&&Math.abs(p.z-c.z)<3)hitProp(c,p,driver);
      if(c===driver)for(const p of pedestrians)if(Math.abs(p.x-c.x)<3.5&&Math.abs(p.z-c.z)<3.5)hitPedestrian(c,p,driver);
    }
    for(let i=0;i<fleet.length;i++)for(let j=i+1;j<fleet.length;j++)pair(fleet[i],fleet[j],driver);
    for(const p of props){p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=11*dt;p.yaw+=p.spin*dt;
      if(p.y<=0){p.y=0;p.vy=p.vy< -1.5?-p.vy*.20:0;p.vx*=Math.exp(-dt*2.6);p.vz*=Math.exp(-dt*2.6);p.spin*=Math.exp(-dt*3.0);if(p.hit)p.tilt=Math.min(1.40,p.tilt+dt*2.3)}
      else p.tilt=Math.min(1.50,p.tilt+dt*1.3);
      if(Math.abs(p.vx)+Math.abs(p.vz)>.05)for(const b of obstacles)if(p.x>b[0]&&p.x<b[1]&&p.z>b[2]&&p.z<b[3]){p.x-=p.vx*dt*1.6;p.z-=p.vz*dt*1.6;p.vx*=-.33;p.vz*=-.33}
      p.x=cap(p.x,bounds.minX,bounds.maxX);p.z=cap(p.z,bounds.minZ,bounds.maxZ);
    }
    movePedestrians(dt);
    for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.age+=dt;if(p.age>=p.life){particles.splice(i,1);continue}p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=8*dt;if(p.y<0){p.y=0;p.vy*=-.22;p.vx*=.65;p.vz*=.65}}
  }
  function update(dt,driver,input={x:0,y:0},boost=false,brake=false,motor=false,player=null){
     eventCooldown=Math.max(0,eventCooldown-dt);shake*=Math.exp(-dt*7);comboTime-=dt;if(comboTime<0)combo=0;
     let steps=Math.max(1,Math.ceil(dt/.025));for(let i=0;i<steps;i++)substep(dt/steps,driver,input,boost,brake,motor,player);
     smokeTime+=dt;if(driver&&driver.damage>55&&smokeTime>.22){smokeTime=0;emit(driver.x,1.4,driver.z,"#9ca8a4",2,.95)}
  }
  function resetProps(){for(const p of props){p.x=p.homeX;p.z=p.homeZ;p.y=0;p.vx=p.vz=p.vy=p.spin=p.tilt=0;p.hit=false}particles.length=0;shake=0;combo=0}
  function repair(){for(let v of fleet){v.damage=0;v.vx=v.vz=v.vy=v.spin=v.roll=v.pitch=0;v.y=0}resetProps()}
  return {fleet,props,particles,ramps,pedestrians,playerBlocked,movePlayer,nearest,car,addOwned,spawnPolice,clearPolice,restoreVehicle,update,repair,resetProps,get chaos(){return chaos},get shake(){return shake},get combo(){return combo}}
}
window.NWPhysics={create};
})();
