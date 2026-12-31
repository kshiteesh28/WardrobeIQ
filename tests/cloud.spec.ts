import {test,expect,chromium,type BrowserContext,type Browser} from '@playwright/test';
import {newItem,type State} from '../src/model.ts';
test.use({serviceWorkers:"block"});
const base='https://bddmztoxtqkfdsljdykz.supabase.co';
const uid='4e80cfe0-2eec-4cba-8e55-879f747be30e';
const stamp=new Date().toISOString();
const user={id:uid,email:'wardrobe-test@example.invalid',aud:'authenticated',role:'authenticated',created_at:stamp,updated_at:stamp,app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const token=[{alg:'HS256',typ:'JWT'},{sub:uid,role:'authenticated',aud:'authenticated',email:user.email,exp:Math.floor(Date.now()/1000)+3600}].map(v=>Buffer.from(JSON.stringify(v)).toString('base64url')).join('.')+'.mock';
test('email login and revision-based cross-device synchronization (mock server)',async({browser,isMobile})=>{
 let row:{user_id:string;payload:unknown;revision:number}|null=null;
 const contexts:BrowserContext[]=[];
 async function device(instance:Browser){const context=await instance.newContext({serviceWorkers:'block',viewport:isMobile?{width:412,height:870}:{width:1280,height:800}});contexts.push(context);
 await context.route('https://geocoding-api.open-meteo.com/**',r=>r.fulfill({json:{results:[{name:'Champaign',admin1:'Illinois',latitude:40.1,longitude:-88.2}]}}));
 await context.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{temperature_2m:18,weather_code:0}}}));
 await context.route(base+'/**',async r=>{
 const req=r.request(),url=new URL(req.url()),method=req.method();
 const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-allow-headers':'authorization,apikey,content-type,x-client-info,prefer,accept,content-profile,x-supabase-api-version'};
 if(method==='OPTIONS')return r.fulfill({status:204,headers});
 if(url.pathname==='/auth/v1/token')return r.fulfill({headers,json:{access_token:token,refresh_token:'mock-refresh-token',token_type:'bearer',expires_in:3600,user}});
 if(url.pathname==='/auth/v1/user')return r.fulfill({headers,json:user});
 if(url.pathname==='/auth/v1/logout')return r.fulfill({headers,status:204});
 if(url.pathname==='/rest/v1/wardrobe_state'){
 if(method==='GET')return r.fulfill({headers,json:row?[row]:[]});
 if(method==='POST'){row=req.postDataJSON();return r.fulfill({headers,status:201,json:{revision:row!.revision}})}
 if(method==='PATCH'){const next=req.postDataJSON();if(!row||url.searchParams.get('revision')!=='eq.'+row.revision)return r.fulfill({headers,json:null});row={...row,...next};return r.fulfill({headers,json:{revision:row!.revision}})}
 }
 return r.fulfill({headers,status:404,json:{message:'Unexpected mock endpoint'}});
 });
 const page=await context.newPage();await page.goto('/');await expect(page.getByRole('heading',{name:'Your style, refined.'})).toBeVisible();await page.getByTitle('Sign in',{exact:true}).click();
 const auth=page.getByRole('dialog');await auth.getByLabel('Email address').fill(user.email);await auth.getByLabel('Password',{exact:true}).fill('test-password-not-real');await auth.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.getByTitle(user.email,{exact:true})).toBeVisible();return page}
 const first=await device(browser);await first.getByRole('button',{name:'Add garment',exact:true}).first().click();await first.getByRole('button',{name:'Enter details manually (optional)'}).click();await first.getByRole('dialog').getByLabel('Item name').fill('Synced navy shirt');await first.getByRole('dialog').getByRole('button',{name:'Save garment'}).click();await expect.poll(()=>row?.revision).toBe(1);
 const secondBrowser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process']}:{headless:true});const second=await device(secondBrowser);await expect(second.getByRole('button',{name:'Wardrobe pieces 1'})).toBeVisible();if(isMobile)await second.locator('.mobile-nav').getByRole('button',{name:'Wardrobe',exact:true}).click();else await second.locator('.sidebar').getByRole('button',{name:'Wardrobe',exact:true}).click();await expect(second.getByText('Synced navy shirt',{exact:true})).toBeVisible();
 // Simulate further garments created by the other device, then verify focus sync
 // retrieves them without a reload. Save and schedule an actual suggested look.
 const state=row!.payload as State;
 const pants={...newItem('Bottom'),id:'pants-sync',name:'Synced beige trousers',color:'Beige' as const,kind:'Trousers',formal:3};
 const shoe={...newItem('Shoes'),id:'shoes-sync',name:'Synced loafers',color:'Brown' as const,kind:'Loafers',formal:3};
 row={...row!,revision:row!.revision+1,payload:{...state,items:[...state.items,pants,shoe]}};
 const navigate=async(p:typeof first,name:string)=>{if(isMobile&&name==='Saved outfits'){await p.locator('.mobile-nav').getByRole('button',{name:'More',exact:true}).click();await p.locator('.sidebar').getByRole('button',{name,exact:true}).click()}else await (isMobile?p.locator('.mobile-nav'):p.locator('.sidebar')).getByRole('button',{name,exact:true}).click()};
 await second.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(second.getByText('Synced beige trousers',{exact:true})).toBeVisible();
 await navigate(second,'Stylist');
 await second.getByRole('button',{name:/View outfit details/}).first().click();
 const details=second.getByRole('dialog',{name:'Outfit details'});
 await details.getByRole('button',{name:'Save',exact:true}).click();
 const date=await second.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+1);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)});
 await details.getByLabel('Outfit date').fill(date);
 await details.getByRole('button',{name:'Plan',exact:true}).click();
 await expect.poll(()=>{const s=row?.payload as State|undefined;return [s?.saved.length,s?.wear.length]}).toEqual([1,1]);
 await navigate(first,'Calendar');
 await first.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(first.locator('.history').getByRole('button').first()).toBeVisible();
 await first.locator('.history').getByRole('button').first().click();
 await expect(first.getByRole('button',{name:'Mark worn'})).toBeVisible();
 await navigate(first,'Saved outfits');
 await expect(first.getByRole('heading',{name:'Saved outfits',exact:true})).toBeVisible();
 await expect(first.getByRole('button',{name:'Remove saved outfit'})).toBeVisible();
 await secondBrowser.close();
});

test('analyze downloads a cloud-only photo even when initial hydration failed',async({page,isMobile})=>{
 const photoPath=uid+'/garments/cloud-only.webp';
 const {readFileSync}=await import('node:fs');
 const photo=readFileSync('public/style-editorial.webp');
 const item={id:'cloud-only',name:'White shirt',category:'Top',kind:'Shirt',color:'White',pattern:'Solid',fabric:'Cotton',fit:'Regular',warmth:2,formal:2,available:true,favorite:false,price:0,notes:'Keep original',created:stamp,recognition:'vision',imagePath:photoPath};
 let row:any={user_id:uid,revision:1,payload:{items:[item],wear:[],inspiration:[],profile:{height:165,proportions:true,city:'Champaign, IL',dark:false,style:'Smart casual',temperature:18},feedback:{},saved:[]}};
 let downloads=0,uploads=0;
 await page.route('**/assets/vision.worker-*.js',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>self.postMessage({result:{analysis:{version:2,shirtSleeveChecked:true,texture:"smooth",traits:{minimal:1}}}})'}));
 await page.route(base+'/**',async r=>{
  const req=r.request(),url=new URL(req.url()),method=req.method();
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-allow-headers':'*'};
  if(method==='OPTIONS')return r.fulfill({status:204,headers});
  if(url.pathname==='/auth/v1/token')return r.fulfill({headers,json:{access_token:token,refresh_token:'mock-refresh-token',token_type:'bearer',expires_in:3600,user}});
  if(url.pathname==='/auth/v1/user')return r.fulfill({headers,json:user});
  if(url.pathname==='/rest/v1/wardrobe_state'){
   if(method==='GET')return r.fulfill({headers,json:[row]});
   if(method==='PATCH'){row={...row,...req.postDataJSON()};return r.fulfill({headers,json:{revision:row.revision}})}
  }
  if(url.pathname.includes('/storage/v1/object/')){
   if(method==='GET'){downloads++;if(downloads===1)return r.fulfill({headers,status:404,json:{message:'Temporary download failure'}});return r.fulfill({headers,contentType:'image/webp',body:photo})}
   uploads++;
  }
  return r.fulfill({headers,status:404,json:{message:'Unexpected mock endpoint'}});
 });
 await page.goto('/');await page.getByRole('heading',{name:'Your style, refined.'}).waitFor();
 await page.getByTitle('Sign in',{exact:true}).click();
 const auth=page.getByRole('dialog');await auth.getByLabel('Email address').fill(user.email);await auth.getByLabel('Password',{exact:true}).fill('test-password-not-real');await auth.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.getByRole('button',{name:'Wardrobe pieces 1'})).toBeVisible();
 await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name:'Wardrobe',exact:true}).click();
 await expect(page.getByAltText('White shirt',{exact:true})).toBeVisible();
 if(isMobile)await page.locator('.mobile-nav').getByRole('button',{name:'More',exact:true}).click();
 await page.locator('.sidebar').getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByText(/1 stored photo analyzed/)).toBeVisible();
 await expect(page.getByRole('button',{name:'Reanalyze saved photos',exact:true})).toBeEnabled();
 await expect.poll(()=>row.payload.items[0].analysis?.version).toBe(2);
 expect(row.payload.items[0].imagePath).toBe(photoPath);expect(row.payload.items[0].name).toBe('White shirt');expect(uploads).toBe(0);expect(downloads).toBeGreaterThanOrEqual(2);
});
