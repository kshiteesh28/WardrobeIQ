import {useLayoutEffect,useRef} from 'react';

type Props={value:number;min:number;max:number;onValueChange:(value:number)=>void;integer?:boolean;'aria-label'?:string};

// Retain the browser's editing buffer, including a blank field or incomplete
// minus sign. Publish only valid numbers while typing; normalize on blur.
export function NumberField({value,min,max,onValueChange,integer=false,'aria-label':label}:Props){
 const input=useRef<HTMLInputElement>(null),editing=useRef(false),initial=useRef(value);
 useLayoutEffect(()=>{if(input.current&&!editing.current)input.current.value=String(value)},[value]);
 return <input ref={input} type="number" aria-label={label} min={min} max={max} step={integer?1:'any'} defaultValue={initial.current}
  onFocus={()=>{editing.current=true}}
  onChange={e=>{
   const next=e.currentTarget.valueAsNumber;
   if(Number.isFinite(next)&&next>=min&&next<=max&&(!integer||Number.isInteger(next))&&next!==value)onValueChange(next);
  }}
  onBlur={e=>{
   editing.current=false;
   const raw=e.currentTarget.valueAsNumber;
   const next=Number.isFinite(raw)?Math.max(min,Math.min(max,integer?Math.round(raw):raw)):value;
   e.currentTarget.value=String(next);
   if(next!==value)onValueChange(next);
  }}
  onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}}}/>;
}
