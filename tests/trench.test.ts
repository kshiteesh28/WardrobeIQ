import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,kinds,newItem,normalizeGarmentType,normalizeWardrobeTypes,type Item} from '../src/model.ts';
import {generate} from '../src/scoring.ts';
import {upperIdentity} from '../src/diversity.ts';
import {weatherEligibleStack,winterShell,weatherEligibleItem,estimateTrenchWarmth} from '../src/climate.ts';
import {canLayer,buildLayerStacks} from '../src/layering.ts';
import {recipes,recipeCoverage} from '../src/lookbook.ts';
const garment=(category:Item['category'],kind:string,attrs:Partial<Item>={}):Item=>({...newItem(category),kind,name:kind,...attrs});
const old=garment('Outerwear','Coat',{name:'Charcoal trench coat',color:'Charcoal',warmth:2,fabric:'Wool',imagePath:'existing/photo.webp',formal:3});
const trench=normalizeGarmentType(old);
const shirt=garment('Top','Full-sleeve shirt',{color:'Caramel',formal:3,warmth:2});
const knit=garment('Top','Sweater',{color:'Cream',warmth:3});
const tee=garment('Top','T-shirt',{color:'Black',warmth:1,formal:1});
const jeans=garment('Bottom','Jeans',{color:'Black'});
const chinos=garment('Bottom','Chinos',{color:'Cream',formal:3});
const shorts=garment('Bottom','Shorts');
const cargos=garment('Bottom','Cargo pants');
const joggers=garment('Bottom','Joggers');
const sneakers=garment('Shoes','Sneakers',{color:'Black'});
const shoes=garment('Shoes','Dress shoes',{color:'Brown',formal:4});
const sandals=garment('Shoes','Sandals');
const coat=garment('Outerwear','Coat',{warmth:4});
const blazer=garment('Outerwear','Blazer',{formal:4});
const state={...initialState(),items:[trench,shirt,knit,tee,jeans,chinos,shorts,cargos,joggers,sneakers,shoes,sandals,coat,blazer]};
test('legacy named trench type changes only kind, is idempotent, preserves photo and warmth',()=>{
 assert.ok(kinds.Outerwear.includes('Trench coat'));assert.deepEqual(trench,{...old,kind:'Trench coat',dressCode:'Formal',dressCodeSource:'auto'});
 assert.equal(normalizeGarmentType(trench),trench);
 const s={...state,items:[old,coat]};const fixed=normalizeWardrobeTypes(s);
 assert.deepEqual(fixed.items,[trench,normalizeGarmentType(coat)]);assert.equal(normalizeWardrobeTypes(fixed),fixed);
});
test('trench outfits favor real long bottoms, varied bases and detailed wear instructions',()=>{
 const outfits=generate(state,'Smart casual','Smart casual',18,12,trench.id);
 assert.ok(outfits.length>=2);
 assert.ok(outfits.every(o=>o.pieces?.some(p=>p.id===trench.id&&p.role==='Outer layer'&&p.wear?.includes('natural waist'))));
 assert.ok(outfits.every(o=>[shorts,joggers,cargos,sandals].every(i=>!o.ids.includes(i.id))));
 assert.ok(new Set(outfits.map(o=>o.pieces?.find(p=>p.role==='Base')?.id)).size>=2);
 assert.equal(new Set(outfits.map(o=>upperIdentity(o,new Map(state.items.map(i=>[i.id,i]))))).size,outfits.length);
 assert.ok(generate(state,'Casual','Minimalist',18,12,trench.id).length);
 assert.deepEqual(generate(state,'Gym','Athleisure',18,12,trench.id),[]);
});
test('light trench cannot substitute for a winter coat; temperature bounds and layering checked',()=>{
 for(const temp of [-18,-1,4,23,30])assert.deepEqual(generate(state,'Casual','Minimalist',temp,12,trench.id),[]);
 assert.ok(generate(state,'Casual','Winter layering',-1).every(o=>!o.ids.includes(trench.id)&&o.ids.includes(coat.id)));
 assert.equal(weatherEligibleStack({base:tee,outer:trench},6),false);
 assert.equal(weatherEligibleStack({base:knit,outer:trench},6),true);
 assert.ok(canLayer(shirt,blazer,'Business',15,'mid'));
 assert.ok(buildLayerStacks([shirt],[trench,blazer],'Business',15,'Layered',trench.id).some(s=>s.mid?.id===blazer.id&&s.outer?.id===trench.id));
 assert.equal(canLayer(coat,trench,'Casual',18,'outer'),false);
});
test('12 charcoal trench formulas match and recreate using actual trench rather than generic coat',()=>{
 const looks=recipes.filter(r=>r.id.startsWith('recipe-trench-'));assert.equal(looks.length,12);
 const recipe=looks.find(r=>r.title.includes('caramel'))!;
 assert.ok(recipeCoverage(state.items,recipe).every(x=>x.item));
 const outfits=generate(state,recipe.occasion,recipe.style,18,12,undefined,recipe);
 assert.ok(outfits.length&&outfits.every(o=>o.ids.includes(trench.id)));
 assert.deepEqual(generate({...state,items:state.items.filter(i=>i.id!==trench.id)},recipe.occasion,recipe.style,18,12,undefined,recipe),[]);
});


test('insulated trench receives the same cold-weather eligibility as a winter coat',()=>{
 const warm={...trench,warmth:4};
 const thermal=garment('Top','Thermal top',{warmth:3});
 const thermalPants=garment('Bottom','Thermal pants',{warmth:3});
 const boots=garment('Shoes','Boots',{warmth:3,color:'Black'});
 const winter={...state,items:state.items.map(i=>i.id===trench.id?warm:i).concat(thermal,thermalPants,boots)};
 for(const temp of [-1,-10,-18]){
  assert.equal(winterShell(warm,temp),true);assert.equal(weatherEligibleItem(warm,temp),true);
  const outfits=generate(winter,'Smart casual','Winter layering',temp,12,warm.id);
  assert.ok(outfits.length,'No outfits at '+temp);
  assert.ok(outfits.every(o=>o.ids.includes(warm.id)&&o.ids.includes(thermal.id)&&o.ids.includes(thermalPants.id)&&o.pieces?.find(p=>p.id===warm.id)?.wear?.includes('Fasten the coat outdoors')));
  if(temp<=-10)assert.ok(outfits.every(o=>o.ids.includes(boots.id)));
 }
 assert.equal(winterShell({...warm,warmth:3},-10),false);
 assert.equal(weatherEligibleItem(warm,23),false);
 assert.equal(estimateTrenchWarmth('bulky','Wool'),3);
 assert.equal(estimateTrenchWarmth('light','Wool'),2);
});
test('without winter boots, indoor-only trench styling never passes the outdoor gate',()=>{
 const warm={...trench,warmth:4},thermal=garment('Top','Thermal top',{warmth:3});
 const withoutBoots={...state,items:state.items.map(i=>i.id===trench.id?warm:i).concat(thermal)};
 assert.deepEqual(generate(withoutBoots,'Smart casual','Winter layering',-12,12,warm.id),[]);
 const looks=generate(withoutBoots,'Smart casual','Winter layering',-12,12,warm.id,undefined,undefined,'Auto',false,true);
 assert.ok(looks.length);
 assert.ok(looks.every(o=>o.ids.includes(warm.id)&&o.missing.includes('Insulated winter footwear for outdoor wear')&&o.reasons.some(r=>r.includes('Indoor styling only'))&&!o.ids.includes(shorts.id)));
});
