import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
test('stylist can layer two existing tops and show the wearing order',async({page,isMobile})=>{
 await page.goto('/');await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=50;canvas.height=50;const ctx=canvas.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,50,50);
  const photo=canvas.toDataURL('image/png');
  const common={fabric:'Cotton',fit:'Regular',warmth:1,formal:1,available:true,favorite:false,price:0,notes:'',created:'2026-12-27',photo,pattern:'Solid'};
  const items=[{...common,id:'black-tee',category:'Top',kind:'T-shirt',color:'Black',name:'Black T-shirt'},{...common,id:'polka-shirt',category:'Top',kind:'Shirt',color:'White',name:'White polka-dot shirt',pattern:'Polka dot'},{...common,id:'black-jeans',category:'Bottom',kind:'Jeans',color:'Black',name:'Black jeans',warmth:2},{...common,id:'white-shoes',category:'Shoes',kind:'Sneakers',color:'White',name:'White sneakers'}];
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('wardrobeiq-v1',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  const state={items,wear:[],inspiration:[],profile:{height:165,proportions:true,city:'Champaign, IL',dark:false,style:'Streetwear',temperature:20},feedback:{},saved:[]};
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put({state,revision:0,dirty:false},'local');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});db.close();
 });
 await page.reload();await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Stylist',exact:true}).click();
 await page.getByRole('combobox',{name:'Occasion',exact:true}).selectOption('Casual');
 await page.getByLabel('Aesthetic',{exact:true}).selectOption('Streetwear');
 await page.getByLabel('Temperature (°C)',{exact:true}).fill('20');
 await page.getByRole('combobox',{name:'Layering',exact:true}).selectOption('Layered');
 const first=page.locator('.outfit-card').first();
 await expect(first.getByAltText('Black T-shirt')).toBeVisible();await expect(first.getByAltText('White polka-dot shirt')).toBeVisible();await expect(first.getByAltText('Black jeans')).toBeVisible();
 await expect(first.getByText('Midlayer',{exact:true})).toBeVisible();await expect(first.getByText('White polka-dot shirt: Wear open over Black T-shirt')).toBeVisible();
 await page.getByRole('combobox',{name:'Layering',exact:true}).selectOption('Minimal layers');
 await expect(page.locator('.outfit-card').filter({has:page.getByAltText('Black T-shirt')}).filter({has:page.getByAltText('White polka-dot shirt')})).toHaveCount(0);
});
