import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialRotation,rotate,nextCandidate,outfitKey,planningKey,replaceSlot} from '../src/rotation.ts';
import {generate,packing,garmentEdits} from '../src/scoring.ts';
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
test('mandatory clothes reserve capacity and are used across distinct occasions',()=>{
 const pins=[items[0].id,items[7].id,items[8].id];
 const trip=packing(state,4,['Travel','Party','Smart casual'],automaticStyle,18,7,pins);
 assert.equal(trip.mandatory.length,3);assert.ok(trip.items.length<=7);
 assert.ok(pins.every(id=>trip.items.some(i=>i.id===id)));
 assert.ok(pins.every(id=>trip.outfits.some(o=>o.ids.includes(id))));
 assert.equal(trip.unusedMandatory.length,0);assert.equal(trip.covered.length,3);
 assert.ok(trip.pool.every(o=>o.ids.every(id=>trip.items.some(i=>i.id===id))));
 assert.ok(trip.pool.every(o=>o.alternatives?.every(a=>trip.items.some(i=>i.id===a.toId))));
 const exactly=packing(state,3,'Travel',automaticStyle,18,3,pins);
 assert.equal(exactly.items.length,3);assert.ok(exactly.outfits.length);
 assert.ok(exactly.outfits.every(o=>o.ids.every(id=>pins.includes(id))));
});
test('fixed but weather-incompatible clothing remains packed without unsafe outfits',()=>{
 const shorts=garment('Bottom','Shorts','Beige'),coat={...garment('Outerwear','Coat','Black'),warmth:4};
 const coldState={...state,items:[...items,shorts,coat]};
 const p=packing(coldState,2,'Travel',automaticStyle,0,7,[shorts.id,coat.id]);
 assert.ok(p.items.some(i=>i.id===shorts.id));
 assert.ok(p.unusedMandatory.some(i=>i.id===shorts.id));
 assert.ok(p.outfits.length>0);
 assert.ok(p.outfits.every(o=>o.ids.includes(coat.id)&&!o.ids.includes(shorts.id)));
});
test('over-cap mandatory selection is explicit, never silently drops pins; duplicates and deleted ids ignored',()=>{
 const pins=[items[0].id,items[1].id,items[5].id,items[8].id];
 const p=packing(state,3,'Casual',automaticStyle,18,3,[...pins,pins[0],'deleted']);
 assert.equal(p.overLimit,true);assert.deepEqual(new Set(p.items.map(i=>i.id)),new Set(pins));
 assert.equal(p.outfits.length,0);assert.equal(p.pool.length,0);
 const unavailable={...items[0],available:false};
 const trip=packing({...state,items:[unavailable,...items.slice(1)]},3,'Travel',automaticStyle,18,5,[unavailable.id]);
 assert.ok(trip.items.some(i=>i.id===unavailable.id));assert.ok(trip.unusedMandatory.some(i=>i.id===unavailable.id));
 assert.ok(trip.outfits.every(o=>!o.ids.includes(unavailable.id)));
});

test('preference learning and photo hydration do not invalidate active plan; wardrobe changes do',()=>{
 const key=planningKey(state);
 const changed={...state,feedback:{'Smart casual':4},taste:{foo:1},items:state.items.map(i=>({...i,photo:'new photo',imagePath:'remote',recognitionNote:'updated'}))};
 assert.equal(planningKey(changed),key);
 const roundTrip={...changed,items:changed.items.slice().reverse().map(i=>Object.fromEntries(Object.entries(i).reverse()) as unknown as Item)};
 assert.equal(planningKey(roundTrip),key);
 assert.notEqual(planningKey({...state,items:state.items.map((i,n)=>n===0?{...i,available:false}:i)}),key);
});
test('single-piece edits preserve every other garment and role and honor allowed capsule',()=>{
 const look=generate(state,'Casual',automaticStyle,18,60).find(o=>o.ids.includes(items[8].id));
 assert.ok(look);
 const options=garmentEdits(state,look,items[8].id,18,items.map(i=>i.id));
 const swap=options.options.find(e=>e.item.id===items[9].id);
 assert.ok(swap);
 assert.deepEqual(new Set(swap.outfit.ids),new Set(look.ids.map(id=>id===items[8].id?items[9].id:id)));
 assert.ok(look.pieces?.filter(p=>p.id!==items[8].id).every(p=>swap.outfit.pieces?.some(n=>n.id===p.id&&n.role===p.role)));
 assert.equal(options.removal,undefined);
 assert.equal(garmentEdits(state,look,items[8].id,18,look.ids,{packing:true}).options.length,0);
 const pool=[look,...generate(state,'Casual',automaticStyle,18,60).filter(o=>visibleIdentity(o)!==visibleIdentity(look))];
 const rotation=initialRotation(pool,2),edited=replaceSlot(pool,rotation,0,swap.outfit);
 assert.equal(edited.slots[0],outfitKey(swap.outfit));assert.equal(edited.slots[1],rotation.slots[1]);
 assert.ok(edited.rejected.includes(outfitKey(look)));
});
test('optional layer is removable only if the remaining outfit is valid',()=>{
 const layered=generate(state,'Casual',automaticStyle,18,300,undefined,undefined,undefined,'Auto',true).find(o=>o.pieces?.some(p=>p.role==='Midlayer')&&o.ids.length===4);
 assert.ok(layered);
 const mid=layered.pieces!.find(p=>p.role==='Midlayer')!;
 const edits=garmentEdits(state,layered,mid.id,18,items.map(i=>i.id));
 assert.ok(edits.removal);assert.deepEqual(new Set(edits.removal.ids),new Set(layered.ids.filter(id=>id!==mid.id)));
 assert.equal(garmentEdits(state,layered,mid.id,0,items.map(i=>i.id)).removal,undefined);
});
