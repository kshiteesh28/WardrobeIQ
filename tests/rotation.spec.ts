import {test,expect} from '@playwright/test';
test('next outfit preserves neighboring cards; packing supports several occasions',async({page,isMobile})=>{
 await page.route('https://geocoding-api.open-meteo.com/**',r=>r.fulfill({json:{results:[{name:'Champaign',admin1:'Illinois',latitude:40.1,longitude:-88.2}]}}));
 await page.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{temperature_2m:18,apparent_temperature:18,weather_code:0}}}));
 await page.goto('/');await expect(page.getByRole('heading',{name:'Your style, refined.'})).toBeVisible();
 await page.evaluate(async()=>{
  const common={fabric:'Cotton',fit:'Regular',warmth:1,formal:2,available:true,favorite:false,price:0,notes:'',created:'2026-12-27',pattern:'Solid'};
  const items=[['Top','Full-sleeve shirt','Cream'],['Top','T-shirt','Black'],['Top','Polo','Burgundy'],['Top','Sweatshirt','Coffee'],['Top','Half-sleeve shirt','Navy'],['Bottom','Chinos','Moss'],['Bottom','Trousers','Slate'],['Bottom','Jeans','Black'],['Shoes','Sneakers','Beige'],['Shoes','Dress shoes','Brown']].map(([category,kind,color],i)=>({...common,id:'garment-'+i,category,kind,color,name:color+' '+kind}));
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('wardrobeiq-v1',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  const state={items,wear:[],inspiration:[],profile:{height:165,proportions:true,city:'Champaign, IL',dark:false,style:'Smart casual',temperature:18},feedback:{},saved:[]};
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('profiles','readwrite');tx.objectStore('profiles').put({state,revision:0,dirty:false},'local');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)});db.close();
 });
 await page.reload();await expect(page.getByRole('heading',{name:'Your style, refined.'})).toBeVisible();
 await page.locator(isMobile?'.mobile-nav':'.sidebar').getByRole('button',{name:'Stylist',exact:true}).click();
 const cards=page.locator('.outfit-card');await expect(cards.nth(1)).toBeVisible();
 const first=await cards.first().locator('canvas').getAttribute('aria-label'), second=await cards.nth(1).locator('canvas').getAttribute('aria-label');
 const open=async()=>{await cards.first().getByRole('button',{name:/View outfit details/}).click();return page.getByRole('dialog',{name:'Outfit details'})};
 let details=await open();
 await details.getByRole('button',{name:'Next option'}).click();
 await expect(cards.first().locator('canvas')).not.toHaveAttribute('aria-label',first!);
 await expect(cards.nth(1).locator('canvas')).toHaveAttribute('aria-label',second!);
 // Feedback never replaces the current look or its neighboring card.
 const beforeLike=await cards.first().locator('canvas').getAttribute('aria-label');
 details=await open();
 await details.getByRole('button',{name:'Like outfit',exact:true}).click();
 await expect(cards.first().locator('canvas')).toHaveAttribute('aria-label',beforeLike!);
 await expect(details.getByRole('button',{name:'Like outfit',exact:true})).toHaveAttribute('aria-pressed','true');
 // Choose a validated shoe swap without changing any of the other clothing.
 const shoe=details.locator('.outfit-instructions li').filter({has:page.getByText('Shoes',{exact:true})});
 const oldShoe=await shoe.locator('strong').innerText();
 const otherShoe=oldShoe==='Beige Sneakers'?'Brown Dress shoes':'Beige Sneakers';
 const oldPieces=await details.locator('.outfit-instructions li strong').allTextContents();
 await shoe.getByRole('button',{name:'Replace '+oldShoe,exact:true}).click();
 await page.getByRole('dialog',{name:'Replace '+oldShoe}).getByRole('button',{name:'Replace with '+otherShoe,exact:true}).click();
 details=await open();
 await expect(details.locator('.outfit-instructions li strong')).toHaveText(oldPieces.map(n=>n===oldShoe?otherShoe:n));
 await details.getByRole('button',{name:'Close outfit details'}).click();
 await expect(cards.nth(1).locator('canvas')).toHaveAttribute('aria-label',second!);
 if(isMobile)await page.getByRole('button',{name:'More',exact:true}).click();
 await page.locator('.sidebar').getByRole('button',{name:'Packing',exact:true}).click();
 for(const label of ['Party','Smart casual','Cafe / coffee','Restaurant / dinner']){
  const chip=page.getByRole('button',{name:label,exact:true});await chip.click();await expect(chip).toHaveAttribute('aria-pressed','true');
 }
 await expect(page.getByRole('button',{name:'Travel',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.getByText('Occasions covered',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Your capsule'})).toBeVisible();
 // Clearing and typing each digit must not trigger an intermediate default.
 const days=page.getByLabel('Trip length (days)',{exact:true});
 await days.fill('');await expect(days).toHaveValue('');
 await days.pressSequentially('7');await expect(days).toHaveValue('7');
 await days.press('Tab');await expect(days).toHaveValue('7');
 const temperature=page.getByLabel('Destination temperature (°C)',{exact:true});
 await temperature.fill('');await expect(temperature).toHaveValue('');
 await temperature.pressSequentially('-4');await expect(temperature).toHaveValue('-4');
 await temperature.press('Tab');await expect(temperature).toHaveValue('-4');
 await temperature.fill('');await temperature.pressSequentially('8');await expect(temperature).toHaveValue('8');
 await temperature.fill('18');await temperature.press('Tab');
 // An invalid intermediate value is kept while the field is in focus, and
 // clamped only on blur; a valid single-digit luggage cap works normally.
 const cap=page.getByLabel('Maximum garments',{exact:true});
 await cap.fill('');await expect(cap).toHaveValue('');
 await cap.pressSequentially('1');await expect(cap).toHaveValue('1');
 await cap.pressSequentially('2');await expect(cap).toHaveValue('12');
 await cap.fill('');await cap.press('Tab');await expect(cap).toHaveValue('12');
 await cap.fill('1');await expect(cap).toHaveValue('1');await cap.press('Tab');await expect(cap).toHaveValue('3');
 await cap.fill('');await cap.pressSequentially('3');await expect(cap).toHaveValue('3');
 // Choose fixed garments by their photo/name, with a firm shared luggage cap.
 await page.getByRole('button',{name:'Choose clothing',exact:true}).click();
 const picker=page.getByRole('dialog',{name:'Choose mandatory clothing'});
 await expect(picker).toBeVisible();
 await picker.getByRole('textbox',{name:'Search clothing'}).fill('Cream');
 await picker.getByRole('button',{name:'Cream Full-sleeve shirt',exact:true}).click();
 await picker.getByRole('textbox',{name:'Search clothing'}).clear();
 await picker.getByRole('combobox',{name:'Filter clothing category'}).selectOption('Bottom');
 await picker.getByRole('button',{name:'Black Jeans',exact:true}).click();
 await picker.getByRole('combobox',{name:'Filter clothing category'}).selectOption('Shoes');
 await picker.getByRole('button',{name:'Beige Sneakers',exact:true}).click();
 await expect(picker.getByRole('button',{name:'Brown Dress shoes',exact:true})).toBeDisabled();
 await expect(picker.getByText('3 of 3 slots selected')).toBeVisible();
 await picker.getByRole('button',{name:'Apply selection'}).click();
 await expect(picker).toHaveCount(0);
 const capsule=page.locator('.packing-grid');
 await expect(capsule.locator('article')).toHaveCount(3);
 await expect(capsule.locator('.packing-required')).toHaveCount(3);
 for(const label of ['Cream Full-sleeve shirt','Black Jeans','Beige Sneakers'])await expect(capsule.getByText(label,{exact:true})).toBeVisible();
 await expect(page.locator('.outfit-card').first()).toBeVisible();
 const packedBoard=await page.locator('.outfit-card').first().getByRole('img').getAttribute('aria-label');
 const originalCapsule=await capsule.locator('article > strong').allTextContents();
 details=await open();
 await details.getByRole('button',{name:'Like outfit',exact:true}).click();
 await details.getByRole('button',{name:'Close outfit details'}).click();
 await expect(page.locator('.outfit-card').first().getByRole('img')).toHaveAttribute('aria-label',packedBoard!);
 await expect(capsule.locator('article > strong')).toHaveText(originalCapsule);
 await page.getByRole('button',{name:'Replace capsule Beige Sneakers',exact:true}).click();
 await page.getByRole('dialog',{name:'Replace Beige Sneakers'}).getByRole('button',{name:'Replace with Brown Dress shoes',exact:true}).click();
 await expect(capsule.getByText('Brown Dress shoes',{exact:true})).toBeVisible();
 await expect(capsule.getByText('Beige Sneakers',{exact:true})).toHaveCount(0);
 await expect(capsule.locator('.packing-required')).toHaveCount(3);
 await page.getByRole('button',{name:'Exclude capsule Brown Dress shoes',exact:true}).click();
 await expect(capsule.getByText('Brown Dress shoes',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Restore excluded clothing',exact:true}).click();
 await page.getByRole('button',{name:'Remove mandatory Black Jeans',exact:true}).click();
 await expect(capsule.locator('.packing-required')).toHaveCount(1);
 await page.getByRole('button',{name:'Edit selection',exact:true}).click();
 await picker.getByRole('button',{name:'Clear selection',exact:true}).click();
 await picker.getByRole('button',{name:'Apply selection'}).click();
 await expect(capsule.locator('.packing-required')).toHaveCount(0);
});
