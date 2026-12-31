import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getLocalWeather,weatherAtCoordinates,dressingTemperature} from '../src/weather.ts';
test('device forecast uses approximate coordinates and never geocodes the saved city',async t=>{
 const calls:URL[]=[];
 t.mock.method(globalThis,'fetch',async (input:string)=>{calls.push(new URL(input));return Response.json({current:{temperature_2m:-2.4,apparent_temperature:-8.2,weather_code:71}})});
 const result=await getLocalWeather('Champaign, IL',true,async()=>({latitude:41.881832,longitude:-87.623177}));
 assert.equal(result.weather.source,'location');assert.equal(result.weather.place,'Current location');assert.equal(dressingTemperature(result.weather),-8);
 assert.equal(calls.length,1);assert.equal(calls[0].hostname,'api.open-meteo.com');
 assert.equal(calls[0].searchParams.get('latitude'),'41.88');assert.equal(calls[0].searchParams.get('longitude'),'-87.62');
});
test('denied location uses saved city and exposes the fallback reason',async t=>{
 const calls:URL[]=[];
 t.mock.method(globalThis,'fetch',async (input:string)=>{const url=new URL(input);calls.push(url);return Response.json(url.hostname.startsWith('geocoding')?{results:[{name:'Champaign',admin1:'Illinois',latitude:40.1,longitude:-88.2}]}:{current:{temperature_2m:4,weather_code:0}})});
 const result=await getLocalWeather('Champaign, IL',true,async()=>{throw Error('Location permission denied')});
 assert.equal(result.weather.source,'city');assert.equal(result.weather.place,'Champaign, Illinois');assert.equal(result.fallbackReason,'Location permission denied');
 assert.equal(calls[1].searchParams.get('latitude'),'40.1');
});
test('manual city preference never requests device position',async t=>{
 t.mock.method(globalThis,'fetch',async (input:string)=>Response.json(new URL(input).hostname.startsWith('geocoding')?{results:[{name:'Chicago',admin1:'Illinois',latitude:41.8,longitude:-87.6}]}:{current:{temperature_2m:2,weather_code:0}}));
 let requested=false;const result=await getLocalWeather('Chicago, IL',false,async()=>{requested=true;throw Error('Should not be called')});
 assert.equal(requested,false);assert.equal(result.weather.place,'Chicago, Illinois');assert.equal(result.weather.source,'city');assert.equal(result.fallbackReason,undefined);
});
test('invalid coordinates do not reach a forecast service',async t=>{
 let called=false;t.mock.method(globalThis,'fetch',async()=>{called=true;return Response.json({})});
 await assert.rejects(weatherAtCoordinates(91,-87),/Invalid device location/);assert.equal(called,false);
});
