/* Travel atlas. Distances/time are deliberately compressed arcade game units. */
(()=>{
"use strict";
const {Mesh,map,car}=window.NW;
const regions=[
 {id:"pinos",name:"Los Pinos",country:"Chile",description:"Tu ciudad de origen · barrios y pista",color:"#8cad78",depot:{x:-7,z:-15.1}},
 {id:"brisa",name:"Puerto Brisa",country:"Chile",description:"Ciudad costera · muelles y comercios",color:"#8cb3aa",depot:{x:-7,z:-15.1}},
 {id:"aurora",name:"Isla Aurora",country:"República de Aurora (ficticia)",description:"Isla internacional · hoteles y centro tecnológico",color:"#8fc4a3",depot:{x:-7,z:-15.1}}
];
const terminals={
 road:{x:0,z:111,name:"Salida interurbana",action:"VIAJAR",icon:"▰",label:"Carretera",symbol:"↔"},
 air:{x:-7,z:-68,name:"Aeropuerto",action:"VIAJAR",icon:"✈",label:"Avión",symbol:"✈"},
 sea:{x:83,z:66,name:"Puerto",action:"VIAJAR",icon:"⚓",label:"Barco",symbol:"⚓"}
};
function route(from,to,mode){
 if(from===to||!regions.some(r=>r.id===from)||!regions.some(r=>r.id===to)||!terminals[mode])return null;
 const island=from==="aurora"||to==="aurora";
 if(mode==="road"&&island)return null;
 const costs=mode==="road"?[25,65]:mode==="sea"?(island?[95,145]:[45,105]):(island?[150,85]:[95,45]);
 return {from,to,mode,cost:costs[0],minutes:costs[1],terminal:terminals[mode]};
}
function plane(m,x,y,z,yaw=0,scale=1){
 const C=Math.cos(yaw),S=Math.sin(yaw);
 const P=(a,b,c)=>[x+(a*C+c*S)*scale,y+b*scale,z+(-a*S+c*C)*scale];
 function box(a,b,c,w,h,d,col){let p=P(a,b,c);m.box(...p,w*scale,h*scale,d*scale,col,yaw)}
 const white=[.84,.9,.91],wing=[.70,.79,.82];
 const p=P(0,.15,0);m.loft(...p,[[0,1.1*scale,5.8*scale],[.25*scale,1.55*scale,6.6*scale],[1.0*scale,1.45*scale,6.1*scale],[1.28*scale,.75*scale,5.5*scale]],"#e6eded",yaw);
 for(let side of [-1,1]){
 m.quad(P(0,.60,-.95),P(side*4.3,.55,-1.5),P(side*4.3,.54,-2),P(0,.58,.76),wing);
 m.quad(P(0,1.02,-2.6),P(side*1.65,1.0,-3.25),P(side*1.65,1.0,-3.55),P(0,1.02,-3.22),white);
 for(let j=0;j<5;j++)box(side*.73,.72,-1.8+j*.64,.05,.23,.31,"#426d83");
 box(side*1.9,.24,-.75,.65,.5,1.45,"#aab8bd");box(side*1.9,.25,.02,.48,.38,.06,"#344b5d");
 }
 m.tri(P(0,1.2,-1.98),P(0,1.24,-3.47),P(0,3,-3.25),[.30,.59,.70]);
 box(0,.82,2.93,.95,.33,.08,"#497489");box(0,1.25,-2.73,.13,.24,1.0,"#5b8797");
}
function ship(m,x,y,z,yaw=0,scale=1){
 const C=Math.cos(yaw),S=Math.sin(yaw),P=(a,b,c)=>[x+(a*C+c*S)*scale,y+b*scale,z+(-a*S+c*C)*scale];
 const p=P(0,0,0);m.loft(...p,[[0,2.5*scale,8.0*scale],[.55*scale,3.7*scale,9.3*scale],[1.35*scale,3.9*scale,9.5*scale]],"#386980",yaw);
 function b(a,h,c,w,hh,d,col){m.box(...P(a,h,c),w*scale,hh*scale,d*scale,col,yaw)}
 b(0,1.32,0,3.65,.20,8.8,"#e2d8b9");b(0,1.5,-1.1,2.5,1.42,3.2,"#e4e4d9");b(0,2.92,-.6,2.34,.72,1.75,"#c0d5d8");
 for(let side of [-1,1]){for(let i=0;i<4;i++)b(side*1.26,2.15,-2.25+i*.72,.05,.42,.4,"#376782");b(side*1.74,1.48,0,.10,.42,8.55,"#f2eedb")}
 b(0,3.62,-1.2,.58,1.0,.65,"#bd7659");b(0,4.56,-1.2,.59,.15,.66,"#36464e");
 b(0,3.65,.05,.08,1.0,.08,"#576b70");b(0,4.48,.10,1.15,.06,.12,"#576b70");
}
function terminalsScene(w,region){
 const m=w.mesh,o=w.obstacles;
 if(!m||!m.box)return w;
 function post(x,z,h=3){m.box(x,.05,z,.24,h,.24,"#455968");o.push([x-.20,x+.20,z-.20,z+.20]);}
 // Clear departure locations are adjacent to streets. Each is physically represented.
 m.plane(-18,.071,-70,20,10,"#687781");for(let i=0;i<7;i++)m.plane(-27+i*3,.09,-73,.95,.25,"#e7e8d6");
 plane(m,-19,.06,-70,Math.PI/2,1.22);o.push([-24,-14,-75,-65]);
 post(-8.8,-69);m.box(-8.8,2.37,-69,2.8,.75,.22,"#4d839f");m.box(-8.8,2.60,-68.86,2.15,.2,.035,"#e0eee9");
 // Water and an actual pier beyond the eastbound street.
 m.plane(102,.065,66,24,56,"#4d91ab");m.plane(94,.09,66,13,6.3,"#a99373");for(let j=0;j<6;j++)m.box(90+j*1.7,.09,63.1,.09,.60,.09,"#725b48");
 ship(m,100,.10,70,0,1.2);post(84.5,65.7);m.box(84.5,2.42,65.7,2.6,.7,.2,"#357f8e");
 m.box(0,.08,115,8.0,.22,.3,"#e4d6a5");for(let side of [-1,1]){post(side*4.8,114,4.2);m.box(side*4.8,4.08,114,1.5,.18,.25,"#93b7b0")}
 m.box(0,4.0,114,10.2,.17,.25,"#687c86");m.box(0,3.65,114,4.7,.7,.18,"#3c7b69");
 return w
}
function buildRegion(id){
 const reg=regions.find(r=>r.id===id)||regions[0];
 if(reg.id==="pinos")return terminalsScene(map(),reg);
 // Separate, intentionally distinct procedural cities, with compatible road and garage coordinates.
 const m=new Mesh(),obstacles=[],buildings=[],roads=[],bounds={minX:-90,maxX:90,minZ:-76,maxZ:116};
 const coastal=reg.id==="brisa",base=coastal?"#a8b6a1":"#8eb89b",accent=coastal?"#d9a97e":"#a2cacc";
 const palettes=coastal?["#d7ae91","#ead2ac","#a5c6c0","#cba6a2","#aebbd1"]:["#c4d9dc","#a9c9cc","#d5d5c6","#9caec7","#b6cdb0"];
 m.box(0,-.35,20,205,.35,215,base);
 function road(x,z,w,d){roads.push({x,z,w,d});m.box(x,.014,z,w,.038,d,"#525f69")}
 for(let x of [-78,-40,0,40,78]){road(x,20,8.5,194);for(let z=-72;z<115;z+=5.8)if(![-40,0,28,68,104].some(q=>Math.abs(q-z)<4.7))m.plane(x,.059,z,.13,2.5,"#f1d9a4")}
 for(let z of [-40,0,28,68,104]){road(0,z,183,8);for(let x=-90;x<90;x+=5.8)if(![-78,-40,0,40,78].some(q=>Math.abs(x-q)<4.7))m.plane(x,.062,z,2.3,.13,"#f1d9a4")}
 for(let x of [-78,-40,0,40,78])for(let s of [-1,1])for(let [z,d]of [[-58,28],[-20,29],[14,18],[48,29],[86,25],[110,4]])m.box(x+s*5,.053,z,1.45,.08,d,"#cbd0c2");
 function building(x,z,w,d,h,col,roof){
  m.plane(x+.55,.058,z+.5,w+1.5,d+1.5,"#889b8c");m.box(x,.065,z,w,h,d,col);m.box(x,h+.06,z,w+.45,.23,d+.45,roof);
  for(let fl=0;fl<Math.floor((h-.5)/2.5);fl++)for(let i=0;i<Math.floor(w/2.35);i++){let xx=x-w/2+1.25+i*2.35;for(let side of [-1,1]){let zz=z+side*(d/2+.05),yy=.95+2.5*fl;m.box(xx,yy,zz,1.5,1.25,.11,"#d9e0d7");m.box(xx,yy+.15,zz+side*.085,1.26,.97,.05,"#477786");m.box(xx-.4,yy+.23,zz+side*.115,.13,.74,.03,"#9bb9bb")}}
  for(let fl=0;fl<Math.floor((h-.5)/2.5);fl++)for(let i=0;i<Math.floor(d/2.5);i++){let zz=z-d/2+1.3+i*2.5;for(let side of [-1,1])m.box(x+side*(w/2+.07),.97+fl*2.5,zz,.15,1.1,1.55,"#537f8c")}
  m.box(x,.08,z-d/2-.075,1.75,2.2,.14,"#52717a");m.box(x,.09,z-d/2-1.0,2.7,.18,1.8,"#bdc5bd");
  if(!coastal&&h>7){m.box(x,h+.3,z,w*.5,.6,d*.48,"#7a9da3");m.box(x,h+.88,z,.15,1.5,.15,"#abbec1")}
  buildings.push({x,z,w,d});obstacles.push([x-w/2-.14,x+w/2+.14,z-d/2-.14,z+d/2+.14])
 }
 function palm(x,z,large=false){let k=large?1.35:1;m.cylinder(x,.05,z,.19*k,2.7*k,"#927254",8,.11*k);for(let i=0;i<6;i++){let a=i*Math.PI/3;m.box(x+Math.sin(a)*.68*k,2.62*k,z+Math.cos(a)*.68*k,.44*k,.13*k,1.6*k,"#447e62",a)}m.cylinder(x,2.66*k,z,.45*k,.40*k,"#5d9669",7,.12*k);obstacles.push([x-.25,x+.25,z-.25,z+.25])}
 for(let x of [-59,-20,20,59])for(let z of [-58,-21,14,48,86]){
  // keep coastal waterfront and airport/garage areas breathable
  if((x===20&&z===-21)||(x===59&&z===48)||(x===-20&&z===-58))continue;
  if(coastal&&x===59&&z===86)continue;
  for(let j of [-1,1]){let xx=x+j*6.3,zz=z+(j===1?4.5:-4.5),i=Math.abs(Math.round(xx*13+zz*3))%5,h=coastal?4.1+i*.48:5.3+i*2.65;
   building(xx,zz,9.5,9,h,palettes[i],coastal?"#a17868":"#6c8b96");if(coastal)palm(xx+j*5.5,zz+6.0);
  }
 }
 // Coastal container depot vs island's glass towers and garden.
 if(coastal){
 m.plane(59,.062,48,28,28,"#9faaa6");
 for(let i=0;i<5;i++){let x=49+i*5.0,z=51;m.box(x,.08,z,3.2,2.3,6.5,["#b46c59","#7397aa","#d8b66a"][i%3]);for(let k=0;k<6;k++)m.box(x-1.625,.12,z-2.8+k*1.08,.045,2.15,.06,"#4e6066");obstacles.push([x-1.7,x+1.7,z-3.4,z+3.4])}
 for(let x of [48,58,68])for(let z of [79,90])palm(x,z,true);m.plane(59,.061,86,24,24,"#d5c7aa");m.plane(59,.069,86,5,24,"#c2d4cb");
 }else{
 building(59,48,22,20,22,"#8eacb7","#a5c5c8");for(let side of [-1,1]){building(59+side*9,90,10,12,13,"#b5cbd0","#a8bdc7");palm(59+side*10,77,true)}
 }
 for(let x of [-40,0,40,78,-78])for(let z of [-29,10,43,82]){let xx=x+5.8;if(xx>90)continue;m.cylinder(xx,.06,z,.14,4.3,"#65757b",7,.09);m.box(xx-.5,4.27,z,1.15,.13,.2,"#65757b");m.box(xx-1,4.11,z,.39,.16,.35,"#ebddad");obstacles.push([xx-.2,xx+.2,z-.2,z+.2])}
 for(let x of [-45.85,45.85])for(let z of [35,82]){m.box(x,.09,z,.27,4.4,.27,"#836f58");m.box(x,4.36,z,1.15,.13,.2,"#53656a");obstacles.push([x-.18,x+.18,z-.18,z+.18])}
 for(let i=0;i<20;i++)palm(96,-75+i*9,coastal);
 const w={mesh:m,obstacles,buildings,roads,bounds,zone:(x,z)=>z<-55?"AEROPUERTO":x>75&&z>45&&z<80?"PUERTO":coastal?(x>40?"MUELLES":"BARRIO COSTERO"):(x>40?"CENTRO TECNOLÓGICO":"ZONA RESIDENCIAL")};
 return terminalsScene(w,reg);
}
window.NWRegions={regions,terminals,route,buildRegion,plane,ship};
})();
