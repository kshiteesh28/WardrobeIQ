import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
test('combined outfit board, automatic cutout and photo recapture checklist',async({page,isMobile})=>{
 await page.route('**/assets/cutout.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:`self.onmessage=()=>{const width=100,height=100,data=new Uint8ClampedArray(width*height*4);for(let y=10;y<90;y++)for(let x=15;x<85;x++){let i=(y*width+x)*4;data[i]=80;data[i+1]=100;data[i+2]=60;data[i+3]=255}self.postMessage({result:{width,height,data}})}`}));
 await page.goto('/');await expect(page.getByRole('heading',{name:'Your style, refined.'})).toBeVisible();
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=120;canvas.height=120;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,120,120);ctx.fillStyle='#666';ctx.fillRect(15,15,90,90);
  const common={fabric:'Cotton',fit:'Regular',warmth:2,formal:2,available:true,favorite:false,price:0,notes:'',created:'2026-12-27',pattern:'Solid'};
  const items=[{...common,id:'shirt',name:'Olive shirt',category:'Top',kind:'Shirt',color:'Olive',photo:canvas.toDataURL('image/png')},{...common,id:'pants',name:'Black jeans',category:'Bottom',kind:'Jeans',color:'Black'},{...common,id:'shoes',name:'White sneakers',category:'Shoes',kind:'Sneakers',color:'White'}];
  const state={items,wear:[],inspiration:[],profile:{height:165,proportions:true,city:'Champaign, IL',dark:false,style:'Smart casual',temperature:18},feedback:{},saved:[{ids:['shirt','pants','shoes'],style:'Smart casual',occasion:'Casual',score:90,reasons:[],missing:[],pieces:[{id:'shirt',role:'Base',wear:'Tuck in'},{id:'pants',role:'Bottom',wear:'Clean hem'},{id:'shoes',role:'Shoes',wear:'Keep clean'}]}]};
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('wardrobeiq-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put({state,revision:0,dirty:false},'local');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});db.close();
 });
 await page.reload();await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 if(isMobile)await page.locator('.mobile-nav').getByRole('button',{name:'More',exact:true}).click();
 await page.locator('.sidebar').getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByText('1 of 1 garment photos have reusable cutouts.')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Photos to review (1)'})).toBeVisible();
 await expect(page.getByText(/Low resolution — Use the camera/)).toBeVisible();
 await expect(page.getByRole('button',{name:'Replace photo'})).toBeVisible();
 await page.locator(isMobile?'.mobile-nav':'.sidebar').getByRole('button',{name:'Stylist',exact:true}).click();
 const card=page.locator('.outfit-card').filter({hasText:'Tuck in'}).last();
 await expect(card.getByRole('img',{name:'Outfit board: Olive shirt, Black jeans, White sneakers'})).toBeVisible();
 await expect(card.locator('canvas')).toHaveCount(1);await expect(card.getByText('Tuck in',{exact:true})).toBeVisible();
 await expect(card.locator('.garment-visual')).toHaveCount(0);
 // Rejecting an uncertain cutout keeps its source photo and garment available.
 if(isMobile)await page.locator('.mobile-nav').getByRole('button',{name:'More',exact:true}).click();
 await page.locator('.sidebar').getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByAltText('Olive shirt separated cutout')).toBeVisible();
 await page.getByRole('button',{name:'Use original',exact:true}).click();
 await expect(page.getByText('0 of 1 garment photos have reusable cutouts.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Use original',exact:true})).toHaveCount(0);
 await page.locator(isMobile?'.mobile-nav':'.sidebar').getByRole('button',{name:'Stylist',exact:true}).click();
 await expect(card.getByRole('img',{name:'Outfit board: Olive shirt, Black jeans, White sneakers'})).toBeVisible();
 await expect(card.getByText(/Original photos shown/)).toBeVisible();
});
