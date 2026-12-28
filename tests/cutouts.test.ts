import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boardLayout,boardPieces,cutoutCurrent,cutoutImage,cutoutVersion,inspectCutout,needsCutout,photoReview,preserveForegroundColors,refineMatte,confirmedClothingCleanup,retainAuditedCutout} from '../src/cutoutCore.ts';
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


test('dark footwear keeps original RGB and fully opaque foreground despite translucent model mask',()=>{
 const source=new Uint8ClampedArray([
  12,20,28,255, 26,19,14,255, 42,32,23,255, 235,235,235,255,
 ]);
 const matte=new Uint8ClampedArray([
  180,180,180,145, 210,210,210,177, 200,200,200,255, 1,1,1,0,
 ]);
 const corrected=preserveForegroundColors(source,matte,4,1);
 assert.deepEqual([...corrected],[12,20,28,255,26,19,14,255,42,32,23,255,235,235,235,0]);
 assert.equal(source[3],255);assert.equal(matte[3],145);
});
test('legacy footwear is automatically rebuilt while existing clothing remains visible during selective audit',()=>{
 const previous={version:1,status:'ready' as const,issues:[],photo:'old-cutout',sourcePath:'user/garments/a'};
 const shoe:Item={...newItem('Shoes'),photo:'original',imagePath:'user/garments/a',cutout:previous};
 assert.equal(cutoutImage(shoe),undefined);assert.equal(needsCutout(shoe),true);
 assert.equal(needsCutout({...shoe,category:'Top'}),true);assert.equal(cutoutImage({...shoe,category:'Top'}),'old-cutout');
 assert.equal(cutoutCurrent(shoe),true);
 const fixed={...shoe,cutout:{...previous,version:cutoutVersion,photo:'fixed'}};
 assert.equal(needsCutout(fixed),false);assert.equal(cutoutImage(fixed),'fixed');
});

function fixture(w:number,h:number){
 const source=new Uint8ClampedArray(w*h*4),first=new Uint8ClampedArray(w*h*4),second=new Uint8ClampedArray(w*h*4);
 function paint(x0:number,y0:number,x1:number,y1:number,color:number,alpha1:number,alpha2:number){
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*w+x)*4;source.set([color,color,color,255],i);first[i+3]=alpha1;second[i+3]=alpha2}
 }
 paint(0,0,w,h,235,0,0);
 return {source,first,second,paint};
}
test('shoe recovery restores soles, keeps both shoes, original colors and the real gap',()=>{
 const w=100,h=100,{source,first,second,paint}=fixture(w,h);
 paint(12,25,43,53,25,220,230);paint(57,25,88,53,35,215,245);
 // original model strips the sole and most of one toe, second confirms it.
 paint(12,53,43,62,22,70,205);paint(57,53,88,62,30,82,185);
 paint(15,23,28,25,20,80,90);
 const result=refineMatte(source,first,second,w,h,true);
 const px=(x:number,y:number)=>result.matte[(y*w+x)*4+3];
 assert.equal(px(22,58),255);assert.equal(px(70,60),255);assert.equal(px(50,45),0);
 assert.equal(px(21,23),255);assert.ok(result.added>500);
 const corrected=preserveForegroundColors(source,result.matte,w,h);
 assert.deepEqual([...corrected.slice((58*w+22)*4,(58*w+22)*4+4)],[22,22,22,255]);
});
test('clothing audit removes only substantial disputed background, keeps clean garments unchanged',()=>{
 const w=100,h=100,{source,first,second,paint}=fixture(w,h);
 paint(20,15,80,85,50,245,240);
 const good=refineMatte(source,first,second,w,h,false);
 assert.equal(good.removed,0);assert.equal(confirmedClothingCleanup(good),false);
 // a connected blob of floor with uncertain first prediction and strong second rejection
 paint(80,45,87,65,235,175,15);
 // a real light garment motif must survive even if it matches the floor
 paint(40,40,55,52,235,240,230);
 const repaired=refineMatte(source,first,second,w,h,false);
 assert.equal(repaired.removed,140);assert.equal(repaired.removedBackground,140);
 assert.equal(confirmedClothingCleanup(repaired),true);
 assert.equal(repaired.matte[(45*w+45)*4+3],255);
 assert.equal(repaired.matte[(55*w+85)*4+3],0);
});
test('large ambiguous garment changes are not accepted as selective cleanup',()=>{
 const w=100,h=100,{source,first,second,paint}=fixture(w,h);
 paint(20,20,80,80,50,240,240);paint(80,20,99,80,235,160,20);
 const result=refineMatte(source,first,second,w,h,false);
 assert.ok(result.removed/result.baseline>.2);assert.equal(confirmedClothingCleanup(result),false);
});

test('clean older shirts and coats keep previous PNG and cloud object, uncertain ones are only flagged',()=>{
 const old={version:2,status:'ready' as const,issues:[],photo:'original-perfect-PNG',imagePath:'user/cutouts/coat.png',sourcePath:'user/garments/coat.webp'};
 const kept=retainAuditedCutout(old,false);
 assert.equal(kept.photo,old.photo);assert.equal(kept.imagePath,old.imagePath);assert.equal(kept.sourcePath,old.sourcePath);assert.deepEqual(kept.issues,[]);
 assert.equal(kept.version,cutoutVersion);
 const uncertain=retainAuditedCutout(old,true);
 assert.equal(uncertain.photo,old.photo);assert.ok(uncertain.issues.includes('Cutout needs visual review'));
 assert.equal(needsCutout({...newItem('Outerwear'),photo:'original',imagePath:old.sourcePath,cutout:kept}),false);
});
