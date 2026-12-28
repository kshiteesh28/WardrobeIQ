import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,newItem,kinds,normalizeGarmentType,type Item,type State} from '../src/model.ts';
import {generate,graph,packing,purchase,pairScore,rankScore,colorScore} from '../src/scoring.ts';
function fixture():State {const item=(category:Item['category'],name:string,over:Partial<Item>={}):Item=>({...newItem(category),name,...over});return {...initialState(),items:[item('Top','Navy shirt',{kind:'Shirt',color:'Navy',formal:3}),item('Top','White tee',{color:'White',formal:1}),item('Bottom','Cream trousers',{kind:'Trousers',color:'Cream',formal:3}),item('Bottom','Blue jeans',{color:'Blue',formal:1}),item('Shoes','White sneakers',{color:'White',formal:2,warmth:0}),item('Outerwear','Coat',{kind:'Coat',color:'Brown',warmth:4,formal:3})]}}
test('palette and score match native expectations',()=>{assert.equal(colorScore(5,1),95);assert.equal(rankScore(95,3,3,4,18,95,80,90,90),95);assert.ok(pairScore(fixture().items[0],fixture().items[2])>=90)});
test('complete outfits, required garment and ordered ranking',()=>{const s=fixture();const o=generate(s,'Smart casual','Old money',18,12,undefined,undefined,undefined,'Minimal layers');assert.equal(o.length,4);assert.ok(o.every(x=>x.ids.length===3&&x.score>=0&&x.score<=100));assert.ok(o.every((x,i)=>!i||o[i-1].score>=x.score));assert.ok(generate(s,'Casual','Minimalist',18,12,s.items[1].id).every(x=>x.ids.includes(s.items[1].id)))});
test('weather drives outerwear and unavailable items excluded',()=>{const s=fixture();const cold=generate(s,'Casual','Winter layering',-4);assert.ok(cold.every(o=>o.ids.includes(s.items[5].id)));s.items[5].available=false;assert.ok(generate(s,'Casual','Winter layering',-4).every(o=>o.missing.length===1));s.items[4].available=false;assert.deepEqual(generate(s,'Casual','Minimalist',18),[])});
test('graph symmetry and capsule garment cap',()=>{const s=fixture();const g=graph(s.items);for(const row of g)for(const edge of row.matches){assert.equal(edge.score,g.find(r=>r.item.id===edge.item.id)?.matches.find(m=>m.item.id===row.item.id)?.score)}const p=packing(s,5,'Travel','Weekend travel',18,4);assert.ok(p.items.length<=4);assert.equal(new Set(p.outfits.map(o=>o.ids.join())).size,p.outfits.length)});
test('purchase is counterfactual without mutating existing wardrobe',()=>{const s=fixture(),i={...newItem('Top'),name:'Beige polo',kind:'Polo',color:'Beige' as const,formal:3};const result=purchase(s,i,'Smart casual','Old money',18);assert.ok(result.newCount>=0);assert.ok(result.outfits.every(o=>o.ids.includes(i.id)));assert.equal(s.items.length,6)});

test('cargo pants are a distinct bottom and can participate in casual outfits',()=>{
 const state=fixture();
 const cargo={...newItem('Bottom'),name:'Black cargo pants',kind:'Cargo pants',color:'Black' as const,formal:1};
 assert.ok(kinds.Bottom.includes('Cargo pants'));
 state.items.push(cargo);
 assert.ok(generate(state,'Casual','Streetwear',18,12,cargo.id).some(outfit=>outfit.ids.includes(cargo.id)));
});

test('oversized tees have their own type, participate in styling and retire Tank safely',()=>{
 const state=fixture();
 const oversized=normalizeGarmentType({...newItem('Top'),name:'Black oversized T-shirt',kind:'Oversized T-shirt',color:'Black',fit:'Regular'});
 assert.equal(oversized.fit,'Oversized');
 assert.ok(kinds.Top.includes('Oversized T-shirt'));assert.ok(!kinds.Top.includes('Tank'));
 const legacy=normalizeGarmentType({...newItem('Top'),name:'Legacy vest',kind:'Tank',imagePath:'old/photo.webp'});
 assert.equal(legacy.kind,'Other');assert.equal(legacy.imagePath,'old/photo.webp');assert.equal(legacy.name,'Legacy vest');
 const existing=normalizeGarmentType({...newItem('Top'),kind:'T-shirt',fit:'Oversized'});assert.equal(existing.kind,'Oversized T-shirt');
 state.items.push(oversized);assert.ok(generate(state,'Casual','Streetwear',18,12,oversized.id).some(outfit=>outfit.ids.includes(oversized.id)));
});

test('sweatshirts are distinct from sweaters and hoodies and can be styled in winter',()=>{
 const state=fixture();
 assert.ok(['Sweatshirt','Sweater','Hoodie'].every(kind=>kinds.Top.includes(kind)));
 const sweatshirt={...newItem('Top'),name:'Olive sweatshirt',kind:'Sweatshirt',color:'Olive' as const,warmth:3,formal:1};
 state.items.push(sweatshirt);
 assert.ok(generate(state,'Casual','Winter layering',-4,12,sweatshirt.id).some(outfit=>outfit.ids.includes(sweatshirt.id)&&outfit.ids.includes(state.items[5].id)));
});
