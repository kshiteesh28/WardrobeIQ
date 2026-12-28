import {test,expect} from '@playwright/test';
test.use({serviceWorkers:'block'});
async function openSettings(page:import('@playwright/test').Page,isMobile:boolean){
 if(isMobile)await page.locator('.mobile-nav').getByRole('button',{name:'More',exact:true}).click();
 await page.locator('.sidebar').getByRole('button',{name:'Settings',exact:true}).click();
}
const image={name:'printed-shirt.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="white"/><rect x="40" y="40" width="120" height="120" fill="#77764a"/><rect x="112" y="40" width="48" height="120" fill="#722e40"/></svg>')};
test('capture automatically saves a recognized patterned garment and its photo',async({page,isMobile})=>{
 await page.route('**/assets/vision.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({result:{category:"Top",kind:"Shirt",pattern:"Graphic",fabric:"Cotton",warmth:2,formal:2,recognition:"vision"}})'}));
 await page.goto('/');
 await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.getByRole('button',{name:'Add garment',exact:true}).first().click();
 const dialog=page.getByRole('dialog');await expect(dialog.getByRole('textbox')).toHaveCount(0);
 await dialog.locator('input[type=file]').nth(1).setInputFiles(image);
 await expect(page.getByRole('heading',{name:'My wardrobe'})).toBeVisible();
 const card=page.locator('.item-card').filter({hasText:'Olive graphic shirt'});
 await expect(card.getByAltText('Olive graphic shirt')).toBeVisible();
 await expect(card.getByText('Shirt · Olive · Graphic')).toBeVisible();
 await expect(card.locator('.detected-swatches i')).toHaveCount(2);
 await card.getByRole('button',{name:'Select Olive graphic shirt for styling'}).click();
 await expect(page.getByRole('heading',{name:'Personal stylist'})).toBeVisible();
 await page.reload();
 await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 await expect(page.getByAltText('Olive graphic shirt')).toBeVisible();
});
test('unavailable model still saves photo and permits retry without form entry',async({page})=>{
 await page.route('**/assets/vision.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({error:"offline"})'}));
 await page.goto('/');await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.getByRole('button',{name:'Add garment',exact:true}).first().click();
 await page.getByRole('dialog').locator('input[type=file]').nth(1).setInputFiles(image);
 await expect(page.getByRole('heading',{name:'My wardrobe'})).toBeVisible();
 const card=page.locator('.item-card').filter({hasText:'Olive garment'});
 await expect(card.getByAltText('Olive garment')).toBeVisible();
 await expect(card.getByText('Type uncertain')).toBeVisible();
 await expect(card.getByRole('button',{name:'Retry recognition'})).toBeVisible();
});

test('plain shirt is saved without Graphic tag even if the worker incorrectly predicts Graphic',async({page})=>{
 await page.route('**/assets/vision.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({result:{category:"Top",kind:"Shirt",pattern:"Graphic",fabric:"Cotton",warmth:2,formal:2,recognition:"vision"}})'}));
 await page.goto('/');await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.getByRole('button',{name:'Add garment',exact:true}).first().click();
 await page.getByRole('dialog').locator('input[type=file]').nth(1).setInputFiles({name:'plain-shirt.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="white"/><rect x="40" y="40" width="120" height="120" fill="#77764a"/></svg>')});
 await expect(page.getByRole('heading',{name:'My wardrobe'})).toBeVisible();
 await expect(page.getByAltText('Olive shirt',{exact:true})).toBeVisible();
 await expect(page.getByText('Olive graphic shirt',{exact:true})).toHaveCount(0);
});

test('saved photo analysis rechecks previously mislabelled shirts without a separate control',async({page,isMobile})=>{
 await page.route('**/assets/vision.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({result:{analysis:{version:2,shirtSleeveChecked:true,sleeve:"long",texture:"smooth"}}})'}));
 await page.goto('/');await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.evaluate(async()=>{
  const photo=document.createElement('canvas');photo.width=96;photo.height=96;const ctx=photo.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,96,96);ctx.fillStyle='#77764a';ctx.fillRect(19,19,58,58);
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('wardrobeiq-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const stored=await new Promise<any>((resolve,reject)=>{const r=db.transaction('profiles').objectStore('profiles').get('local');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const original={id:'legacy-plain-shirt',name:'Olive graphic shirt',category:'Top',kind:'Shirt',color:'Olive',pattern:'Graphic',fabric:'Cotton',fit:'Regular',warmth:2,formal:2,available:true,favorite:true,price:17,notes:'Keep this note',created:'2026-12-27',recognition:'vision',photo:photo.toDataURL('image/png')};
  const state=stored?.state||{items:[],wear:[],inspiration:[],profile:{height:165,proportions:true,city:'Champaign, IL',dark:false,style:'Smart casual',temperature:18},feedback:{},saved:[]};
  state.items.push(original);await new Promise<void>((resolve,reject)=>{const tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put({state,revision:0,dirty:false},'local');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});db.close();
 });
 await page.reload();await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 const originalPhoto=await page.getByAltText('Olive graphic shirt',{exact:true}).getAttribute('src');
 await expect(page.getByText('Recheck shirts previously identified as graphic.')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Recheck graphic shirts'})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Saved photo analysis'})).toHaveCount(0);
 await openSettings(page,isMobile);
 await expect(page.getByRole('button',{name:'Recheck graphic shirts'})).toHaveCount(0);
 await page.getByRole('button',{name:'Analyze saved photos',exact:true}).click();
 await expect(page.getByText(/1 stored photo analyzed/)).toBeVisible();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 await expect(page.getByAltText('Olive shirt',{exact:true})).toHaveAttribute('src',originalPhoto!);
 await expect(page.getByAltText('Olive graphic shirt',{exact:true})).toHaveCount(0);
 const card=page.locator('.item-card').filter({hasText:'Olive shirt'});
 await expect(card.getByRole('button',{name:'Remove favorite'})).toBeVisible();
});

test('oversized T-shirt photo import sets the correct type and fit, and Tank is not selectable',async({page})=>{
 await page.route('**/assets/vision.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({result:{category:"Top",kind:"Oversized T-shirt",pattern:"Solid",fabric:"Cotton",warmth:1,formal:1,recognition:"vision"}})'}));
 await page.goto('/');await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.getByRole('button',{name:'Add garment',exact:true}).first().click();
 await page.getByRole('dialog').locator('input[type=file]').nth(1).setInputFiles(image);
 await expect(page.getByRole('heading',{name:'My wardrobe'})).toBeVisible();
 await page.getByRole('button',{name:'Edit Olive oversized t-shirt',exact:true}).click();
 const editor=page.getByRole('dialog');await expect(editor.getByRole('combobox',{name:'Type',exact:true})).toHaveValue('Oversized T-shirt');
 await expect(editor.getByRole('combobox',{name:'Fit',exact:true})).toHaveValue('Oversized');
 await expect(editor.getByRole('option',{name:'Tank',exact:true})).toHaveCount(0);
});

test('stored photo analysis enriches corrections and persists without reupload',async({page,isMobile})=>{
 await page.route('**/assets/vision.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({result:{analysis:{version:2,shirtSleeveChecked:true,sleeve:"long",neckline:"collared",texture:"smooth",traits:{minimal:1}}}})'}));
 await page.goto('/');await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,96,96);
  const photo=canvas.toDataURL('image/png');
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('wardrobeiq-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const previous=await new Promise<any>((resolve,reject)=>{const r=db.transaction('profiles').objectStore('profiles').get('local');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const item={id:'corrected-white-shirt',name:'White shirt',category:'Top',kind:'Shirt',color:'White',pattern:'Solid',fabric:'Cotton',fit:'Regular',warmth:2,formal:2,available:true,favorite:true,price:17,notes:'Keep correction',created:'2026-12-27',recognition:'vision',photo,imagePath:'uid/garments/original.png'};
  const state=previous?.state||{items:[],wear:[],inspiration:[],profile:{height:165,proportions:true,city:'Champaign, IL',dark:false,style:'Smart casual',temperature:18},feedback:{},saved:[]};state.items=[item];
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put({state,revision:0,dirty:false},'local');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});db.close();
 });
 await page.reload();await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 const original=await page.getByAltText('White shirt',{exact:true}).getAttribute('src');
 await expect(page.getByRole('button',{name:/^(Reanalyze|Analyze) saved photos$/})).toHaveCount(0);
 await openSettings(page,isMobile);
 await page.getByRole('button',{name:'Analyze saved photos',exact:true}).click();
 await expect(page.getByText(/1 stored photo analyzed/)).toBeVisible();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 await expect(page.getByAltText('White shirt',{exact:true})).toHaveAttribute('src',original!);
 await expect(page.getByText('collared · smooth')).toBeVisible();
 await expect(page.getByText('Shirt · White',{exact:true})).toBeVisible();
 await expect(page.getByText('Full sleeve · Formal',{exact:true})).toBeVisible();
 await page.reload();await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 await expect(page.getByText('collared · smooth')).toBeVisible();
 await expect(page.getByText('Shirt · White',{exact:true})).toBeVisible();
 await expect(page.getByText('Full sleeve · Formal',{exact:true})).toBeVisible();
 await openSettings(page,isMobile);
 await expect(page.getByRole('button',{name:'Reanalyze saved photos',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Reanalyze saved photos',exact:true}).click();
 await expect(page.getByText(/1 stored photo analyzed/)).toBeVisible();
 await expect(page.getByRole('button',{name:'Reanalyze saved photos',exact:true})).toBeEnabled();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 await expect(page.getByAltText('White shirt',{exact:true})).toHaveAttribute('src',original!);
});
