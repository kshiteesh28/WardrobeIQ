import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialRotation,rotate,nextCandidate,outfitKey} from '../src/rotation.ts';
import {generate,packing} from '../src/scoring.ts';
import {baseIdentity,visibleIdentity} from '../src/diversity.ts';
import {initialState,newItem,type Item,type Outfit,type Occasion} from '../src/model.ts';
import {automaticStyle} from '../src/styles.ts';
const garment=(category:Item['category'],kind:string,color:Item['color'],formal=2)=>({...newItem(category),kind,color,formal,name:color+' '+kind});
const items=[garment('Top','Full-sleeve shirt','Cream',3),garment('Top','Polo','Burgundy'),garment('Top','T-shirt','Black',1),garment('Top','Sweatshirt','Coffee',1),garment('Top','Half-sleeve shirt','Navy'),garment('Bottom','Chinos','Moss'),garment('Bottom','Trousers','Slate',3),garment('Bottom','Jeans','Black',1),garment('Shoes','Sneakers','Beige'),garment('Shoes','Dress shoes','Brown',3),garment('Outerwear','Overshirt','Taupe')];
const state={...initialState(),items};
test('new cards use different bases; same-base alternatives are real scored outfits',()=>{
 const raw=generate(state,'Casual',automaticStyle,18,3000,undefined,undefined,undefined,'Auto',true);
 const ranked=generate(state,'Casual',automaticStyle,18,60);
 const index=new Map(items.map(i=>[i.id,i]));
 assert.equal(new Set(ranked.map(o=>baseIdentity(o,index))).size,ranked.length);
 assert.ok(ranked.some(o=>o.alternateLooks?.length));
 for(const o of ranked)for(const a of o.alternateLooks||[]){assert.equal(baseIdentity(a,index),baseIdentity(o,index));assert.notEqual(visibleIdentity(a),visibleIdentity(o));assert.ok(raw.some(r=>outfitKey(r)===outfitKey(a)&&r.score===a.score))}
});
test('next option preserves other cards and never recycles a dismissed look',()=>{
 const pool=generate(state,'Casual',automaticStyle,18,60);assert.ok(pool.length>=4);
 const initial=initialRotation(pool,2),next=rotate(pool,initial,0);
 assert.equal(next.slots[1],initial.slots[1]);assert.equal(next.slots[0],outfitKey(pool[2]));
 const again=rotate(pool,next,0);assert.equal(again.slots[0],outfitKey(pool[3]));
 assert.ok(!again.slots.includes(initial.slots[0]));assert.equal(nextCandidate(pool,again,0,()=>false),undefined);
});
test('packing prioritizes multiple occasions under a shared cap and replacement pool uses packed garments',()=>{
 const occasions:Occasion[]=['Travel','Party','Smart casual','Coffee date','Dinner date'];
 const pack=packing(state,3,occasions,automaticStyle,18,8);
 assert.equal(pack.covered.length,occasions.length);assert.equal(pack.target,5);assert.ok(pack.items.length<=8);
 assert.equal(new Set(pack.outfits.map(visibleIdentity)).size,pack.outfits.length);
 assert.ok(pack.pool.every(o=>o.ids.every(id=>pack.items.some(i=>i.id===id))));
 const tight=packing(state,3,occasions,automaticStyle,18,3);
 assert.ok(tight.items.length<=3);assert.ok(tight.covered.length<occasions.length);
});
