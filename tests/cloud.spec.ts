import {test,expect,chromium,type BrowserContext,type Browser} from '@playwright/test';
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
 await secondBrowser.close();
});
