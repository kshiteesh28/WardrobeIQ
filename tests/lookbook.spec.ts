import {test,expect} from '@playwright/test';
test('312 lookbook filters, searchable recipes, save, recreate and offline persistence',async({page,isMobile})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Your style, refined.'})).toBeVisible();
 const navigate=async()=>{if(isMobile)await page.getByRole('button',{name:'More',exact:true}).click();await page.locator('.sidebar').getByRole('button',{name:'Inspiration',exact:true}).click()};
 await navigate();const gallery=page.getByRole('region',{name:'Outfit lookbook'});
 await expect(gallery.getByRole('heading',{name:'312-look outfit library'})).toBeVisible();
 for(const c of ['Casual','Date','Party','Vacation','Winter']){
  const count=c==='Winter'?60:63;
  await gallery.getByRole('button',{name:c+' '+count,exact:true}).click();
  await expect(gallery.getByText(count+' combinations · '+c,{exact:true})).toBeVisible();
  await expect(gallery.locator('.recipe-card')).toHaveCount(12);
 }
 await gallery.getByRole('button',{name:'Next',exact:true}).click();
 await expect(gallery.locator('.recipe-card')).toHaveCount(12);
 await gallery.getByRole('button',{name:'All 312',exact:true}).click();
 await expect(gallery.getByText('312 combinations · All categories')).toBeVisible();
 await gallery.getByRole('textbox',{name:'Search looks'}).fill('Charcoal trench');
 await expect(gallery.getByText('12 combinations · All categories')).toBeVisible();
 await expect(gallery.locator('.recipe-card')).toHaveCount(12);
 await gallery.getByRole('textbox',{name:'Search looks'}).fill('Camel over black');
 const card=gallery.locator('.recipe-card');
 await expect(card).toHaveCount(1);
 await expect(card.getByText('Camel wool overcoat')).toBeVisible();
 await card.getByRole('button',{name:'Save Camel over black'}).click();
 await expect(card.getByRole('button',{name:'Saved Camel over black'})).toBeDisabled();
 await card.getByRole('button',{name:'Recreate'}).click();
 await expect(page.getByText('Matching inspiration: Camel over black')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Target combination'})).toBeVisible();
 await expect(page.getByLabel('Occasion',{exact:true})).toHaveValue('Outdoor');
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.context().setOffline(true);await page.reload();await navigate();
 await expect(page.locator('.inspiration-grid .inspiration-card').getByRole('heading',{name:'Camel over black'})).toBeVisible();
 await page.context().setOffline(false);
});
