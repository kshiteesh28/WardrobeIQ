import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookCategories,recipes,recipeCoverage,recipeMatch} from '../src/lookbook.ts';
import {initialState,newItem,kinds,colors} from '../src/model.ts';
import {generate} from '../src/scoring.ts';
import {styles} from '../src/styles.ts';

test('312 valid outfit formulas, including 12 trench-coat looks, including layered winter outfits',()=>{
 assert.equal(recipes.length,312);
 assert.equal(new Set(recipes.map(r=>r.id)).size,312);
 assert.equal(new Set(recipes.map(r=>r.pieces.map(p=>p.label).join('|'))).size,312);
 assert.equal(new Set(recipes.map(r=>r.pieces.map(p=>[p.category,p.color,p.kind,p.sleeveLength].join(':')).join('|'))).size,312);
 const seen=new Set(recipes.slice(0,100).map(r=>r.pieces.filter(p=>p.category!=='Shoes').map(p=>[p.category,p.color,p.kind,p.sleeveLength].join(':')).join('|')));
 for(const r of recipes.slice(100)){const signature=r.pieces.filter(p=>p.category!=='Shoes').map(p=>[p.category,p.color,p.kind,p.sleeveLength].join(':')).join('|');assert.ok(!seen.has(signature),r.id);seen.add(signature)}
 for(const c of lookCategories)assert.equal(recipes.filter(r=>r.category===c).length,c==='Winter'?60:63);
 for(const r of recipes){assert.ok(styles.some(s=>s.name===r.style));assert.deepEqual(r.pieces.slice(0,3).map(p=>p.category),['Top','Bottom','Shoes']);for(const p of r.pieces){assert.ok(colors.includes(p.color));assert.ok(kinds[p.category].includes(p.kind))};if(r.category==='Winter'){assert.equal(r.pieces[3]?.category,'Outerwear');assert.equal(r.pieces[2].kind,'Boots')}}
});
test('recipe matching detects type and color, excludes unavailable pieces, and prefers the target combination',()=>{
 const recipe=recipes.find(r=>r.id==='recipe-date-01')!;
 const items=recipe.pieces.map(p=>({...newItem(p.category),name:p.label,kind:p.kind,sleeveLength:p.sleeveLength,color:p.color,fabric:p.fabric||'Cotton'}));
 assert.equal(recipeMatch(items,recipe),100);
 assert.ok(recipeCoverage(items,recipe).every(r=>r.item));
 const state={...initialState(),items:[...items,{...newItem('Top'),name:'Black tee',kind:'T-shirt',color:'Black' as const}]};
 const result=generate(state,'Date',recipe.style,18,12,undefined,recipe);
 assert.ok(result[0].ids.includes(items[0].id));assert.ok(result[0].reasons.includes('Outfit formula match: 100%'));
 items[1].available=false;assert.equal(recipeCoverage(items,recipe)[1].item,undefined);
});
test('selecting a layered party formula includes outerwear even in mild weather',()=>{
 const recipe=recipes.find(r=>r.id==='recipe-party-01')!;
 const items=recipe.pieces.map(p=>({...newItem(p.category),name:p.label,kind:p.kind,sleeveLength:p.sleeveLength,color:p.color}));
 const result=generate({...initialState(),items},'Party',recipe.style,18,12,undefined,recipe);
 assert.equal(result[0].ids.length,4);assert.ok(result[0].ids.includes(items[3].id));
});
