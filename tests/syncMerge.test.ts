import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,newItem,type Outfit,type Wear} from '../src/model.ts';
import {mergeWardrobes} from '../src/syncMerge.ts';
function fixture(){
 const base=initialState();
 const shirt={...newItem('Top'),id:'shirt',name:'Shirt'},pants={...newItem('Bottom'),id:'pants',name:'Pants'};
 base.items=[shirt,pants];
 const outfit:Outfit={ids:['shirt','pants'],style:'Smart casual',occasion:'Date',score:90,reasons:[],missing:[]};
 const wear:Wear={id:'plan-a',date:'2027-01-01',ids:outfit.ids,style:outfit.style,occasion:outfit.occasion,rating:0,planned:true};
 return {base,outfit,wear}
}
test('remote saved looks and calendar plans merge with local background garment changes',()=>{
 const {base,outfit,wear}=fixture();
 const local={...base,items:base.items.map(i=>i.id==='shirt'?{...i,notes:'Updated garment'}:i)};
 const remote={...base,saved:[outfit],wear:[wear]};
 const result=mergeWardrobes(base,local,remote)!;
 assert.equal(result.items[0].notes,'Updated garment');assert.deepEqual(result.saved,[outfit]);assert.deepEqual(result.wear,[wear]);
});
test('distinct calendar entries from two devices are retained and common entries deduplicated',()=>{
 const {base,outfit,wear}=fixture();
 const local={...base,saved:[outfit],wear:[wear]};
 const remote={...base,saved:[outfit],wear:[{...wear,id:'plan-b',date:'2027-01-02'}]};
 const merged=mergeWardrobes(base,local,remote)!;
 assert.equal(merged.saved.length,1);assert.deepEqual(merged.wear.map(w=>w.id),['plan-b','plan-a']);
});
test('calendar deletions and mark worn changes survive independent edits',()=>{
 const {base,outfit,wear}=fixture();base.saved=[outfit];base.wear=[wear,{...wear,id:'plan-b'}];
 const local={...base,saved:[],wear:base.wear.filter(w=>w.id!=='plan-a')};
 const remote={...base,wear:base.wear.map(w=>w.id==='plan-b'?{...w,planned:false}:w)};
 const merged=mergeWardrobes(base,local,remote)!;
 assert.deepEqual(merged.saved,[]);assert.deepEqual(merged.wear,[{...wear,id:'plan-b',planned:false}]);
});
test('overlapping changes to an existing calendar entry are not silently overwritten',()=>{
 const {base,wear}=fixture();base.wear=[wear];
 assert.equal(mergeWardrobes(base,{...base,wear:[]},{...base,wear:[{...wear,planned:false}]}),null);
});
test('photo hydration does not cause a false conflict or discard a changed garment',()=>{
 const {base,outfit}=fixture();base.items[0]={...base.items[0],imagePath:'uid/garments/shirt.webp',photo:'cached'};
 const local={...base,items:base.items.map(i=>({...i,notes:'Local edit'}))};
 const remote={...base,items:base.items.map(i=>({...i,photo:undefined})),saved:[outfit]};
 const merged=mergeWardrobes(base,local,remote)!;
 assert.equal(merged.items[0].photo,'cached');assert.equal(merged.items[0].notes,'Local edit');assert.deepEqual(merged.saved,[outfit]);
});
test('concurrent removal of a garment referenced in a newly saved outfit is a conflict',()=>{
 const {base,outfit}=fixture();
 assert.equal(mergeWardrobes(base,{...base,items:base.items.slice(1)},{...base,saved:[outfit]}),null);
});
