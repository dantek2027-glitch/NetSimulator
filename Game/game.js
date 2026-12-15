(()=>{
"use strict";
const $=id=>document.getElementById(id),{Mesh,init,map,person,car,clamp}=window.NW,canvas=$("world");
const atlas=window.NWRegions;
let renderer,world;
try{renderer=init(canvas);world=atlas.buildRegion("pinos");renderer.upload(world.mesh)}catch(e){$("fallback").hidden=false;console.error(e);return}
let bounds=world.bounds||{minX:-90,maxX:90,minZ:-76,maxZ:116};
const contracts=[
 {name:"300 ms de sufrimiento",npc:"Nico",role:"CRYSTAL PVP",client:[9.1,11],pole:[6,5],terminal:[8.4,11],before:300,after:18,reward:180,skin:"#687eb4",open:"BROOO, voy a 300 ms en Minecraft. No puedo poner ni un crystal. ¿Me arreglas el Internet?",done:"¡18 MS! Ahora sí puedo hacer CPvP. Eres el GOAT, bro. ¡Gracias!",desc:"Internet para un gamer del barrio."},
 {name:"Café sin conexión",npc:"Mila",role:"CAFÉ LOS PINOS",client:[-8.6,20],pole:[-6,16],terminal:[-8.4,20],before:184,after:22,reward:340,skin:"#b57481",open:"El Wi-Fi no da para las videollamadas. Mis clientes se quejan todo el día. ¡Necesito una buena conexión!",done:"¡Las llamadas ya no se cortan! Mi cafetería vuelve a funcionar. Te recomendaré con todos.",desc:"Fibra para un negocio local."},
 {name:"El torneo imposible",npc:"Leo",role:"GAMING LOUNGE",client:[9.6,39],pole:[6,35],terminal:[9.3,39],before:420,after:14,reward:480,skin:"#556e9a",open:"Tenemos un torneo esta noche y todos juegan a más de 400 ms. ¡Conecta el local antes de que empiece!",done:"¡El torneo está salvado! La red va volando. Ahora sí tenemos un proveedor de verdad.",desc:"Conecta el centro gamer."},
 {name:"La torre sin señal",npc:"Sofía",role:"DISTRITO CENTRAL",client:[44.6,46.5],pole:[45.85,43],terminal:[44.3,46.5],before:260,after:12,reward:680,skin:"#a16c8e",open:"La oficina entera perdió conexión. Tenemos reuniones con todo el mundo. ¿Puedes tender fibra hasta aquí?",done:"¡12 MS! Ahora toda la oficina tiene Internet estable.",desc:"Conexión empresarial en el distrito central."},
 {name:"El barrio olvidado",npc:"Tomás",role:"BARRIO OESTE",client:[-44.6,86],pole:[-45.85,82],terminal:[-44.4,86],before:510,after:16,reward:890,skin:"#508d82",open:"En este barrio la conexión siempre falla. Llevamos meses esperando fibra.",done:"¡16 MS! Por fin tenemos servicio en todo el barrio. ¡Gracias!",desc:"Expande la red al oeste de la ciudad."},
 {region:"brisa",name:"Puerto desconectado",npc:"Martín",role:"PUERTO BRISA",client:[44.5,46.5],pole:[45.85,35],terminal:[44.1,46.5],before:380,after:24,reward:720,skin:"#8a9e65",open:"Los pedidos del puerto se quedan congelados. Necesitamos fibra para trabajar.",done:"¡24 MS! Los contenedores ya se coordinan sin retrasos.",desc:"Conecta los muelles."},
 {region:"brisa",name:"Hotel frente al mar",npc:"Luna",role:"HOTEL BRISA",client:[-44.6,86],pole:[-45.85,82],terminal:[-44.2,86],before:190,after:19,reward:950,skin:"#bb869b",open:"Los huéspedes no pueden usar Internet. ¿Nos ayudas a mejorar toda la red?",done:"¡19 MS! El hotel tiene conexión estable.",desc:"Fibra para el hotel."},
 {region:"aurora",name:"Centro de datos",npc:"Kai",role:"AURORA TECH",client:[44.5,46.5],pole:[45.85,35],terminal:[44.1,46.5],before:290,after:11,reward:1350,skin:"#648ba0",open:"Bienvenido a Aurora. Hay una oficina que requiere una conexión de baja latencia.",done:"¡11 MS! Hemos mejorado la red del centro de datos.",desc:"Conexión internacional."},
 {region:"aurora",name:"La isla en línea",npc:"Ada",role:"AURORA · RESIDENCIAL",client:[-44.6,86],pole:[-45.85,82],terminal:[-44.2,86],before:420,after:15,reward:1800,skin:"#a87e67",open:"Nos gustaría conectar a todo el vecindario. ¿Puedes completar la instalación?",done:"¡15 MS! Toda la zona está conectada.",desc:"Completa la expansión internacional."}
];
const jobRegion=j=>j.region||"pinos";
const depot={x:-7.0,z:-15.1};
const dealerSpot={x:7.8,z:-5.6,name:"Automotora",action:"AUTOS",icon:"$"};
const catalog=[
 {id:"city",name:"City 90",sub:"Compacto · económico",price:280,color:"#e0b16f",kind:"car",top:14.0,power:13.0,grip:9.5},
 {id:"drift",name:"Drift S",sub:"Coupé · derrapes",price:560,color:"#88b8c7",kind:"car",top:18.5,power:17.2,grip:4.5},
 {id:"utility",name:"Ridge 4×4",sub:"Todoterreno · estable",price:720,color:"#769c7d",kind:"van",top:15.5,power:16.5,grip:10.5},
 {id:"sport",name:"Veloce GT",sub:"Deportivo · máxima velocidad",price:950,color:"#d96f69",kind:"car",top:23.0,power:21.0,grip:7.6}
];
const fresh=()=>({version:3,x:-2.3,z:-17.5,facing:0,yaw:0,van:{x:-2.9,z:-12.7,yaw:0},driving:false,cash:250,rep:10,job:0,stage:0,done:[],router:false,motor:false,minutes:480,day:1,region:"pinos",regionStates:{},vehicleRegion:{},routePlan:null,shiftDone:false,todayJobs:0,todayPay:0,todayTravel:0,maintenanceDone:0,lastDay:null,sound:true,quality:"clear",visualRevision:7,chaos:0,carPositions:null,owned:[],stolen:[],pursuits:true,fines:0});
const saveKey="networld-pixel-v3";
function load(){try{let raw=window.__NETWORLD_NATIVE_SAVE__||null;try{if(!raw)raw=localStorage.getItem(saveKey)}catch(_){}let d=JSON.parse(raw||"null");if(d?.version===3&&Number.isFinite(d.x)&&Number.isFinite(d.z)&&Array.isArray(d.done))return {...fresh(),...d,quality:d.visualRevision>=6?d.quality:"clear",visualRevision:7,driving:false}}catch(e){}return null}
let stored=load(),s=fresh(),paused=true,started=false,cal=false,hits=0,failures=0,needle=0,joy={x:0,y:0},keys={},sprint=false,walking=false,last=0,clockTimer=0,toastTimer=0,frame=0,radiotimer=0,moveTime=0,saved=0,camYaw=0,camDist=8.4,calT=0,braking=false,manualCam=0,crashTimer=0,driver=null,dealerWaypoint=false,wantedTime=0,wantedLevel=0,policeContact=0,lastStolen=null;
$("continue").hidden=!stored;
const fmt=n=>"$"+Math.floor(n).toLocaleString("en-US");
let physics,walkPhase=0,previousZone="",journey=null,worldRegion="pinos";
const regionInfo=id=>atlas.regions.find(r=>r.id===id)||atlas.regions[0];
function setupPhysics(){
 if(!atlas.regions.some(r=>r.id===s.region))s.region="pinos";
 if(worldRegion!==s.region){world=atlas.buildRegion(s.region);bounds=world.bounds||bounds;worldRegion=s.region;renderer.upload(world.mesh);previousZone=""}
 s.regionStates=s.regionStates&&typeof s.regionStates==="object"?s.regionStates:{};
 s.vehicleRegion=s.vehicleRegion&&typeof s.vehicleRegion==="object"?s.vehicleRegion:{};
 physics=window.NWPhysics.create(s.van,world.obstacles,onCrash,bounds);driver=null;s.driving=false;
 s.owned=Array.isArray(s.owned)?s.owned:[];s.stolen=Array.isArray(s.stolen)?s.stolen:[];wantedTime=0;wantedLevel=0;policeContact=0;lastStolen=null;
 catalog.forEach((m,i)=>{if(s.owned.includes(m.id)){if(!s.vehicleRegion[m.id])s.vehicleRegion[m.id]="pinos";if(s.vehicleRegion[m.id]===s.region)physics.addOwned(m,i)}});
 $("wanted").hidden=true;
 if(s.carPositions){for(let c of physics.fleet){let p=s.carPositions[c.id];if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&!c.ai){Object.assign(c,{x:p.x,z:p.z,yaw:p.yaw,damage:p.damage||0})}}}
}
function captureRegion(){if(physics){let van=physics.car("van");s.van={x:van.x,z:van.z,yaw:van.yaw,damage:van.damage};s.carPositions=Object.fromEntries(physics.fleet.filter(c=>!c.police).map(c=>[c.id,{x:c.x,z:c.z,yaw:c.yaw,damage:c.damage}]));s.regionStates[s.region]={van:{...s.van},carPositions:{...s.carPositions}}}}
function save(){try{captureRegion();const data=JSON.stringify(s);if(window.__NETWORLD_NATIVE__){window.__NETWORLD_NATIVE_SAVE__=data;try{window.webkit?.messageHandlers?.networldSave?.postMessage(data)}catch(_){}}try{localStorage.setItem(saveKey,data)}catch(_){}stored={...s}}catch(e){}}
function onCrash(ev){
 s.chaos=(s.chaos||0)+(ev.points||0);if(ev.kind==="jump")beep(720,.18,.05);else if(ev.kind==="land")beep(120,.14,.07,"triangle");else beep(ev.kind==="prop"?170:95,.16,.06,"sawtooth");
 if(ev.kind==="pedestrian"){$("crashPoints").textContent="!";$("crashLabel").textContent="¡REBOTE DE DIBUJOS!";$("crashEvent").hidden=false;crashTimer=1.2;beep(310,.12,.04,"triangle");}
 if(ev.points){$("crashPoints").textContent="+"+ev.points;$("crashLabel").textContent=({prop:"¡OBJETO VOLANDO!",car:"¡CHOQUE!",wall:"IMPACTO",jump:"¡SALTO!",land:"ATERRIZAJE"})[ev.kind]+(ev.combo>1?" ×"+ev.combo:"");$("crashEvent").hidden=false;crashTimer=1.3;}
}
setupPhysics();
function ownsCar(c){return !!c&&(c.id==="van"||c.owned===true||s.owned.includes(c.id.replace(/^owned-/,"")))}
function dealerDistance(){return Math.hypot(s.x-dealerSpot.x,s.z-dealerSpot.z)}
function renderDealer(){
 $("dealerBalance").textContent=fmt(s.cash);
 $("carCatalog").innerHTML=catalog.map(m=>{let owned=s.owned.includes(m.id);return '<article class="car-card"><div class="car-art art-'+m.id+' " style="--paint:'+m.color+'"><div class="windows"></div><i class="wheel first"></i><i class="wheel last"></i></div><div class="car-details"><div class="car-title"><strong>'+m.name+'</strong><span class="car-price">'+fmt(m.price)+'</span></div><p>'+m.sub+'</p><div class="car-stats"><span>'+Math.round(m.top*5.2)+' km/h</span><span>·</span><span>Potencia '+Math.round(m.power/21*100)+'%</span></div><button data-model="'+m.id+'" '+(owned||s.cash<m.price?"disabled":"")+'>'+(owned?"EN PROPIEDAD":s.cash<m.price?"Faltan "+fmt(m.price-s.cash):"Comprar "+fmt(m.price))+'</button></div></article>'}).join("");
}
function openDealer(){
 if(!started||cal||journey||dealerDistance()>5.0)return;
 if(driver&&Math.hypot(driver.vx,driver.vz)>2.5){toast("Frena para visitar la automotora");return}
 paused=true;joy={x:0,y:0};$("stick").style.transform="";$("dealer").hidden=false;dealerWaypoint=false;renderDealer();update()
}
function closeDealer(){paused=false;$("dealer").hidden=true;update();save()}
function buyCar(id){
 const m=catalog.find(x=>x.id===id);if(!m||s.owned.includes(id)||s.cash<m.price)return false;
 const v=physics.addOwned(m,catalog.indexOf(m));s.cash-=m.price;s.owned.push(id);s.vehicleRegion[id]=s.region;update();renderDealer();save();chime();toast(m.name+" comprado. ¡Está en la automotora!");return true;
}
function startPursuit(c){
 if(!s.pursuits)return;
 lastStolen=c.id;wantedLevel=Math.min(3,wantedLevel+1);wantedTime=22+wantedLevel*5;policeContact=0;physics.spawnPolice(s.x,s.z);
 $("wanted").hidden=false;beep(260,.18,.05);setTimeout(()=>beep(385,.17,.035),120);toast("¡Auto robado! Patrulla en camino");
}
function clearPursuit(message){
 wantedTime=0;wantedLevel=0;policeContact=0;physics.clearPolice();$("wanted").hidden=true;if(message)toast(message)
}
function pursuitTick(dt){
 if(wantedTime<=0)return;
 const p=physics.car("patrol");if(!p){clearPursuit();return}
 wantedTime-=dt;let distance=Math.hypot(p.x-s.x,p.z-s.z),speed=driver?Math.hypot(driver.vx,driver.vz):0;
 if(distance<2.9&&speed<2.8)policeContact+=dt;else policeContact=Math.max(0,policeContact-dt*2);
 $("wantedStars").textContent="★".repeat(wantedLevel)+"☆".repeat(3-wantedLevel);
 $("wantedLabel").textContent=policeContact>.2?"¡TE ATRAPAN!":("PATRULLA · "+Math.max(0,Math.ceil(wantedTime))+"s");
 $("wantedBar").style.width=Math.max(0,wantedTime/(22+wantedLevel*5))*100+"%";
 if(policeContact>1.2){
   let fine=Math.min(s.cash,60*wantedLevel);s.cash-=fine;s.fines=(s.fines||0)+fine;
   let stolen=physics.car(lastStolen);if(stolen&&driver===stolen){let x=driver.x+Math.cos(driver.yaw)*2.1,z=driver.z-Math.sin(driver.yaw)*2.1;driver=null;s.driving=false;Object.assign(s,safeFoot(x,z));braking=false;sprint=false}
   if(stolen){physics.restoreVehicle(stolen);s.stolen=s.stolen.filter(id=>id!==stolen.id)}
   clearPursuit("Patrulla · multa ficticia de "+fmt(fine));update();save();
 }else if(wantedTime<=0){clearPursuit("Persecución terminada");save()}
}
$("dealerBtn").onclick=openDealer;$("closeDealer").onclick=closeDealer;
$("carCatalog").onclick=e=>{let b=e.target.closest("button[data-model]");if(b&&!b.disabled)buyCar(b.dataset.model)};
$("dealerRoute").onclick=()=>{dealerWaypoint=!dealerWaypoint;closePanel();$("mapPanel").hidden=!dealerWaypoint;update();toast(dealerWaypoint?"Automotora marcada en el mapa":"Volviendo a la misión")};
$("pursuitSetting").onclick=()=>{s.pursuits=!s.pursuits;if(!s.pursuits)clearPursuit();update();save()};

function toast(txt){$("toast").textContent=txt;$("toast").classList.add("visible");toastTimer=3.2}
const facePalette={".":"#91b0a1","H":"#434760","S":"#d7ac84","E":"#203946","M":"#987062","B":"#83a99e"};
function portrait(type){let pal={...facePalette};if(type==="CENTRAL"){pal.H="#c0ba68";pal.S="#d8b490"}if(type==="Mila")pal.H="#925a4c";if(type==="Leo")pal.H="#384955";let px=["........",".HHHHHH.","HHHHHHHH","HSSSSSSH","HSESESSH","HSSSSSSH",".SSMMSS.","..SSSS.."].join("");let el=$("portrait");el.replaceChildren();for(let ch of px){let n=document.createElement("i");n.style.background=pal[ch];el.append(n)}}
function radio(who,txt,type="CENTRAL"){portrait(type);$("speaker").textContent=who;$("message").textContent=txt;$("radio").hidden=false;radiotimer=8}
function beep(freq=580,len=.10,volume=.035,shape="triangle"){
 if(!s.sound)return;try{let A=window.AudioContext||window.webkitAudioContext;if(!A)return;let ctx=beep.ctx||(beep.ctx=new A());if(ctx.state==="suspended")ctx.resume().catch(()=>{});let o=ctx.createOscillator(),v=ctx.createGain();o.type=shape;o.frequency.value=freq;v.gain.setValueAtTime(volume,ctx.currentTime);v.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+len);o.connect(v);v.connect(ctx.destination);o.start();o.stop(ctx.currentTime+len)}catch(e){}
}
function chime(){beep(520,.14,.045);setTimeout(()=>beep(780,.19,.035),90)}
function activeJob(){
 if(s.job<contracts.length)return contracts[s.job];
 const template=contracts[s.day%contracts.length];
 return {...template,name:"Mantenimiento · "+template.npc,reward:Math.max(180,Math.round(template.reward*.45)),before:180+((s.day*41)%240),open:"Hay que revisar esta instalación. ¿Puedes dejar la conexión estable?",done:"¡Red estable otra vez! Gracias por el mantenimiento.",maintenance:true}
}
function workingHours(){return !s.shiftDone&&s.minutes<1080}
function advanceTime(minutes){s.minutes=Math.min(1439,Math.max(480,s.minutes+minutes));}
function nextDay(){
 if(!s.shiftDone&&s.minutes<1080){toast("Termina el contrato o espera hasta las 18:00");return false}
 const recurring=s.done.length*40;s.lastDay={day:s.day,jobs:s.todayJobs,earned:s.todayPay,travel:s.todayTravel,recurring,net:s.todayPay-s.todayTravel+recurring};
 s.cash+=recurring;s.day++;s.minutes=480;s.shiftDone=false;s.todayJobs=0;s.todayPay=0;s.todayTravel=0;s.routePlan=null;
 update();save();radio("CENTRAL","Día "+s.day+". Ingresos de tus clientes: "+fmt(recurring)+". Nueva jornada disponible.");return true
}
function plannedRoute(){
 let p=s.routePlan;
 if(p){let r=atlas.route(s.region,p.to,p.mode);if(r)return r;s.routePlan=null}
 const j=activeJob();if(!workingHours()||!j||jobRegion(j)===s.region)return null;
 const dest=jobRegion(j);return atlas.route(s.region,dest,"road")||atlas.route(s.region,dest,"sea")
}
function target(){
 const trip=plannedRoute();if(trip)return {...trip.terminal,travel:true,route:trip};
 if(!workingHours())return null;
 let j=activeJob();if(!j||jobRegion(j)!==s.region)return null;
 switch(s.stage){case 0:return{x:j.client[0],z:j.client[1],name:j.npc,action:"HABLAR",icon:"•••"};
 case 1:return{x:depot.x,z:depot.z,name:"Depósito",action:"RECOGER KIT",icon:"▣"};
 case 2:return{x:j.pole[0],z:j.pole[1],name:"Poste",action:"CONECTAR",icon:"⌁"};
 case 3:return{x:j.terminal[0],z:j.terminal[1],name:"Caja de fibra",action:"EMPALMAR",icon:"≈"};
 default:return{x:j.client[0],z:j.client[1],name:j.npc,action:"COBRAR",icon:"$"};}
}
function objective(){
 let trip=plannedRoute();if(trip)return "Viaja a "+regionInfo(trip.to).name+" por "+trip.terminal.label.toLowerCase()+".";
 if(!workingHours())return "Jornada finalizada. Descansa desde el menú para iniciar el siguiente día.";
 let j=activeJob();if(!j)return"Explora la ciudad.";
 return ["Habla con "+j.npc+" y conoce el problema.","Recoge un carrete de fibra en tu depósito.","Activa el poste de distribución.","Instala la fibra y calibra la señal.","Vuelve con "+j.npc+" para cobrar el trabajo."][s.stage]
}
function ping(){let j=activeJob();if(!j)return 14;return s.stage<4?j.before:Math.max(5,j.after-(s.router?6:0))}
function update(){
 const j=activeJob();$("money").textContent=fmt(s.cash);$("clients").textContent=s.done.length+" / "+contracts.length;$("number").textContent=String(Math.min(s.job+1,contracts.length)).padStart(2,"0");$("missionTitle").textContent=workingHours()?j.name:"Jornada finalizada";$("objectiveText").textContent=dealerWaypoint?"Visita la automotora.":objective();$("progress").textContent=j?s.stage+" / 5":contracts.length+" / "+contracts.length;$("progressBar").style.width=(j?s.stage*20:100)+"%";
 $("inventory").textContent=s.driving?"▰ CAMIONETA "+(s.motor?"TURBO":""):(s.stage>=2&&s.stage<=3?"▣ CARRETE DE FIBRA":s.stage===4?"✓ MEDIDOR DE RED":"▣ KIT DE TÉCNICO");
 $("signal").innerHTML='PING <b style="color:'+((j&&s.stage<4)?"#f7b491":"#a7edb7")+'">'+ping()+" ms</b>";
 $("panelMoney").textContent=fmt(s.cash);$("panelClients").textContent=s.done.length;$("panelRep").textContent=s.rep;$("panelIncome").textContent=fmt(s.done.length*40);$("buyRouter").textContent=s.router?"INSTALADO":"$260";$("buyRouter").disabled=s.router||s.cash<260;$("buyMotor").textContent=s.motor?"INSTALADO":"$220";$("buyMotor").disabled=s.motor||s.cash<220;$("sound").textContent="Sonido: "+(s.sound?"sí":"no");$("quality").textContent="Píxeles: "+(s.quality==="retro"?"retro":"nítido");
 $("dayLabel").textContent="DÍA "+s.day;$("clock").textContent=String(Math.floor(s.minutes/60)).padStart(2,"0")+":"+String(Math.floor(s.minutes%60)).padStart(2,"0");$("dayInfo").textContent="Día "+s.day+" · "+(workingHours()?"En servicio":"Fuera de servicio");$("shiftEarnings").textContent=fmt(s.todayPay);$("travelExpenses").textContent=fmt(s.todayTravel);$("restDay").disabled=workingHours();$("lastLedger").textContent=s.lastDay?"Día "+s.lastDay.day+": "+fmt(s.lastDay.net)+" netos · "+s.lastDay.jobs+" trabajo(s)":"Completa un contrato o trabaja hasta las 18:00 para cerrar el día.";$("mapCity").textContent=regionInfo(s.region).name.toUpperCase();
 $("garageSummary").textContent=1+s.owned.length+" "+(s.owned.length?"vehículos":"vehículo")+" en propiedad"+(s.owned.length?" · "+catalog.filter(m=>s.owned.includes(m.id)).map(m=>m.name).join(", "):"");$("dealerRoute").textContent=dealerWaypoint?"Volver a misión":"Ver automotora";$("pursuitSetting").textContent="Patrullas: "+(s.pursuits?"sí":"no");$("chaosTotal").textContent=s.chaos||0;$("panelVehicle").textContent=driver?driver.name:"A pie";$("moveLabel").textContent=s.driving?"CONDUCIR":"MOVER";$("run").classList.toggle("active",sprint);$("vehicle").classList.toggle("active",s.driving);$("run").querySelector("small").textContent="TURBO";$("run").hidden=!s.driving;$("brake").hidden=!s.driving;$("speedometer").hidden=!s.driving;$("vehicle").querySelector("small").textContent=s.driving?"BAJAR":"SUBIR";
}
function changeStage(){update();save();chime()}
function perform(){
 if(paused||cal||journey)return;let j=activeJob(),t=target();if(!t||Math.hypot(t.x-s.x,t.z-s.z)>(t.travel?5:2.65))return;if(t.travel){openTravel();return}if(!workingHours()||!j||s.driving||jobRegion(j)!==s.region)return;
 switch(s.stage){
 case 0:radio(j.npc.toUpperCase()+" · "+j.role,j.open,j.npc);s.stage=1;changeStage();break;
 case 1:radio("CENTRAL","Carrete y fusionadora listos. Conecta el poste de distribución, después lleva la fibra hasta el cliente.");s.stage=2;changeStage();toast("Materiales recogidos");break;
 case 2:radio("CENTRAL","¡Poste conectado! Ahora busca la caja de fibra del edificio y calibra la señal.");s.stage=3;changeStage();toast("Distribución activa");break;
 case 3:openCal();break;
 case 4:
  let newPing=Math.max(5,j.after-(s.router?6:0));let end=j.done.replace(j.after+" MS",newPing+" MS");radio(j.npc.toUpperCase()+" · "+j.role,end,j.npc);
  s.cash+=j.reward;s.rep+=j.maintenance?4:15;if(j.maintenance)s.maintenanceDone++;else{s.done.push(s.job);s.job++}s.stage=0;s.shiftDone=true;s.todayJobs++;s.todayPay+=j.reward;advanceTime(35);changeStage();toast("Trabajo del día completado · +"+fmt(j.reward));
  break;
 }
}
function openCal(){cal=true;hits=0;failures=0;calT=0;needle=0;$("minigame").hidden=false;$("hits").textContent="0 / 2 aciertos";$("testPing").textContent=activeJob().before+" ms";$("calFeedback").textContent="Pulsa cuando el indicador esté en verde.";$("calibrate").textContent="Calibrar";$("calibrate").disabled=false;beep(420,.1)}
function tryCalibration(){
 if(!cal||hits>=2)return;let tolerance=10+Math.min(failures,4)*2;
 if(Math.abs(needle-50)<=tolerance){
  hits++;chime();$("hits").textContent=hits+" / 2 aciertos";$("testPing").textContent=(hits===1?Math.round(activeJob().before*.33):Math.max(5,activeJob().after-(s.router?6:0)))+" ms";$("calFeedback").textContent=hits===1?"¡Primer empalme correcto!":"Señal estable. Latencia reducida.";
  if(hits===2){$("calibrate").disabled=true;$("calibrate").textContent="Conexión establecida";setTimeout(()=>{if(cal&&hits===2){cal=false;$("minigame").hidden=true;s.stage=4;changeStage();radio("CENTRAL","¡Fibra activa! El cliente ya tiene "+ping()+" ms. Vuelve para comprobar y cobrar el servicio.");toast("Fibra en línea · "+ping()+" ms");}},550)}
 }else{failures++;beep(180,.17);$("calFeedback").textContent="Fuera de rango. Espera a la zona verde."}
}
$("calibrate").onclick=tryCalibration;
$("cancelCal").onclick=()=>{if(hits<2){cal=false;$("minigame").hidden=true}}
function collide(X,Z,pad=.28){return world.obstacles.some(o=>X>o[0]-pad&&X<o[1]+pad&&Z>o[2]-pad&&Z<o[3]+pad)}
function localSolidNPCs(){return contracts.filter(j=>jobRegion(j)===s.region).map(j=>[j.client[0],j.client[1],.28]).concat(contracts.filter(j=>jobRegion(j)===s.region).map(j=>[j.terminal[0],j.terminal[1],.30]),[[depot.x,depot.z,.50],[7.5,-7.5,.30],[7.5,-3.7,.48]])}
function safeFoot(x,z,ignore=null){let extras=localSolidNPCs();if(!physics.playerBlocked(x,z,.26,ignore,extras))return {x,z};
 for(let r=.6;r<6;r+=.6)for(let i=0;i<16;i++){let X=x+Math.cos(i*Math.PI/8)*r,Z=z+Math.sin(i*Math.PI/8)*r;if(!physics.playerBlocked(X,Z,.26,ignore,extras))return{x:X,z:Z}}return{x:clamp(x,bounds.minX+.3,bounds.maxX-.3),z:clamp(z,bounds.minZ+.3,bounds.maxZ-.3)}
}
function toggleVan(){
 if(paused||cal)return;
 if(driver){
   let speed=Math.hypot(driver.vx,driver.vz);if(speed>3.0||driver.y>.35){toast("Frena antes de bajar");return}
   let candidate=[driver.x+Math.cos(driver.yaw)*2.2,driver.z-Math.sin(driver.yaw)*2.2];
   if(physics.playerBlocked(...candidate,.28,driver,localSolidNPCs()))candidate=[driver.x-Math.cos(driver.yaw)*2.2,driver.z+Math.sin(driver.yaw)*2.2];
   if(physics.playerBlocked(...candidate,.28,driver,localSolidNPCs())){toast("No hay espacio para bajar");return}
   s.x=candidate[0];s.z=candidate[1];s.driving=false;driver=null;braking=false;sprint=false;toast("Bajaste del vehículo");
 }else{
   let candidate=physics.nearest(s.x,s.z,5.0);if(!candidate){toast("Acércate a un auto");return}
   if(Math.hypot(candidate.vx,candidate.vz)>3.4){toast("Espera a que el auto se detenga");return}
   let isTheft=!ownsCar(candidate)&&!s.stolen.includes(candidate.id);
   driver=candidate;driver.ai=0;s.driving=true;s.x=driver.x;s.z=driver.z;s.facing=driver.yaw;camYaw=driver.yaw;manualCam=0;sprint=false;
   if(isTheft){s.stolen.push(driver.id);startPursuit(driver);if(!s.pursuits)toast("Auto robado · modo libre")}else toast(driver.name+(ownsCar(driver)?" · tu vehículo":" · auto robado"));
 }
 beep(350,.16,.035);update();save()
}
function openPanel(){if(cal||!started||journey)return;paused=true;joy={x:0,y:0};$("stick").style.transform="";$("panel").hidden=false;update()}
function closePanel(){paused=false;$("panel").hidden=true;save();toast("Partida guardada")}
$("menuBtn").onclick=openPanel;$("closePanel").onclick=closePanel;$("saveBtn").onclick=closePanel;
$("buyRouter").onclick=()=>{if(!s.router&&s.cash>=260){s.cash-=260;s.router=true;update();save();chime();toast("Router mejorado")}};
$("buyMotor").onclick=()=>{if(!s.motor&&s.cash>=220){s.cash-=220;s.motor=true;update();save();chime();toast("Motor mejorado")}};
$("mapBtn").onclick=()=>{$("mapPanel").hidden=!$("mapPanel").hidden;$("mapBtn").classList.toggle("active",!$("mapPanel").hidden)};
$("repairAll").onclick=()=>{physics.repair();toast("Vehículos reparados y objetos restaurados");update();save()};
$("sound").onclick=()=>{s.sound=!s.sound;update();save();if(s.sound)beep()};
$("quality").onclick=()=>{s.quality=s.quality==="retro"?"clear":"retro";update();save()};
function startGame(useSaved){s=useSaved&&stored?{...stored,driving:false}:fresh();setupPhysics();Object.assign(s,safeFoot(s.x,s.z));journey=null;dealerWaypoint=false;camYaw=s.yaw||0;walkPhase=0;started=true;paused=false;cal=false;sprint=false;braking=false;manualCam=0;keys={};joy={x:0,y:0};$("start").hidden=true;$("panel").hidden=true;$("minigame").hidden=true;$("dealer").hidden=true;$("travelPanel").hidden=true;$("journeyPanel").hidden=true;update();save();radio("CENTRAL",useSaved?"Partida recuperada. Tu compañía sigue en marcha.":"Nico necesita ayuda. Puedes seguir los contratos o subir a cualquier auto y recorrer la ciudad.");beep(510,.15)}
$("play").onclick=()=>startGame(false);$("continue").onclick=()=>startGame(true);
$("newGame").onclick=()=>{if(confirm("¿Reiniciar la partida y perder el progreso actual?")){startGame(false);toast("Nueva partida")}};
$("dismissRadio").onclick=()=>{$("radio").hidden=true};$("action").onclick=perform;$("vehicle").onclick=toggleVan;
$("run").onclick=()=>{sprint=!sprint;update()};
$("brake").onpointerdown=e=>{braking=true;e.currentTarget.setPointerCapture(e.pointerId);$("brake").classList.add("active");e.preventDefault()};
$("brake").onpointerup=$("brake").onpointercancel=()=>{braking=false;$("brake").classList.remove("active")};
let joyId=null,camId=null,px=0;
function joyMove(e){let B=$("joystick").getBoundingClientRect(),a=(e.clientX-B.left-B.width/2)/(B.width*.35),b=(e.clientY-B.top-B.height/2)/(B.height*.35),L=Math.hypot(a,b);if(L>1){a/=L;b/=L}joy={x:a,y:b};$("stick").style.transform="translate("+a*B.width*.29+"px,"+b*B.height*.29+"px)"}
$("joystick").onpointerdown=e=>{if(paused||cal||joyId!==null)return;joyId=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);joyMove(e);e.preventDefault()};
$("joystick").onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};
function endJoy(e){if(e.pointerId===joyId){joyId=null;joy={x:0,y:0};$("stick").style.transform=""}}
$("joystick").onpointerup=$("joystick").onpointercancel=endJoy;
canvas.onpointerdown=e=>{if(paused||cal||camId!==null)return;e.preventDefault();camId=e.pointerId;px=e.clientX;canvas.setPointerCapture(e.pointerId);$("interactionHint").style.opacity="0"};
canvas.onpointermove=e=>{if(camId===e.pointerId){e.preventDefault();camYaw-=(e.clientX-px)*.009;manualCam=2.5;px=e.clientX}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===camId)camId=null};
$("joystick").onlostpointercapture=endJoy;
$("brake").onlostpointercapture=()=>{braking=false;$("brake").classList.remove("active")};
// Cancel the iOS callout/selection and gestures without disabling taps or scroll within menus.
for(const event of ["contextmenu","selectstart","dragstart","gesturestart","gesturechange","gestureend"])document.addEventListener(event,e=>e.preventDefault(),{passive:false});
document.addEventListener("touchstart",e=>{if(e.touches.length>1&&!e.target.closest(".modal"))e.preventDefault()},{passive:false});
document.addEventListener("touchmove",e=>{if(e.touches.length>1&&!e.target.closest(".modal"))e.preventDefault()},{passive:false});
window.addEventListener("keydown",e=>{keys[e.key]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();if(!e.repeat){if(e.key.toLowerCase()==="e")perform();if(e.key.toLowerCase()==="f")toggleVan();if(e.key==="Escape"){if(journey)return;if(!$("travelPanel").hidden)closeTravel();else if(!$("dealer").hidden)closeDealer();else if(!$("panel").hidden)closePanel();else openPanel()}}});
window.addEventListener("keyup",e=>keys[e.key]=false);
window.addEventListener("blur",()=>{keys={};braking=false;joy={x:0,y:0};$("stick").style.transform=""});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&started){save();keys={};joy={x:0,y:0};$("stick").style.transform=""}});
const mc=$("minimap"),mm=mc.getContext("2d"),mapScale=Math.min(164/(bounds.maxX-bounds.minX),164/(bounds.maxZ-bounds.minZ));
function mpos(x,z){return [90+(x-(bounds.maxX+bounds.minX)/2)*mapScale,90-(z-(bounds.maxZ+bounds.minZ)/2)*mapScale]}
function rectMap(x,z,w,d,color){let p=mpos(x-w/2,z+d/2);mm.fillStyle=color;mm.fillRect(p[0],p[1],w*mapScale,d*mapScale)}
function pointMap(x,z,color,radius=3){let p=mpos(x,z);mm.fillStyle=color;mm.beginPath();mm.arc(p[0],p[1],radius,0,Math.PI*2);mm.fill()}
function drawMap(t){
 mm.fillStyle="#324a44";mm.fillRect(0,0,180,180);for(let r of (world.roads||[]))rectMap(r.x,r.z,r.w,r.d,"#73828b");for(let b of world.buildings)rectMap(b.x,b.z,b.w,b.d,"#97aa91");for(let idx of s.done){let j=contracts[idx];if(j&&jobRegion(j)===s.region)pointMap(j.client[0],j.client[1],"#9adca2",4)}
 if(t){mm.strokeStyle="#a7edb7";mm.setLineDash([3,4]);mm.lineWidth=1.5;let P=mpos(s.x,s.z),T=mpos(t.x,t.z);mm.beginPath();mm.moveTo(...P);mm.lineTo(...T);mm.stroke();mm.setLineDash([]);pointMap(t.x,t.z,"#ddf8a1",4.5)}
 for(let term of Object.values(atlas.terminals))pointMap(term.x,term.z,"#80c9ed",3.4);
 for(let v of physics.fleet)pointMap(v.x,v.z,v.police?"#f2978c":ownsCar(v)?"#a7edb7":"#f4c981",v.police?3.5:2.6);pointMap(dealerSpot.x,dealerSpot.z,"#d3e6a4",4);for(let rr of physics.ramps)pointMap(rr.x,rr.z,"#edb677",2);let p=mpos(s.x,s.z),a=s.facing;mm.save();mm.translate(...p);mm.rotate(a);mm.beginPath();mm.moveTo(0,-7);mm.lineTo(-5,5);mm.lineTo(5,5);mm.closePath();mm.fillStyle="#f5ffe0";mm.fill();mm.strokeStyle="#17362b";mm.lineWidth=1.4;mm.stroke();mm.restore();
}
function tiltMesh(m,start,x,z,baseY,rx,rz){
 let a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(rz),d=Math.sin(rz);
 for(let i=start;i<m.v.length;i+=6){let X=m.v[i]-x,Y=m.v[i+1],Z=m.v[i+2]-z;let y=Y*a-Z*b,zz=Y*b+Z*a;let xx=X*c-y*d,yy=X*d+y*c;m.v[i]=x+xx;m.v[i+1]=baseY+yy;m.v[i+2]=z+zz}
}
function physicalCar(m,v){
 let start=m.v.length;car(m,v.x,v.z,v.yaw,v.color,v.kind==="van",v.profile||"",v.wheelSpin||0,v.steering||0);
 if(v.profile==="city"||v.profile==="sport"||v.profile==="drift"){
  let sx=v.profile==="city"?.92:v.profile==="sport"?1.08:1,sy=v.profile==="sport"?.74:v.profile==="drift"?.84:.95,sz=v.profile==="city"?.79:v.profile==="sport"?1.10:1.02,C=Math.cos(v.yaw),S=Math.sin(v.yaw);
  for(let i=start+36;i<m.v.length;i+=6){let X=m.v[i]-v.x,Z=m.v[i+2]-v.z,xx=(X*C-Z*S)*sx,zz=(X*S+Z*C)*sz;m.v[i]=v.x+xx*C+zz*S;m.v[i+2]=v.z-xx*S+zz*C;m.v[i+1]*=sy}
 }
 let lift=v.y||0,rx=(v.pitch||0)*Math.cos(v.yaw)+(v.roll||0)*Math.sin(v.yaw),rz=(v.roll||0)*Math.cos(v.yaw)-(v.pitch||0)*Math.sin(v.yaw);
 if(lift>.001||Math.abs(rx)+Math.abs(rz)>.002)tiltMesh(m,start+36,v.x,v.z,lift,rx,rz);
 if(v.police){m.box(v.x,1.57+lift,v.z,1.2,.16,.30,"#e0e5c7",v.yaw);let cs=Math.cos(v.yaw),sn=Math.sin(v.yaw);m.box(v.x+cs*.37,1.73+lift,v.z-sn*.37,.18,.14,.29,"#ef7371",v.yaw);m.box(v.x-cs*.37,1.73+lift,v.z+sn*.37,.18,.14,.29,"#7ca4f2",v.yaw)}if(v.damage>30){m.box(v.x+(Math.cos(v.yaw)*.99),.97+lift,v.z-Math.sin(v.yaw)*.99,.055,.17,.48,v.damage>65?"#a16c60":"#70817c",v.yaw)}
}
function physicalProp(m,p){
 let X=p.x,Z=p.z,A=p.yaw,start=m.v.length;
 function block(y,w,h,d,col){m.box(X,y,Z,w,h,d,col,A)}
 if(p.type==="cone"){block(.02,.64,.10,.64,"#4a545a");block(.12,.44,.22,.44,"#eda46b");block(.34,.32,.23,.32,"#e6e5c8");block(.57,.16,.22,.16,"#eda46b")}
 else if(p.type==="bin"){block(.04,.67,.78,.63,"#638c7b");block(.81,.79,.16,.72,"#87a99b");block(.92,.35,.07,.13,"#a7c2a6")}
 else if(p.type==="bench"){block(.04,1.66,.18,.55,"#5c7770");block(.45,1.65,.16,.7,"#ae916a");block(.78,1.65,.27,.25,"#b9a080");}
 else if(p.type==="sign"){block(.02,.42,.16,.42,"#687f78");block(.18,.13,1.6,.13,"#657d7c");block(1.7,.65,.62,.12,"#cf7469");block(1.94,.51,.09,.15,"#eae4bc")}
 else{block(.03,.68,.65,.68,"#ba9d72");block(.68,.72,.08,.72,"#d4bd85");block(.15,.72,.085,.72,"#8c765f")}
 if(p.y||p.tilt)tiltMesh(m,start,X,Z,p.y||0,Math.sin(A)*p.tilt,Math.cos(A)*p.tilt)
}
function drawRamp(m,r){
 let sn=Math.sin(r.yaw),cs=Math.cos(r.yaw);
 function P(x,y,z){return[r.x+x*cs+z*sn,y,r.z-x*sn+z*cs]}
 let a=P(-1,.07,-1.35),b=P(1,.07,-1.35),c=P(1,.68,1.35),d=P(-1,.68,1.35),e=P(1,.07,1.35),f=P(-1,.07,1.35);
 m.quad(a,b,c,d,[.66,.54,.34]);m.tri(b,e,c,[.43,.40,.33]);m.tri(a,d,f,[.52,.46,.33]);m.quad(f,e,c,d,[.42,.37,.29]);
 for(let i=-1;i<=1;i++)m.box(r.x+Math.cos(r.yaw)*i*.6+Math.sin(r.yaw)*.65,.47,r.z-Math.sin(r.yaw)*i*.6+Math.cos(r.yaw)*.65,.24,.065,.37,"#ead79b",r.yaw)
}
function drawDealer(m){
  m.plane(17.2,.052,-5.5,21,5.7,"#9caeaa");
  for(let i=0;i<5;i++)m.box(7.65+i*4.7,.061,-5.4,.095,.012,4.65,"#e3dfbd");
  m.box(7.5,.08,-7.5,.30,2.5,.30,"#465f65");m.box(7.5,2.35,-7.5,1.85,.75,.22,"#458d69");m.box(7.5,2.53,-7.35,1.43,.37,.08,"#c0e3ad");
  m.box(7.5,.13,-3.7,.65,.85,.65,"#7a9e86");m.box(7.5,1.0,-3.7,.78,.1,.77,"#c5d9a9");
}
function drawNetwork(m){
 for(let i=0;i<contracts.length;i++){
 let j=contracts[i],done=s.done.includes(i),current=i===s.job;if(jobRegion(j)!==s.region)continue;
 let colored=done||(current&&s.stage>=3),linked=done||(current&&s.stage>=4);
 m.box(j.terminal[0],.11,j.terminal[1],.52,1.05,.5,linked?"#74cf8a":"#527c83");m.box(j.terminal[0],1.17,j.terminal[1],.60,.13,.56,"#cbd9ad");
 if(colored){m.box(j.pole[0],2.6,j.pole[1],.22,.42,.48,"#e9c475");m.line(j.pole[0],4.76,j.pole[1],j.pole[0],j.terminal[1],.065,"#d9ac65")}
 if(linked){m.line(j.pole[0],1.11,j.terminal[1],j.terminal[0],j.terminal[1],.06,"#a3ef8e");m.box(j.terminal[0],1.32,j.terminal[1],.18,.11,.19,"#a4fb9c")}
 }
 m.box(depot.x,.08,depot.z,1.1,.45,.80,"#a9916b");m.box(depot.x,.55,depot.z,.6,.56,.56,"#d9bb6c");m.box(depot.x,.69,depot.z,.75,.28,.71,"#71594d");
}
// Travel between the three independent regions, with a real departure location, cost, clock and animated route.
function renderTravel(){
 $("travelWhere").textContent=regionInfo(s.region).name+" · "+regionInfo(s.region).country;
 $("travelBalance").textContent=fmt(s.cash);$("travelNotice").textContent="";
 $("travelOptions").innerHTML=atlas.regions.filter(r=>r.id!==s.region).map(dst=>{
  let choices=["road","air","sea"].map(mode=>{
   let r=atlas.route(s.region,dst.id,mode);if(!r)return "";
   let near=Math.hypot(s.x-r.terminal.x,s.z-r.terminal.z)<=5.0;
   return '<button class="route-option" data-dest="'+dst.id+'" data-mode="'+mode+'"><span class="route-symbol">'+r.terminal.symbol+'</span><span><b>'+r.terminal.label+'</b><small>'+fmt(r.cost)+' · '+r.minutes+' min · '+(near?"en salida":"marcar salida")+'</small></span><strong>'+(near?"VIAJAR":"→")+'</strong></button>'
  }).join("");
  return '<section class="travel-destination"><div><b>'+dst.name+'</b><span>'+dst.country+'</span><p>'+dst.description+'</p></div>'+choices+'</section>'
 }).join("");
 $("cancelRoute").hidden=!s.routePlan
}
function openTravel(){if(!started||cal||journey)return;paused=true;joy={x:0,y:0};$("stick").style.transform="";$("panel").hidden=true;$("travelPanel").hidden=false;renderTravel()}
function closeTravel(){paused=false;$("travelPanel").hidden=true;update();save()}
function travelAlert(message){$("travelNotice").textContent=message;toast(message)}
function chooseTrip(dest,mode){
 let r=atlas.route(s.region,dest,mode);if(!r)return false;
 if(Math.hypot(s.x-r.terminal.x,s.z-r.terminal.z)>5.0){s.routePlan={to:dest,mode};dealerWaypoint=false;closeTravel();$("mapPanel").hidden=false;toast(r.terminal.name+" marcado en el mapa");return true}
 if(s.cash<r.cost){travelAlert("No tienes dinero para el viaje");return false}
 if(wantedTime>0){travelAlert("Espera a que termine la persecución");return false}
 if(mode==="road"&&(!driver||!ownsCar(driver))){travelAlert("Necesitas un vehículo propio o la camioneta");return false}
 if(driver&&Math.hypot(driver.vx,driver.vz)>2.5){travelAlert("Frena antes de viajar");return false}
 if(mode!=="road"&&driver){travelAlert("Baja del auto antes de embarcar");return false}
 const vehicle=mode==="road"&&driver?{id:driver.id,damage:driver.damage,name:driver.name,color:driver.color,kind:driver.kind,profile:driver.profile}:null;
 journey={...r,vehicle,elapsed:0,duration:4.5};paused=true;joy={x:0,y:0};$("travelPanel").hidden=true;$("journeyPanel").hidden=false;$("journeyName").textContent=r.terminal.label+" → "+regionInfo(dest).name;$("journeyDetails").textContent=fmt(r.cost)+" · "+r.minutes+" minutos del juego";
 const scene=new Mesh();
 if(scene.plane){if(mode==="road"){scene.plane(0,-.02,10,90,120,"#759775");scene.plane(0,.01,10,10,120,"#52626b");for(let z=-45;z<65;z+=6)scene.plane(0,.03,z,.18,2.7,"#e9d7a3");for(let side of [-1,1])for(let z=-42;z<60;z+=10){scene.cylinder(side*9,.03,z,.2,2.3,"#77654b",6,.16);scene.cylinder(side*9,1.35,z,1.15,2.4,"#608862",8,.2)}}else if(mode==="sea"){scene.plane(0,.0,10,140,145,"#498da7");for(let i=0;i<32;i++)scene.plane((i%8-4)*8,.015,Math.floor(i/8)*14-25,4,.11,"#8bbdca")}else{for(let i=0;i<18;i++){let xx=(i%6-3)*10,zz=Math.floor(i/6)*22-15;scene.box(xx,-2+(i%3)*.8,zz,6,1.0,4.5,"#e4eef0");scene.box(xx+3,-1.7+(i%3)*.8,zz+1,4,.7,3.7,"#d3e7ea")}}}
 renderer.upload(scene);return true
}
function finishTravel(){
 const trip=journey;if(!trip)return false;journey=null;
 captureRegion();s.cash-=trip.cost;s.todayTravel+=trip.cost;advanceTime(trip.minutes);
 if(trip.vehicle&&trip.vehicle.id.startsWith("owned-")){s.vehicleRegion[trip.vehicle.id.slice(6)]=trip.to;delete s.regionStates[trip.from]?.carPositions?.[trip.vehicle.id];}
 s.region=trip.to;s.routePlan=null;
 const old=s.regionStates[s.region];s.van=old?.van||{x:-2.9,z:-12.7,yaw:0};s.carPositions=old?.carPositions||null;
 setupPhysics();s.driving=false;driver=null;
 if(trip.mode==="road"){let v=physics.car(trip.vehicle.id);if(v){v.x=-2.15;v.z=106;v.yaw=Math.PI;v.damage=trip.vehicle.damage||0;v.ai=0;v.vx=v.vz=0;driver=v;s.driving=true;s.x=v.x;s.z=v.z;s.facing=v.yaw;camYaw=v.yaw}else{Object.assign(s,safeFoot(0,106));camYaw=Math.PI}}
 else{let t=atlas.terminals[trip.mode];Object.assign(s,safeFoot(t.x,t.z));camYaw=trip.mode==="air"?0:-Math.PI/2;s.facing=camYaw;}
 s.yaw=camYaw;renderer.upload(world.mesh);$("journeyPanel").hidden=true;paused=false;dealerWaypoint=false;previousZone="";update();save();radio("CENTRAL","Llegaste a "+regionInfo(s.region).name+". "+(workingHours()?"Puedes continuar trabajando.":"Es hora de descansar."));return true
}
function journeyFrame(dt,t){
 const j=journey;j.elapsed+=dt;const f=clamp(j.elapsed/j.duration,0,1);
 $("journeyProgress").style.width=(f*100)+"%";$("journeyTime").textContent=Math.ceil((1-f)*j.minutes)+" min";
 let m=new Mesh(),z=-10+f*34,eye=[7,6,z-10],right=[.83,0,.55],forward=[-.50,-.28,.82],up=[-.16,.96,.24],sky=[.56,.74,.85];
 if(j.mode==="road"){car(m,0,z,0,j.vehicle.color,j.vehicle.kind==="van",j.vehicle.profile,f*18,0);eye=[6,4.5,z-8];}
 else if(j.mode==="air"){atlas.plane(m,0,2+Math.sin(f*Math.PI)*1.4,z,.1,1.55);eye=[8,7,z-13];sky=[.43,.65,.85];}
 else{atlas.ship(m,0,.06+Math.sin(t*2)*.1,z,0,1.15);eye=[9,7,z-13];}
 // Camera orientation precisely tracks the moving vehicle.
 let tx=0,ty=j.mode==="air"?2.5:1.0,tz=z,dx=tx-eye[0],dy=ty-eye[1],dz=tz-eye[2],len=Math.hypot(dx,dy,dz);forward=[dx/len,dy/len,dz/len];let rlen=Math.hypot(forward[0],forward[2]);right=[forward[2]/rlen,0,-forward[0]/rlen];up=[forward[1]*right[2],forward[2]*right[0]-forward[0]*right[2],-forward[1]*right[0]];
 renderer.render(m,{eye,right,forward,up},[1.04,1.02,1.0],sky,s.quality);
 if(f>=1)finishTravel()
}
$("travelBtn").onclick=openTravel;$("closeTravel").onclick=closeTravel;
$("travelOptions").onclick=e=>{let b=e.target.closest("button[data-dest]");if(b)chooseTrip(b.dataset.dest,b.dataset.mode)};
$("cancelRoute").onclick=()=>{s.routePlan=null;closeTravel();toast("Ruta cancelada")};
$("restDay").onclick=()=>{if(nextDay())closePanel()};
function frameLoop(ms){
 let t=ms/1000,dt=Math.min(.065,Math.max(0,last?t-last:0));last=t;frame++;
 if(journey){journeyFrame(dt,t);requestAnimationFrame(frameLoop);return}
 if(cal){calT+=dt;let phase=(calT*(.7+hits*.1))%2;needle=(phase<=1?phase:2-phase)*100;$("needle").style.left=needle+"%"}
 if(started&&!paused&&!cal){
  let mx=joy.x+(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0),my=-joy.y+(keys.w||keys.ArrowUp?1:0)-(keys.s||keys.ArrowDown?1:0),L=Math.hypot(mx,my);if(L>1){mx/=L;my/=L}walking=L>.075;
  if(keys.q)camYaw-=dt*1.5;if(keys.r)camYaw+=dt*1.5;
  if(driver){
   physics.update(dt,driver,{x:mx,y:my},sprint||keys.Shift,braking||keys[" "],s.motor,{x:s.x,z:s.z});
   s.x=driver.x;s.z=driver.z;s.facing=driver.yaw;
   manualCam=Math.max(0,manualCam-dt);if(manualCam===0){let a=Math.atan2(Math.sin(driver.yaw-camYaw),Math.cos(driver.yaw-camYaw));camYaw+=a*Math.min(1,dt*3.5)}
   let speed=Math.hypot(driver.vx,driver.vz);walking=speed>.2;
   $("speed").innerHTML=Math.round(speed*5.2)+' <small>km/h</small>';
   $("vehicleName").textContent=driver.name.toUpperCase()+" · "+(ownsCar(driver)?"PROPIO":"ROBADO");let health=Math.round(100-driver.damage);$("damageBar").style.width=health+"%";$("damageBar").style.background=health<40?"#ef947a":"#a7edb7";$("damageText").textContent=health+"%";
   moveTime+=dt;if(walking&&moveTime>.4){moveTime=0;beep(55+speed*4,.12,.004,"sine")}
  }else{
   if(walking){let vx=Math.cos(camYaw)*mx+Math.sin(camYaw)*my,vz=-Math.sin(camYaw)*mx+Math.cos(camYaw)*my;let facing=Math.atan2(vx,vz),speed=keys.Shift?8:6;
   let X=clamp(s.x+vx*dt*speed,bounds.minX,bounds.maxX),Z=clamp(s.z+vz*dt*speed,bounds.minZ,bounds.maxZ);s.facing+=Math.atan2(Math.sin(facing-s.facing),Math.cos(facing-s.facing))*Math.min(1,dt*15);walkPhase+=dt*(keys.Shift?1.32:1);let moved=physics.movePlayer(s.x,s.z,X-s.x,Z-s.z,localSolidNPCs());walking=Math.hypot(moved.x-s.x,moved.z-s.z)>.001;s.x=moved.x;s.z=moved.z;moveTime+=dt;if(moveTime>.4){moveTime=0;beep(128,.035,.009,"triangle")}}
   physics.update(dt,null,{},false,false,s.motor,{x:s.x,z:s.z});
  }
  pursuitTick(dt);s.yaw=camYaw;let wasWorking=workingHours();advanceTime(dt*3.5);if(wasWorking&&!workingHours()){toast("Fin de jornada · descansa desde el menú");update()}
  saved+=dt;if(saved>8){saved=0;save()}
  if(radiotimer>0){radiotimer-=dt;if(radiotimer<=0)$("radio").hidden=true}
 }else walking=false;
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$("toast").classList.remove("visible")}if(crashTimer>0){crashTimer-=dt;if(crashTimer<=0)$("crashEvent").hidden=true}
 let HH=Math.floor(s.minutes/60),MM=Math.floor(s.minutes%60);$("clock").textContent=String(HH).padStart(2,"0")+":"+String(MM).padStart(2,"0");
 let sun=clamp((Math.sin((s.minutes/1440-.25)*Math.PI*2)+.32)/1.3,.27,1),sky=[.22+.42*sun,.34+.43*sun,.46+.43*sun],light=[.64+.44*sun,.69+.36*sun,.78+.26*sun];
 let C=Math.cos(camYaw),S=Math.sin(camYaw),pitch=s.driving?-.28:-.36,cp=Math.cos(pitch),sp=Math.sin(pitch);let desired=s.driving?9.6:6.8;if(collide(s.x-S*desired,s.z-C*desired,.15))desired=4.3;camDist+=(desired-camDist)*Math.min(1,dt*8);let cam={eye:[s.x-S*camDist+Math.sin(t*42)*physics.shake*.14,(s.driving?4.8:3.85)+(driver?driver.y*.65:0)+Math.cos(t*39)*physics.shake*.12,s.z-C*camDist],right:[C,0,-S],up:[-S*sp,cp,-C*sp],forward:[S*cp,sp,C*cp]};
 let m=new Mesh();drawNetwork(m);drawDealer(m);
 // NPC clients and a small flow of pedestrians and traffic
 const nearby=(x,z,range=75)=>Math.hypot(x-s.x,z-s.z)<range;
 for(let j of contracts)if(jobRegion(j)===s.region&&nearby(...j.client))person(m,j.client[0],j.client[1],j.client[0]>0?-Math.PI/2:Math.PI/2,t,false,j.skin);
 for(let p of physics.pedestrians)if(nearby(p.x,p.z,60)){
  let at=m.v.length;person(m,p.x,p.z,p.yaw,p.phase,p.walking,p.shirt,"#d4a787",p.phase);
  if(p.down>0)tiltMesh(m,at+216,p.x,p.z,p.y+.27,Math.cos(p.yaw)*p.tilt,Math.sin(p.yaw)*p.tilt);
 }
 for(let v of physics.fleet)if(nearby(v.x,v.z))physicalCar(m,v);
 for(let p of physics.props)if(nearby(p.x,p.z,60))physicalProp(m,p);
 for(let r of physics.ramps)if(nearby(r.x,r.z))drawRamp(m,r);
 for(let p of physics.particles){let k=p.size*(1-p.age/p.life*.6);m.box(p.x,p.y,p.z,k,k,k,p.color)}
 if(!s.driving)person(m,s.x,s.z,s.facing,walking?walkPhase:t,walking);
 let zone=world.zone?world.zone(s.x,s.z):"LOS PINOS";if(zone!==previousZone){previousZone=zone;$("zoneName").textContent=zone;$("district").textContent=regionInfo(s.region).name.toUpperCase()+" · "+zone;}
 if(canvas.dataset.quality!==s.quality)canvas.dataset.quality=s.quality;
 renderer.render(m,cam,light,sky,s.quality);
 let targetPos=dealerWaypoint?dealerSpot:target();
 if(targetPos){let d=Math.hypot(targetPos.x-s.x,targetPos.z-s.z),p=renderer.project(targetPos.x,2.25,targetPos.z);
  let bearing=Math.atan2(targetPos.x-s.x,targetPos.z-s.z)-camYaw;let rel=Math.atan2(Math.sin(bearing),Math.cos(bearing));let guide=Math.abs(rel)<.55?"↑":Math.abs(rel)>2.55?"↓":rel>0?"→":"←";$("distance").textContent=guide+" "+Math.ceil(d)+" m · "+targetPos.name;$("distanceInline").textContent=guide+" "+Math.ceil(d)+"m";$("markerName").textContent=targetPos.name;$("markerDistance").textContent=Math.ceil(d)+" m";
  let X=p?p.x:0,Y=p?p.y:0,show=p&&p.dep>0&&Math.abs(X)<.9&&Math.abs(Y)<.88;
  $("marker").hidden=!show;if(show){$("marker").style.left=(X+1)*50+"%";$("marker").style.top=(1-Y)*50+"%"}
  let available=!dealerWaypoint&&(targetPos.travel?d<=5:!s.driving&&d<=2.65);$("action").hidden=!available;$("action").disabled=!available;$("actionIcon").textContent=available?targetPos.icon:"⌁";$("actionText").textContent=available?targetPos.action:Math.ceil(d)+" M";
 }else{$("marker").hidden=true;$("distance").textContent=workingHours()?"✓ RED ESTABLE":"DESCANSA PARA TRABAJAR";$("distanceInline").textContent="✓";$("action").hidden=true;$("action").disabled=true;$("actionText").textContent="COMPLETO"}
 let nearVehicle=physics.nearest(s.x,s.z,5.0);$("vehicle").hidden=!driver&&!nearVehicle;let steal=!driver&&nearVehicle&&!ownsCar(nearVehicle)&&!s.stolen.includes(nearVehicle.id);$("vehicle").querySelector("small").textContent=driver?"BAJAR":steal?"ROBAR":"SUBIR";$("vehicle").classList.toggle("steal",!!steal);$("vehicle").disabled=!!driver&&Math.hypot(driver.vx,driver.vz)>3.0;
 $("dealerBtn").hidden=dealerDistance()>5.0||!!driver&&Math.hypot(driver.vx,driver.vz)>2.5;
 if(frame%5===0&&!$("mapPanel").hidden)drawMap(targetPos);
 requestAnimationFrame(frameLoop);
}
window.__NETWORLD_FLUSH__=()=>{if(started&&!journey)save()};portrait("CENTRAL");update();requestAnimationFrame(frameLoop);
})();
