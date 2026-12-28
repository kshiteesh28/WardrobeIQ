import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analysisVersion,initialState,newItem,kinds,normalizeGarmentType,matchesKind,type Item,type VisualAnalysis} from '../src/model.ts';
import {colorHarmony,patternHarmony,textureHarmony,learnTaste,itemTaste,referenceSimilarity,fashionScore,visualPair} from '../src/fashion.ts';
import {applyVisualAnalysis,resolveVisualAnalysis,shirtSleevePrompts,resolveShirtSleeve} from '../src/visualAnalysis.ts';
import {generate} from '../src/scoring.ts';
test('v2 weighted ranking and nuanced style compatibility',()=>{
 const top={...newItem('Top'),color:'Olive' as const,pattern:'Graphic',fabric:'Cotton'};
 const plain={...newItem('Bottom'),color:'Cream' as const,pattern:'Solid',fabric:'Linen'};
 const competing={...plain,pattern:'Abstract'};
 assert.ok(colorHarmony(top,plain)>=90);assert.ok(patternHarmony(top,plain)>patternHarmony(top,competing));assert.ok(textureHarmony(top,plain)>80);
 assert.equal(fashionScore([100,100,100,100,100,100,100,100,100,100]),100);
 assert.equal(fashionScore([0,100,100,100,100,100,100,100,100,100]),80);
});
test('photo enrichment preserves identity, corrected labels, photo, and concurrent edits',()=>{
 const original:Item={...newItem('Top'),name:'White shirt',kind:'Shirt',color:'White',photo:'data:image/png;base64,abc',imagePath:'uid/garments/original.png',notes:'keep',favorite:true};
 const analysis:VisualAnalysis={version:analysisVersion,neckline:'collared',texture:'smooth'};
 const current={...original,notes:'updated while scan runs'};
 const result=applyVisualAnalysis(current,original,analysis);
 assert.deepEqual(result,normalizeGarmentType({...current,analysis}));
 assert.equal(applyVisualAnalysis({...current,photo:'new'},original,analysis).analysis,undefined);
 assert.equal(applyVisualAnalysis({...current,kind:'Polo'},original,analysis).analysis,undefined);
});
test('uncertain visual traits remain unknown',()=>{
 const votes=[{label:'short sleeves',score:.32},{label:'long sleeves',score:.31}];
 assert.equal(resolveVisualAnalysis('Top',votes).sleeve,undefined);
 assert.equal(resolveVisualAnalysis('Top',[{label:'short sleeves',score:.9},{label:'long sleeves',score:.1}]).sleeve,'short');
});
test('semantic reference and type-aware pairs favor balanced looks',()=>{
 const a={...newItem('Top'),analysis:{version:2,traits:{statement:1}}};
 const b={...newItem('Bottom'),analysis:{version:2,traits:{minimal:1}}};
 const c={...newItem('Bottom'),analysis:{version:2,traits:{statement:1}}};
 assert.ok(visualPair(a,b)>visualPair(a,c));
 const ref={id:'ref',title:'minimal',style:'Minimalist',colors:['Navy' as const],notes:'',analysis:{version:2,traits:{minimal:1}}};
 assert.ok(referenceSimilarity([b],ref)>referenceSimilarity([c],ref));
});
test('item feedback generalizes to similar garments without changing original state',()=>{
 const state=initialState(),a={...newItem('Top'),color:'Olive' as const,kind:'Sweatshirt'},b={...newItem('Top'),color:'Sage' as const,kind:'Sweatshirt'};
 const taste=learnTaste(state,[a],'Campus',1);
 assert.equal(state.taste,undefined);
 assert.ok(itemTaste({...state,taste},a)>0);assert.ok(itemTaste({...state,taste},b)>0);
});
test('winter layering selects distinct midlayer and useful accessories and gives breakdown',()=>{
 const make=(category:Item['category'],props:Partial<Item>)=>({...newItem(category),...props});
 const tee=make('Top',{kind:'Thermal top',warmth:2,color:'Cream'}),mid=make('Top',{kind:'Sweatshirt',warmth:3,color:'Cream'}),pants=make('Bottom',{kind:'Jeans',warmth:3,color:'Navy'}),boot=make('Shoes',{kind:'Boots',color:'Brown',formal:2}),coat=make('Outerwear',{kind:'Coat',warmth:4,color:'Brown'}),scarf=make('Accessory',{kind:'Scarf',color:'Brown',formal:2});
 const state={...initialState(),items:[tee,mid,pants,boot,coat,scarf]};
 const [look]=generate(state,'Outdoor','Winter layering',-6,12,tee.id);
 assert.ok(look.ids.includes(mid.id));assert.ok(look.ids.includes(coat.id));assert.ok(look.ids.includes(scarf.id));assert.equal(look.ids.length,new Set(look.ids).size);assert.ok(look.breakdown?.Silhouette!==undefined);
});
test('strict dress code cannot receive an excellent score despite coordinated colors',()=>{
 const items=[newItem('Top'),newItem('Bottom'),newItem('Shoes')].map(i=>({...i,formal:0}));
 const [look]=generate({...initialState(),items},'Formal','Modern formal',18);
 assert.ok(look.score<=65);assert.ok(look.missing.includes('Dress-code appropriate pieces'));
});

test('cloud-only stored photo can be enriched after download without stale-path writes',()=>{
 const original={...newItem('Top'),name:'White shirt',kind:'Shirt',imagePath:'uid/garments/old.png'};
 const photo='data:image/png;base64,old';
 const analysis={version:analysisVersion,texture:'smooth'};
 assert.deepEqual(applyVisualAnalysis(original,original,analysis,photo),normalizeGarmentType({...original,photo,analysis}));
 assert.deepEqual(applyVisualAnalysis({...original,photo},original,analysis,photo),normalizeGarmentType({...original,photo,analysis}));
 const replacement={...original,photo:'new photo',imagePath:'uid/garments/new.png'};
 assert.equal(applyVisualAnalysis(replacement,original,analysis,photo),replacement);
});

test('shirt sleeve classification abstains on uncertainty and safely enriches existing shirts',()=>{
 const [long,short,unknown]=shirtSleevePrompts;
 assert.equal(resolveShirtSleeve([{label:long,score:.84},{label:short,score:.1},{label:unknown,score:.06}]),'long');
 assert.equal(resolveShirtSleeve([{label:long,score:.1},{label:short,score:.8},{label:unknown,score:.1}]),'short');
 assert.equal(resolveShirtSleeve([{label:long,score:.51},{label:short,score:.46}]),undefined);
 const shirt={...newItem('Top'),kind:'Shirt',name:'White polka shirt',photo:'stored-photo',pattern:'Polka dot',favorite:true};
 const full=applyVisualAnalysis(shirt,shirt,{version:analysisVersion,shirtSleeveChecked:true,sleeve:'long'});
 assert.equal(full.kind,'Shirt');assert.equal(full.sleeveLength,'Full sleeve');assert.equal(full.name,shirt.name);assert.equal(full.photo,shirt.photo);assert.equal(full.pattern,shirt.pattern);assert.equal(full.favorite,true);
 assert.equal(normalizeGarmentType({...shirt,analysis:{version:analysisVersion,shirtSleeveChecked:true,sleeve:'short'}}).sleeveLength,'Half sleeve');
 assert.equal(normalizeGarmentType({...shirt,analysis:{version:analysisVersion,shirtSleeveChecked:true}}).kind,'Shirt');
 assert.equal(normalizeGarmentType({...full,analysis:{version:analysisVersion,shirtSleeveChecked:true,sleeve:'short'}}).sleeveLength,'Full sleeve');
 assert.ok(!kinds.Top.includes('Full-sleeve shirt')&&!kinds.Top.includes('Half-sleeve shirt'));
 assert.ok(matchesKind(full.kind,'Shirt'));assert.ok(!matchesKind(full.kind,'Half-sleeve shirt'));
});
