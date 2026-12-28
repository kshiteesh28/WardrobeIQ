import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,newItem,kinds,type Item,type Occasion} from '../src/model.ts';
import {buildLayerStacks,canLayer} from '../src/layering.ts';
import {generate,graph} from '../src/scoring.ts';
const garment=(category:Item['category'],kind:string,over:Partial<Item>={}):Item=>({...newItem(category),name:kind,kind,...over});
const tee=garment('Top','T-shirt',{name:'Black T-shirt',color:'Black',formal:1,warmth:1});
const polka=garment('Top','Shirt',{name:'White polka-dot shirt',color:'White',pattern:'Polka dot',formal:2,warmth:1});
const jeans=garment('Bottom','Jeans',{name:'Black jeans',color:'Black',formal:1,warmth:2});
const sneakers=garment('Shoes','Sneakers',{color:'White',formal:1,warmth:0});
const state=(...items:Item[])=>({...initialState(),items});
test('black tee, black jeans and open white polka-dot shirt work at mild temperatures',()=>{
 const s=state(tee,polka,jeans,sneakers);
 const outfits=generate(s,'Casual','Streetwear',20,12,polka.id,undefined,undefined,'Layered');
 const match=outfits.find(o=>o.ids.includes(tee.id)&&o.ids.includes(polka.id)&&o.ids.includes(jeans.id));
 assert.ok(match);assert.ok(!match.missing.length);
 assert.equal(match.pieces?.find(p=>p.id===tee.id)?.role,'Base');
 assert.equal(match.pieces?.find(p=>p.id===polka.id)?.role,'Midlayer');
 assert.match(match.pieces?.find(p=>p.id===polka.id)?.wear||'',/Wear open/);
 assert.ok(generate(s,'Casual','Streetwear',20).some(o=>o.ids.includes(tee.id)&&o.ids.includes(polka.id)));
 assert.ok(generate(s,'Casual','Streetwear',20,12,undefined,undefined,undefined,'Minimal layers').every(o=>!(o.ids.includes(tee.id)&&o.ids.includes(polka.id))));
 assert.ok(graph(s.items).find(i=>i.item.id===tee.id)?.matches.some(m=>m.item.id===polka.id));
});
test('additional menswear role patterns exist without recategorizing garments',()=>{
 const vest=garment('Top','Knit vest'),sweater=garment('Top','Sweater'),cardigan=garment('Outerwear','Cardigan'),overshirt=garment('Outerwear','Overshirt'),blazer=garment('Outerwear','Blazer'),polo=garment('Top','Polo'),rollneck=garment('Top','Turtleneck');
 for(const [base,layer] of [[polka,vest],[polka,sweater],[tee,cardigan],[tee,overshirt],[polo,overshirt],[rollneck,blazer]]){
  const look=generate(state(base,layer,jeans,sneakers),'Casual','Smart casual',18,12,layer.id,undefined,undefined,'Layered').find(o=>o.ids.includes(base.id)&&o.ids.includes(layer.id));
  assert.ok(look,base.kind+' + '+layer.kind);assert.equal(new Set(look.ids).size,look.ids.length);
 }
 assert.ok(generate(state(overshirt,jeans,sneakers),'Casual','Smart casual',18).some(o=>o.pieces?.find(p=>p.id===overshirt.id)?.role==='Base'));
 assert.ok(kinds.Top.includes('Knit vest'));assert.ok(kinds.Outerwear.includes('Overshirt'));assert.ok(kinds.Top.includes('Turtleneck'));
});
test('open shirt can sit under jacket, and hoodie under jacket; bad fit and bulky hot layers rejected',()=>{
 const coat=garment('Outerwear','Coat',{warmth:4}), jacket=garment('Outerwear','Jacket',{warmth:3}),hoodie=garment('Top','Hoodie',{warmth:3}),slim=garment('Top','Shirt',{fit:'Slim'}),big=garment('Top','Oversized T-shirt',{fit:'Oversized'});
 const stacks=buildLayerStacks([tee,polka,hoodie],[jacket,coat],'Casual',10,'Layered');
 assert.ok(stacks.some(s=>s.base.id===tee.id&&s.mid?.id===polka.id&&s.outer?.id===jacket.id));
 assert.ok(stacks.some(s=>s.base.id===hoodie.id&&s.outer?.id===jacket.id));
 assert.ok(!canLayer(big,slim,'Casual',20,'mid'));
 assert.ok(!canLayer(tee,coat,'Casual',30,'outer'));
 assert.ok(!canLayer(hoodie,garment('Outerwear','Blazer'),'Formal',15,'outer'));
 assert.ok(!buildLayerStacks([tee,{...polka,available:false}],[],'Casual',20,'Layered').some(s=>s.mid?.id===polka.id));
});

test('both shirt sleeve types retain open-shirt and knit layering roles',()=>{
 for(const kind of ['Full-sleeve shirt','Half-sleeve shirt']){
  const shirt=garment('Top',kind,{pattern:'Polka dot',color:'White'});
  const look=generate(state(tee,shirt,jeans,sneakers),'Casual','Streetwear',20,12,shirt.id,undefined,undefined,'Layered');
  assert.ok(look.some(o=>o.ids.includes(tee.id)&&o.ids.includes(shirt.id)));
  assert.ok(canLayer(shirt,garment('Top','Knit vest'),'Casual',20,'mid'));
 }
});
