export interface Weather {temperature:number;feelsLike?:number;description:string;place:string;source?:'location'|'city'}
export interface WeatherResult {weather:Weather;fallbackReason?:string}
const condition=(code:number)=>code===0?'Clear':code<=3?'Cloudy':code<=48?'Fog':code<=67?'Rain':code<=77||code===85||code===86?'Snow':code<=82?'Showers':'Storms';
async function forecast(latitude:number,longitude:number,place:string,source:'location'|'city'):Promise<Weather>{
 const query=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),current:'temperature_2m,apparent_temperature,weather_code',timezone:'auto'});
 const response=await fetch('https://api.open-meteo.com/v1/forecast?'+query);
 if(!response.ok)throw Error('Weather unavailable');
 const data=await response.json();if(!Number.isFinite(data.current?.temperature_2m))throw Error('Weather unavailable');
 return {temperature:Math.round(data.current.temperature_2m),feelsLike:Number.isFinite(data.current.apparent_temperature)?Math.round(data.current.apparent_temperature):undefined,description:condition(data.current.weather_code),place,source};
}
export async function getWeather(city:string):Promise<Weather>{
 const query=city.split(',')[0].trim();if(!query)throw Error('No fallback city configured');
 const geo=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(query)+'&count=10&language=en&format=json');
 if(!geo.ok)throw Error('Location service unavailable');
 const g=await geo.json();const suffix=city.split(',')[1]?.trim().toLowerCase();
 const match=g.results?.find((r:{admin1:string;country_code:string})=>suffix&&(r.admin1?.toLowerCase()===suffix||(suffix==='il'&&r.admin1==='Illinois')||r.country_code?.toLowerCase()===suffix))||g.results?.[0];
 if(!match)throw Error('City not found');
 return forecast(match.latitude,match.longitude,match.name+(match.admin1||match.country?', '+(match.admin1||match.country):''),'city');
}
export async function weatherAtCoordinates(latitude:number,longitude:number):Promise<Weather>{
 if(!Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180)throw Error('Invalid device location');
 // A roughly kilometre-scale coordinate is sufficient for weather; do not send or persist an exact position.
 return forecast(Number(latitude.toFixed(2)),Number(longitude.toFixed(2)),'Current location','location');
}
export function deviceCoordinates():Promise<Pick<GeolocationCoordinates,'latitude'|'longitude'>>{
 if(typeof navigator==='undefined'||!navigator.geolocation)return Promise.reject(Error('Device location is unavailable'));
 return new Promise((resolve,reject)=>{
  // The browser's own timeout may not include time spent waiting for permission.
  const timer=setTimeout(()=>reject(Error('Location request timed out')),8000);
  navigator.geolocation.getCurrentPosition(
   p=>{clearTimeout(timer);resolve({latitude:p.coords.latitude,longitude:p.coords.longitude})},
   e=>{clearTimeout(timer);reject(Error(e.code===1?'Location permission denied':e.code===3?'Location request timed out':'Device location is unavailable'))},
   {enableHighAccuracy:false,timeout:6000,maximumAge:0});
 });
}
export async function getLocalWeather(city:string,useDeviceLocation=true,locate=deviceCoordinates):Promise<WeatherResult>{
 if(!useDeviceLocation)return {weather:await getWeather(city)};
 let fallbackReason:string;
 try{
  const coords=await locate();
  return {weather:await weatherAtCoordinates(coords.latitude,coords.longitude)};
 }catch(e){fallbackReason=e instanceof Error?e.message:'Device location is unavailable'}
 try{return {weather:await getWeather(city),fallbackReason}}
 catch(e){throw Error(fallbackReason+'; '+(e instanceof Error?e.message:'fallback city weather unavailable'))}
}
// Use the colder of air and apparent temperature whenever either is cool; heat uses the warmer reading.
export function dressingTemperature(weather:Weather){const feels=weather.feelsLike??weather.temperature;return Math.min(weather.temperature,feels)<15?Math.min(weather.temperature,feels):Math.max(weather.temperature,feels)}
