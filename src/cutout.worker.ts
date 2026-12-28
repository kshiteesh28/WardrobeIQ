import {env,pipeline,type BackgroundRemovalPipelineType} from '@huggingface/transformers';
env.allowLocalModels=false;
env.useBrowserCache=true;
if(env.backends.onnx.wasm){env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false}
let loading:Promise<BackgroundRemovalPipelineType>|undefined;
const createSegmenter=pipeline as unknown as (task:string,model:string,options:{device:string;dtype:string;progress_callback:(p:{status:string;progress:number})=>void})=>Promise<BackgroundRemovalPipelineType>;
self.onmessage=async(e:MessageEvent<{photo:string}>)=>{
 try{
  loading??=createSegmenter('background-removal','onnx-community/ormbg-ONNX',{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress')self.postMessage({progress:'Downloading background-removal model… '+Math.round(p.progress)+'%'})}});
  const segment=await loading;
  self.postMessage({progress:'Separating garment from background…'});
  const [image]=await segment(e.data.photo);
  if(image.channels!==4)throw Error('Missing alpha matte');
  const data=new Uint8ClampedArray(image.data);
  (self as unknown as {postMessage:(message:unknown,transfer:Transferable[])=>void}).postMessage({result:{data,width:image.width,height:image.height}},[data.buffer]);
 }catch{loading=undefined;self.postMessage({error:'Background removal unavailable. Check the connection or retry on a more capable device.'})}
};
