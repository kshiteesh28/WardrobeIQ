import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newItem,normalizeGarmentType,normalizeWardrobeTypes,initialState,kinds,sleeveOf,dressCodeOf,formalityScore,analysisVersion,type Item} from '../src/model.ts';
import {shirtRolePrompts,shirtConstructionPrompts,resolveShirtRole} from '../src/shirtRecognition.ts';
import {applyVisualAnalysis} from '../src/visualAnalysis.ts';
import {canLayer} from '../src/layering.ts';
import {findRecipe,pieceMatch} from '../src/lookbook.ts';
const garment=(category:Item['category'],kind:string,attrs:Partial<Item>={}):Item=>({...newItem(category),kind,name:kind,...attrs});
const full=garment('Top','Full-sleeve shirt',{name:'Cream shirt',color:'Cream',imagePath:'original.webp',formal:2,pattern:'Solid'});
const half=garment('Top','Half-sleeve shirt',{name:'Navy printed shirt',pattern:'Printed',formal:3});
test('old shirt types migrate into independent sleeve and dress-code fields, preserving records',()=>{
 assert.ok(kinds.Top.includes('Shirt')&&!kinds.Top.includes('Full-sleeve shirt')&&!kinds.Top.includes('Half-sleeve shirt'));
 const fixed=normalizeWardrobeTypes({...initialState(),items:[full,half]});
 assert.deepEqual(fixed.items[0],{...full,kind:'Shirt',sleeveLength:'Full sleeve',dressCode:'Formal',dressCodeSource:'auto'});
 assert.deepEqual(fixed.items[1],{...half,kind:'Shirt',sleeveLength:'Half sleeve',dressCode:'Non-formal',dressCodeSource:'auto'});
 assert.equal(normalizeWardrobeTypes(fixed),fixed);
 assert.equal(formalityScore(fixed.items[0]),3);assert.equal(formalityScore(fixed.items[1]),2);
});
test('overshirt requires positive agreement of two distinct construction checks',()=>{
 const vote=(labels:readonly string[],a:number,b:number,c:number)=>labels.map((label,i)=>({label,score:[a,b,c][i]}));
 const normal=vote(shirtRolePrompts,.86,.08,.06),outer=vote(shirtRolePrompts,.1,.84,.06);
 const light=vote(shirtConstructionPrompts,.85,.1,.05),heavy=vote(shirtConstructionPrompts,.09,.87,.04),uncertain=vote(shirtConstructionPrompts,.43,.47,.1);
 assert.equal(resolveShirtRole(normal,light),'shirt');
 assert.equal(resolveShirtRole(outer,heavy),'overshirt');
 assert.notEqual(resolveShirtRole(outer,light),'overshirt');
 assert.notEqual(resolveShirtRole(outer,uncertain),'overshirt');
 assert.equal(resolveShirtRole(normal,heavy),undefined);
});
test('existing misclassified overshirt is corrected only with positive saved-photo evidence',()=>{
 const original=garment('Outerwear','Overshirt',{name:'Charcoal overshirt',imagePath:'kept.webp',color:'Charcoal',favorite:true});
 const analysis={version:analysisVersion,shirtRoleChecked:true,shirtRole:'shirt' as const,shirtSleeveChecked:true,sleeve:'long'};
 const fixed=applyVisualAnalysis(original,original,analysis,'photo');
 assert.equal(fixed.category,'Top');assert.equal(fixed.kind,'Shirt');assert.equal(fixed.sleeveLength,'Full sleeve');assert.equal(fixed.imagePath,original.imagePath);assert.equal(fixed.favorite,true);
 assert.equal(applyVisualAnalysis(original,original,{version:analysisVersion,shirtRoleChecked:true}).kind,'Overshirt');
 assert.equal(applyVisualAnalysis({...original,kind:'Coat'},original,analysis).kind,'Coat');
});
test('formal/non-formal is garment-aware and manual choice overrides auto without losing numeric score',()=>{
 const formal=normalizeGarmentType(full);
 for(const item of [half,garment('Top','T-shirt',{formal:4}),garment('Top','Polo',{formal:3}),garment('Bottom','Cargo pants',{formal:3}),garment('Top','Shirt',{pattern:'Graphic',formal:3,sleeveLength:'Full sleeve'})])assert.equal(dressCodeOf(item),'Non-formal');
 assert.equal(dressCodeOf(garment('Bottom','Trousers')),'Formal');
 assert.equal(dressCodeOf(garment('Shoes','Dress shoes')),'Formal');
 const manual=normalizeGarmentType({...formal,dressCode:'Non-formal',dressCodeSource:'manual'});
 assert.equal(manual.dressCode,'Non-formal');assert.equal(manual.formal,full.formal);
});
test('new canonical shirt sleeve field maintains layering and recipe matching',()=>{
 const shirt=normalizeGarmentType(full),short=normalizeGarmentType(half),sweatshirt=garment('Top','Sweatshirt');
 assert.equal(sleeveOf(shirt),'Full sleeve');assert.ok(canLayer(shirt,sweatshirt,'Casual',18,'mid'));assert.equal(canLayer(short,sweatshirt,'Casual',18,'mid'),false);
 const p=findRecipe('recipe-trench-05')!.pieces[0];
 assert.equal(p.kind,'Shirt');assert.equal(p.sleeveLength,'Full sleeve');
 const same={...shirt,color:p.color};assert.ok(pieceMatch(same,p)>pieceMatch({...same,sleeveLength:'Half sleeve'},p));
});
