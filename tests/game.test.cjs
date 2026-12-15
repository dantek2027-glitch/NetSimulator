const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const source=name=>fs.readFileSync(path.join(__dirname,'../Game',name),'utf8');
const elements=new Map(),fake=()=>({hidden:false,style:{},dataset:{},textContent:'',innerHTML:'',disabled:false,children:[],append(e){},replaceChildren(){},classList:{toggle(){},add(){},remove(){}},querySelector(){return fake()},getContext(){return {}}});
const document={getElementById(k){if(!elements.has(k))elements.set(k,fake());return elements.get(k)},createElement:fake,addEventListener(){},hidden:false};
const localStorage={data:{},getItem(k){return this.data[k]},setItem(k,v){this.data[k]=v}};
const sandbox={console,document,localStorage,window:{addEventListener(){}},requestAnimationFrame(){},setTimeout(fn){fn()},confirm(){return true}};
vm.createContext(sandbox);
for(let name of ['engine.js','physics.js','regions.js'])vm.runInContext(source(name),sandbox);
sandbox.window.NW.init=()=>({upload(){},render(){},project(){return null}});
let code=source('game.js').replace('portrait("CENTRAL");update();requestAnimationFrame(frameLoop);','portrait("CENTRAL");update(); globalThis.test={startGame,target,perform,tryCalibration,position(){let t=target();s.x=t.x;s.z=t.z},signal(){needle=50},state(){return s},toggleVan,goCar(id){let c=physics.car(id);s.x=c.x;s.z=c.z},save,load,buyCar,ownsCar,car(id){return physics.car(id)},wanted(){return wantedTime},pursuitTick,placePatrol(){let p=physics.car("patrol");p.x=s.x;p.z=s.z},driver(){return driver},openDealer,closeDealer,goDealer(){s.x=dealerSpot.x;s.z=dealerSpot.z},nextDay,chooseTrip,finishTravel,goTerminal(mode){const t=atlas.terminals[mode];s.x=t.x;s.z=t.z;if(driver){driver.x=t.x;driver.z=t.z;driver.vx=driver.vz=0}},journey(){return journey},setTime(n){s.minutes=n},physics(){return physics},solid(){return localSolidNPCs()}};');
vm.runInContext(code,sandbox);const t=sandbox.test;t.startGame(false);
assert.equal(t.state().day,1);assert.equal(t.nextDay(),false);
assert.equal(t.buyCar('city'),false,'insufficient cash');t.goCar('van');t.toggleVan();assert(t.state().driving);assert(t.ownsCar(t.driver()));t.toggleVan();assert(!t.state().driving);
function work(){for(let step=0;step<4;step++){t.position();t.perform();if(step===3){t.signal();t.tryCalibration();t.signal();t.tryCalibration()}}assert.equal(t.state().stage,4);t.position();t.perform();assert(t.state().shiftDone);assert.equal(t.state().todayJobs,1)}
function rest(){const b=t.state().cash,d=t.state().day,n=t.state().done.length;assert(t.nextDay());assert.equal(t.state().day,d+1);assert.equal(t.state().cash,b+n*40);assert.equal(t.state().todayJobs,0);assert.equal(t.state().minutes,480)}
for(let j=0;j<3;j++){work();rest()}
assert.equal(t.state().cash,1490);t.goDealer();t.openDealer();assert(elements.get('carCatalog').innerHTML.includes('Veloce GT'));assert(t.buyCar('city'));assert.equal(t.state().cash,1210);assert(t.ownsCar(t.car('owned-city')));assert(!t.buyCar('city'));t.closeDealer();
t.goCar('owned-city');t.toggleVan();assert(t.driver().id==='owned-city'&&t.wanted()===0);t.toggleVan();
t.goCar('red');t.toggleVan();assert(t.driver().id==='red');assert(t.wanted()>0);t.placePatrol();const bal=t.state().cash;t.pursuitTick(1.3);assert.equal(t.state().cash,bal-60);assert(!t.state().stolen.includes('red'));assert(!t.car('patrol'));
t.save();t.startGame(true);assert(t.ownsCar(t.car('owned-city')));assert.equal(t.state().cash,1150);
let saved;sandbox.window.__NETWORLD_NATIVE__=true;sandbox.window.webkit={messageHandlers:{networldSave:{postMessage(payload){saved=payload}}}};t.save();assert.equal(JSON.parse(saved).cash,1150);
sandbox.window.__NETWORLD_NATIVE_SAVE__=saved;localStorage.getItem=()=>{throw Error('unavailable')};t.startGame(true);assert.equal(t.state().cash,1150);
for(let j=0;j<2;j++){work();rest()}
assert.equal(t.state().done.length,5);assert.equal(t.target().travel,true);assert.equal(t.target().route.to,'brisa');
assert(t.chooseTrip('brisa','road'));assert.equal(t.state().routePlan.to,'brisa');
t.goTerminal('road');assert(!t.chooseTrip('brisa','road'),'must have vehicle');
t.goCar('owned-city');t.toggleVan();t.goTerminal('road');const prev=t.state().cash;assert(t.chooseTrip('brisa','road'));assert(t.journey());assert(t.finishTravel());assert.equal(t.state().region,'brisa');assert.equal(t.state().cash,prev-25);assert(t.state().driving);assert.equal(t.driver().id,'owned-city');assert.equal(t.state().vehicleRegion.city,'brisa');t.toggleVan();assert(!t.state().driving);
for(let j=0;j<2;j++){work();rest()}
assert.equal(t.target().route.to,'aurora');assert(!t.chooseTrip('aurora','road'));t.goTerminal('air');const b2=t.state().cash;assert(t.chooseTrip('aurora','air'));assert(t.finishTravel());assert.equal(t.state().region,'aurora');assert.equal(t.state().cash,b2-150);assert(!t.car('owned-city'));assert(!t.state().driving);
for(let j=0;j<2;j++){work();rest()}
assert.equal(t.state().done.length,9);assert.equal(t.state().job,9);
t.goTerminal('sea');const b3=t.state().cash;assert(t.chooseTrip('brisa','sea'));assert(t.finishTravel());assert.equal(t.state().region,'brisa');assert.equal(t.state().cash,b3-95);assert(t.car('owned-city'));assert.equal(t.state().maintenanceDone,0);
const mt=t.target();if(mt.travel){if(mt.route.mode==="road"){t.goCar("van");t.toggleVan()}t.goTerminal(mt.route.mode);assert(t.chooseTrip(mt.route.to,mt.route.mode));assert(t.finishTravel());if(t.driver())t.toggleVan()}
work();assert.equal(t.state().maintenanceDone,1);assert.equal(t.state().done.length,9);rest();
t.save();t.startGame(true);assert.equal(t.state().maintenanceDone,1);assert.equal(t.state().job,9);
console.log('PASS: nine campaign contracts, work days, recurring maintenance, travel routes, costs/times, regional vehicles, dealerships, patrols, native save');
