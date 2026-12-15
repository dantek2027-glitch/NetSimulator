const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const source=name=>fs.readFileSync(path.join(__dirname,'../Game',name),'utf8');
const elements=new Map(),fake=()=>({hidden:false,style:{},textContent:'',innerHTML:'',disabled:false,children:[],append(e){},replaceChildren(){},classList:{toggle(){},add(){},remove(){}},querySelector(){return fake()},getContext(){return {}}});
const document={getElementById(k){if(!elements.has(k))elements.set(k,fake());return elements.get(k)},createElement:fake,addEventListener(){},hidden:false};
const localStorage={data:{},getItem(k){return this.data[k]},setItem(k,v){this.data[k]=v}};
const sandbox={console,document,localStorage,window:{NW:{Mesh:class{},map:()=>({mesh:{},obstacles:[],buildings:[]}),init:()=>({upload(){}}),clamp:(v,a,b)=>Math.max(a,Math.min(b,v))},addEventListener(){}},requestAnimationFrame(){},setTimeout(fn){fn()},confirm(){return true}};
vm.createContext(sandbox);
vm.runInContext(source('physics.js'),sandbox);
let code=source('game.js').replace('portrait("CENTRAL");update();requestAnimationFrame(frameLoop);','portrait("CENTRAL");update(); globalThis.test={startGame,target,perform,tryCalibration,position(){let t=target();s.x=t.x;s.z=t.z},signal(){needle=50},state(){return s},toggleVan,goCar(id){let c=physics.car(id);s.x=c.x;s.z=c.z},save,load,buyCar,ownsCar,car(id){return physics.car(id)},wanted(){return wantedTime},pursuitTick,placePatrol(){let p=physics.car("patrol");p.x=s.x;p.z=s.z},driver(){return driver},openDealer,closeDealer,goDealer(){s.x=dealerSpot.x;s.z=dealerSpot.z}};');
vm.runInContext(code,sandbox);const t=sandbox.test;t.startGame(false);assert.equal(t.buyCar('city'),false,'insufficient cash');t.goCar('van');t.toggleVan();assert(t.state().driving);assert(t.ownsCar(t.driver()));t.toggleVan();
for(let j=0;j<3;j++){for(let step=0;step<4;step++){t.position();t.perform();if(step===3){t.signal();t.tryCalibration();t.signal();t.tryCalibration();}}assert.equal(t.state().stage,4);t.position();t.perform();}
assert.equal(t.state().cash,1250);t.goDealer();t.openDealer();assert(elements.get('carCatalog').innerHTML.includes('Veloce GT'));assert(t.buyCar('city'));assert.equal(t.state().cash,970);assert(t.ownsCar(t.car('owned-city')));assert(!t.buyCar('city'));t.closeDealer();
t.goCar('owned-city');t.toggleVan();assert(t.driver().id==='owned-city'&&t.wanted()===0);t.toggleVan();
t.goCar('red');t.toggleVan();assert(t.driver().id==='red');assert(t.wanted()>0);assert(t.car('patrol'));let bal=t.state().cash;t.placePatrol();t.pursuitTick(1.3);assert.equal(t.state().cash,bal-60);assert(!t.state().stolen.includes('red'));assert(!t.car('patrol'));
t.save();t.startGame(true);assert(t.ownsCar(t.car('owned-city')));assert.equal(t.state().cash,910);
let saved;
sandbox.window.__NETWORLD_NATIVE__=true;
sandbox.window.webkit={messageHandlers:{networldSave:{postMessage(payload){saved=payload}}}};
t.save();assert.equal(JSON.parse(saved).cash,910);
sandbox.window.__NETWORLD_NATIVE_SAVE__=saved;
localStorage.getItem=()=>{throw Error('unavailable')};
t.startGame(true);assert.equal(t.state().cash,910);assert(t.ownsCar(t.car('owned-city')));
for(let j=0;j<2;j++){for(let step=0;step<4;step++){t.position();t.perform();if(step===3){t.signal();t.tryCalibration();t.signal();t.tryCalibration();}}assert.equal(t.state().stage,4);t.position();t.perform()}
assert.equal(t.state().done.length,5);assert.equal(t.state().cash,2480);assert.equal(t.target(),null);
console.log('PASS: all five contracts, dealership, ownership, stealing, patrol fine, persisted garage, native save bridge');
