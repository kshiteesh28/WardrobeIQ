export const categories = ['Top','Bottom','Shoes','Outerwear','Accessory'] as const;
export type Category = typeof categories[number];
export const colors = ['White','Cream','Beige','Grey','Black','Navy','Blue','Brown','Olive','Green','Red','Pink','Purple','Yellow','Orange'] as const;
export type Color = typeof colors[number];
export const palette:Record<Color,string> = {White:'#f9f8f4',Cream:'#e5d9bd',Beige:'#c0ad8e',Grey:'#838480',Black:'#262626',Navy:'#263b52',Blue:'#769ab8',Brown:'#835c42',Olive:'#77764a',Green:'#377c60',Red:'#a23a35',Pink:'#d2a1aa',Purple:'#84719d',Yellow:'#d6b65a',Orange:'#c7723e'};
export const kinds:Record<Category,string[]> = {Top:['T-shirt','Shirt','Polo','Sweater','Hoodie','Tank','Other'],Bottom:['Jeans','Trousers','Chinos','Shorts','Joggers','Other'],Shoes:['Sneakers','Loafers','Boots','Dress shoes','Sandals','Other'],Outerwear:['Jacket','Blazer','Coat','Cardigan','Other'],Accessory:['Belt','Watch','Scarf','Hat','Bag','Other']};
export const occasions=['Campus','Casual','Smart casual','Interview','Business','Date','Party','Formal','Travel','Outdoor','Gym'] as const;
export type Occasion=typeof occasions[number];
export const fits=['Slim','Regular','Relaxed','Oversized','Tailored'] as const;
export type Fit=typeof fits[number];
export const fabrics=['Cotton','Denim','Linen','Wool','Leather','Synthetic','Other'] as const;
export const patterns=['Solid','Striped','Checked','Printed','Textured'] as const;
export interface Item {id:string;name:string;category:Category;kind:string;color:Color;shade?:string;fit:Fit;fabric:string;pattern:string;warmth:number;formal:number;favorite:boolean;available:boolean;price:number;notes:string;photo?:string;imagePath?:string;created:string}
export interface Outfit {ids:string[];score:number;style:string;occasion:Occasion;reasons:string[];missing:string[]}
export interface Wear {id:string;date:string;ids:string[];style:string;rating:number;occasion:Occasion;planned:boolean}
export interface Inspiration {id:string;title:string;style:string;colors:Color[];notes:string;photo?:string;imagePath?:string}
export interface Profile {height:number;proportions:boolean;city:string;dark:boolean;style:string;temperature:number}
export interface State {items:Item[];wear:Wear[];inspiration:Inspiration[];profile:Profile;feedback:Record<string,number>;saved:Outfit[]}
export const id=()=>crypto.randomUUID();
export const today=()=>{const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)};
export function newItem(category:Category='Top'):Item {return {id:id(),name:'',category,kind:kinds[category][0],color:'Navy',fit:'Regular',fabric:'Cotton',pattern:'Solid',warmth:2,formal:2,favorite:false,available:true,price:0,notes:'',created:new Date().toISOString()}}
export function initialState(seed=false):State {
 const items:Item[]=[];
 if(seed){const entries:[string,Color,string][]=[['Sky blue jeans','Blue','#a4c0d5'],['Navy jeans','Navy','#293b56'],['Dark blue jeans','Blue','#34516b'],['Black jeans','Black','#252525'],['Brown jeans','Brown','#79563e'],['Cream jeans','Cream','#e5d9bd'],['Cream trousers','Cream','#e5d9bd'],['Beige trousers 1','Beige','#c3af91'],['Beige trousers 2','Beige','#d6c8af'],['White trousers','White','#f7f6f0'],['Grey trousers','Grey','#85878b']];for(const [name,color,shade] of entries){const jeans=name.includes('jeans');items.push({...newItem('Bottom'),name,color,shade,kind:jeans?'Jeans':'Trousers',fabric:jeans?'Denim':'Other',formal:jeans?1:3})}}
 return {items,wear:[],inspiration:[],profile:{height:165,proportions:true,city:'Champaign, IL',dark:false,style:'Smart casual',temperature:18},feedback:{},saved:[]}
}
export const colorOf=(item:Item)=>item.shade||palette[item.color];
export const styleKey=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
