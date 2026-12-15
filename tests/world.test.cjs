const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const c={window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../Game/engine.js'),'utf8'),c);
const w=c.window.NW.map(),{Mesh,person,car,chunkMesh}=c.window.NW;
assert(w.mesh.v.every(Number.isFinite));assert(w.buildings.length>=45);assert(w.roads.length===10);assert((w.bounds.maxX-w.bounds.minX)*(w.bounds.maxZ-w.bounds.minZ)>6*68*81);
for(let p of [[9.1,11],[-8.6,20],[9.6,39],[44.6,46.5],[-44.6,86],[-7,-15.1],[7.8,-5.6]])assert(!w.obstacles.some(b=>p[0]>b[0]-.24&&p[0]<b[1]+.24&&p[1]>b[2]-.24&&p[1]<b[3]+.24),'blocked mission '+p);
let m=new Mesh();person(m,0,0,0,.5,true);car(m,3,3,0,'#e1e5cc',false,'sport',.9,1);assert(m.v.every(Number.isFinite));assert(m.v.length>5000);
assert(chunkMesh(w.mesh).length>30);assert.equal(w.zone(-59,47),'PARQUE LOS PINOS');assert.equal(w.zone(59,86),'PISTA MOTOR');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../Game/physics.js'),'utf8'),c);
const phys=c.window.NWPhysics.create({x:0,z:79,yaw:0},w.obstacles,()=>{},w.bounds);const van=phys.car('van');for(let i=0;i<160;i++)phys.update(.025,van,{x:0,y:1});assert(van.z>79,'drive in expanded world');assert(van.z<=w.bounds.maxZ);assert(phys.ramps.some(r=>r.x===54));console.log('PASS: expanded streets, five reachable contract points, vehicle movement, districts, geometry, stunt ramps');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../Game/regions.js'),'utf8'),c);
const atlas=c.window.NWRegions;
for(let reg of atlas.regions){
 let city=atlas.buildRegion(reg.id);assert(city.buildings.length>25);assert(city.mesh.v.every(Number.isFinite));
 for(let terminal of Object.values(atlas.terminals))assert(!city.obstacles.some(b=>terminal.x>b[0]-.26&&terminal.x<b[1]+.26&&terminal.z>b[2]-.26&&terminal.z<b[3]+.26),reg.id+' blocked terminal '+terminal.name);
 if(reg.id!=='pinos')for(let p of [[44.5,46.5],[44.1,46.5],[-44.6,86],[-44.2,86]])assert(!city.obstacles.some(b=>p[0]>b[0]-.26&&p[0]<b[1]+.26&&p[1]>b[2]-.26&&p[1]<b[3]+.26),reg.id+' blocked job '+p);
}
assert(!atlas.route('brisa','aurora','road'));assert(atlas.route('pinos','brisa','road'));assert(atlas.route('brisa','aurora','air'));assert(atlas.route('brisa','aurora','sea'));
const pedWorld=c.window.NWPhysics.create({x:0,z:0,yaw:0},[],()=>{});
const v=pedWorld.car('van');assert(pedWorld.playerBlocked(0,0));assert(pedWorld.playerBlocked(0,-1.8));assert(!pedWorld.playerBlocked(0,-4));
let moved=pedWorld.movePlayer(0,-4,0,8);assert(moved.z<-2.3,'cannot go through car');
const prop=pedWorld.props.find(p=>p.type==='bench');assert(pedWorld.playerBlocked(prop.x,prop.z));assert(pedWorld.playerBlocked(prop.x,prop.z));
const ped=pedWorld.pedestrians[0];ped.x=0;ped.z=2.2;ped.homeX=0;ped.homeZ=2.2;v.vz=9;pedWorld.update(.025,v,{x:0,y:1});assert(ped.down>0&&ped.vy>0,'NPC launch');
for(let i=0;i<250;i++){v.x=30;v.z=60;v.vx=v.vz=0;pedWorld.update(.025,null)}
assert.equal(ped.down,0);assert.equal(ped.y,0);assert(ped.walking);
console.log('PASS: three distinct city maps, unblocked terminals, valid intercity routes, walking obstruction, NPC knockback and recovery');
