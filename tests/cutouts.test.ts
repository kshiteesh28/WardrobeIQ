import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boardLayout,boardPieces,cutoutCurrent,cutoutImage,cutoutVersion,inspectCutout,needsCutout,photoReview} from '../src/cutoutCore.ts';
import {newItem,type Item,type OutfitPiece} from '../src/model.ts';
function mask(width:number,height:number,x0:number,y0:number,x1:number,y1:number){
 const data=new Uint8ClampedArray(width*height*4);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)data[(y*width+x)*4+3]=255;return data;
}
test('valid centered cutout has usable crop and does not flag an adequately sized photo',()=>{
 const result=inspectCutout(mask(400,400,60,45,340,355),400,400);
 assert.equal(result.usable,true);assert.deepEqual(result.issues,[]);assert.deepEqual(result.bounds,{x:60,y:45,width:280,height:310});
});
test('photo review checks tiny garment, low-resolution, touching frame and failed matte',()=>{
 assert.ok(inspectCutout(mask(400,400,155,155,245,245),400,400).issues.includes('Garment too small in frame'));
 assert.ok(inspectCutout(mask(400,400,0,0,380,350),400,400).issues.includes('Garment touches photo edge'));
 assert.ok(inspectCutout(mask(400,400,60,60,340,340),400,400,200,250).issues.includes('Low resolution'));
 const failed=inspectCutout(mask(400,400,0,0,400,400),400,400);assert.equal(failed.usable,false);assert.ok(failed.issues.includes('Background difficult to separate'));
 assert.equal(inspectCutout(mask(20,20,0,0,0,0),20,20).usable,false);
});
test('cutout is reused only for current source and missing or failed images are handled separately',()=>{
 const item:Item={...newItem(),photo:'original',imagePath:'user/garments/a',cutout:{version:cutoutVersion,status:'ready',sourcePath:'user/garments/a',photo:'transparent',issues:[]}};
 assert.equal(cutoutImage(item),'transparent');assert.equal(needsCutout(item),false);
 const changed={...item,imagePath:'user/garments/b'};assert.equal(cutoutCurrent(changed),false);assert.equal(cutoutImage(changed),undefined);assert.equal(needsCutout(changed),true);
 const review:Item={...item,cutout:{version:cutoutVersion,status:'review',issues:['Background difficult to separate']}};
 assert.equal(needsCutout(review),false);assert.deepEqual(photoReview(review),['Background difficult to separate']);
 assert.equal(needsCutout({...item,cutout:{...item.cutout!,photo:undefined}}),true);
});
test('outfit board layers outerwear behind base, includes shoes and accessories, hides thermals, and fits canvas',()=>{
 const items=[{...newItem('Top'),id:'base'},{...newItem('Top'),id:'mid',kind:'Sweatshirt'},{...newItem('Outerwear'),id:'coat'},{...newItem('Bottom'),id:'pants'},{...newItem('Shoes'),id:'shoes'},{...newItem('Accessory'),id:'watch'},{...newItem('Top'),id:'thermal',kind:'Thermal top'}];
 const roles:OutfitPiece['role'][]=['Base','Midlayer','Outer layer','Bottom','Shoes','Accessory','Thermal top'];
 const pieces=boardPieces(items,items.map((item,i)=>({id:item.id,role:roles[i]})));
 assert.equal(pieces.length,6);const layout=boardLayout(pieces);
 assert.deepEqual(layout.slots.map(p=>p.item.id),['coat','mid','base','pants','shoes','watch']);
 for(const p of layout.slots){assert.ok(p.x>=0&&p.y>=0&&p.x+p.width<=layout.width&&p.y+p.height<=layout.height)}
});
