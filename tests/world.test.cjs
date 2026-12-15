const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const c={window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../Game/engine.js'),'utf8'),c);
const w=c.window.NW.map(),{Mesh,person,car,chunkMesh}=c.window.NW;
assert(w.mesh.v.every(Number.isFinite));assert(w.buildings.length>=45);assert(w.roads.length===10);assert((w.bounds.maxX-w.bounds.minX)*(w.bounds.maxZ-w.bounds.minZ)>6*68*81);
for(let p of [[9.1,11],[-8.6,20],[9.6,39],[44.6,46.5],[-44.6,86],[-7,-15.1],[7.8,-5.6]])assert(!w.obstacles.some(b=>p[0]>b[0]-.24&&p[0]<b[1]+.24&&p[1]>b[2]-.24&&p[1]<b[3]+.24),'blocked mission '+p);
let m=new Mesh();person(m,0,0,0,.5,true);car(m,3,3,0,'#e1e5cc',false,'sport',.9,1);assert(m.v.every(Number.isFinite));assert(m.v.length>5000);
assert(chunkMesh(w.mesh).length>30);assert.equal(w.zone(-59,47),'PARQUE LOS PINOS');assert.equal(w.zone(59,86),'PISTA MOTOR');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../Game/physics.js'),'utf8'),c);
const phys=c.window.NWPhysics.create({x:0,z:79,yaw:0},w.obstacles,()=>{},w.bounds);const van=phys.car('van');for(let i=0;i<160;i++)phys.update(.025,van,{x:0,y:1});assert(van.z>79,'drive in expanded world');assert(van.z<=w.bounds.maxZ);assert(phys.ramps.some(r=>r.x===54));console.log('PASS: expanded streets, five reachable contract points, vehicle movement, districts, geometry, stunt ramps');
