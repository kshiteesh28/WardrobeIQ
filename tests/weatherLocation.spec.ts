import {test,expect} from '@playwright/test';
test('current device location overrides saved city and refreshes after travel',async({page,context,isMobile})=>{
 await context.grantPermissions(['geolocation']);await context.setGeolocation({latitude:41.881832,longitude:-87.623177});
 let geocodes=0;const coordinates:string[]=[];
 await page.route('https://geocoding-api.open-meteo.com/**',r=>{geocodes++;return r.fulfill({json:{results:[{name:'Champaign',admin1:'Illinois',latitude:40.1,longitude:-88.2}]}})});
 await page.route('https://api.open-meteo.com/**',r=>{
  const query=new URL(r.request().url()).searchParams;const latitude=query.get('latitude');coordinates.push(latitude+','+query.get('longitude'));
  return r.fulfill({json:{current:latitude==='41.88'?{temperature_2m:-2,apparent_temperature:-8,weather_code:71}:{temperature_2m:22,apparent_temperature:24,weather_code:0}}});
 });
 await page.goto('/');
 await expect(page.locator('.weather-chip')).toContainText('Current location');
 await expect(page.locator('.weather-chip')).toContainText('-2°C');
 expect(geocodes).toBe(0);expect(coordinates).toContain('41.88,-87.62');
 const navigate=async(name:string)=>{if(isMobile&&name==='Settings'){await page.locator('.mobile-nav').getByRole('button',{name:'More',exact:true}).click();await page.locator('.sidebar').getByRole('button',{name,exact:true}).click()}else await (isMobile?page.locator('.mobile-nav'):page.locator('.sidebar')).getByRole('button',{name,exact:true}).click()};
 await navigate('Stylist');
 await expect(page.getByLabel('Temperature (°C)',{exact:true})).toHaveValue('-8');
 await expect(page.getByText(/Live weather for Current location/)).toBeVisible();
 // Simulate a location change, bypass the browser's short cached-position allowance with a fresh mock.
 await context.setGeolocation({latitude:34.052235,longitude:-118.243683});
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 // A previous position may be cached briefly by Chromium; its emulation updates on setGeolocation.
 await expect(page.getByLabel('Temperature (°C)',{exact:true})).toHaveValue('24');
 expect(coordinates).toContain('34.05,-118.24');
 await navigate('Settings');
 await page.getByLabel('Use current device location for weather').uncheck();
 await expect.poll(()=>geocodes).toBeGreaterThan(0);
 await navigate('Today');
 await expect(page.locator('.weather-chip')).toContainText('Champaign, Illinois');
 await expect(page.locator('.weather-chip')).toContainText('saved city');
});
test('permission denial clearly labels saved city and offers retry',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(_success:unknown,error:(e:{code:number})=>void)=>error({code:1})}}));
 await page.route('https://geocoding-api.open-meteo.com/**',r=>r.fulfill({json:{results:[{name:'Champaign',admin1:'Illinois',latitude:40.1,longitude:-88.2}]}}));
 await page.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{temperature_2m:3,weather_code:0}}}));
 await page.goto('/');
 await expect(page.locator('.weather-chip')).toContainText('saved city');
 await expect(page.getByText(/Location permission denied. Using saved fallback city/)).toBeVisible();
 await expect(page.getByRole('button',{name:'Retry location'})).toBeVisible();
});
