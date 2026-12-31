import {useCallback,useEffect,useRef,useState} from 'react';
import {getLocalWeather,type Weather} from './weather.ts';
const preference='wardrobeiq-weather-location';
function initialPreference(){try{return localStorage.getItem(preference)!=='city'}catch{return true}}
export function useWeather(ready:boolean,city:string){
 const [useDeviceLocation,setUseDeviceLocation]=useState(initialPreference);
 const [weather,setWeather]=useState<Weather|null>(null),[weatherError,setWeatherError]=useState(''),[weatherNotice,setWeatherNotice]=useState(''),[weatherBusy,setWeatherBusy]=useState(false);
 const request=useRef(0),busy=useRef(false);
 const refreshWeather=useCallback(async()=>{
  if(!ready||busy.current)return;
  const token=++request.current;busy.current=true;setWeatherBusy(true);setWeatherError('');setWeatherNotice('');
  try{
   if(!navigator.onLine)throw Error('Internet connection unavailable');
   const result=await getLocalWeather(city,useDeviceLocation);
   if(token===request.current){setWeather(result.weather);setWeatherNotice(result.fallbackReason?result.fallbackReason+'. Using saved fallback city.':'')}
  }catch(e){if(token===request.current){setWeather(null);setWeatherError(e instanceof Error?e.message:'Weather unavailable')}}
  finally{if(token===request.current){busy.current=false;setWeatherBusy(false)}}
 },[ready,city,useDeviceLocation]);
 useEffect(()=>{
  if(!ready)return;
  busy.current=false;setWeather(null);void refreshWeather();
  const foreground=()=>{if(document.visibilityState==='visible')void refreshWeather()};
  const timer=setInterval(foreground,15*60*1000);
  window.addEventListener('focus',foreground);window.addEventListener('pageshow',foreground);window.addEventListener('online',foreground);document.addEventListener('visibilitychange',foreground);
  return()=>{request.current++;busy.current=false;clearInterval(timer);window.removeEventListener('focus',foreground);window.removeEventListener('pageshow',foreground);window.removeEventListener('online',foreground);document.removeEventListener('visibilitychange',foreground)};
 },[ready,refreshWeather]);
 const setLocationPreference=(enabled:boolean)=>{try{localStorage.setItem(preference,enabled?'device':'city')}catch{}setUseDeviceLocation(enabled)};
 return {weather,weatherBusy,weatherError,weatherNotice,refreshWeather,useDeviceLocation,setLocationPreference};
}
