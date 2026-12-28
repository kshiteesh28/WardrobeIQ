export const categories = ['Top','Bottom','Shoes','Outerwear','Accessory','Unclassified'] as const;
export type Category = typeof categories[number];
export const baseColors = ['White','Cream','Beige','Grey','Black','Navy','Blue','Brown','Olive','Green','Red','Pink','Purple','Yellow','Orange'] as const;
const additionalColors = ['Ivory','Off-white','Oatmeal','Sand','Khaki','Taupe','Camel','Tan','Caramel','Chocolate','Espresso','Coffee','Rust','Terracotta','Copper','Mustard','Gold','Butter yellow','Burgundy','Maroon','Wine','Coral','Salmon','Dusty pink','Blush','Lavender','Plum','Lilac','Sky blue','Powder blue','Denim blue','Royal blue','Teal','Turquoise','Mint','Sage','Moss','Forest green','Emerald','Charcoal','Slate','Silver','Stone'] as const;
export const colors = [...baseColors,...additionalColors] as const;
export type Color = typeof colors[number];
export type BaseColor=typeof baseColors[number];
export const palette:Record<Color,string> = {White:'#f9f8f4',Cream:'#e5d9bd',Beige:'#c0ad8e',Grey:'#838480',Black:'#262626',Navy:'#263b52',Blue:'#769ab8',Brown:'#835c42',Olive:'#77764a',Green:'#377c60',Red:'#a23a35',Pink:'#d2a1aa',Purple:'#84719d',Yellow:'#d6b65a',Orange:'#c7723e',Ivory:'#ffffe6','Off-white':'#ecece4',Oatmeal:'#d4c8af',Sand:'#d7ba91',Khaki:'#a79a68',Taupe:'#978575',Camel:'#bd8e59',Tan:'#cb9c74',Caramel:'#a96d37',Chocolate:'#59372c',Espresso:'#3b2823',Coffee:'#6b4837',Rust:'#ad4f30',Terracotta:'#c66b50',Copper:'#b67b50',Mustard:'#b39a2d',Gold:'#ccaa48','Butter yellow':'#f2e2a1',Burgundy:'#722e40',Maroon:'#55262b',Wine:'#8f365b',Coral:'#e27b70',Salmon:'#e8a093','Dusty pink':'#b97f88',Blush:'#e8b9b9',Lavender:'#b9aad5',Plum:'#643b61',Lilac:'#c8a3ce','Sky blue':'#87bce0','Powder blue':'#b4cbdc','Denim blue':'#466583','Royal blue':'#304eaa',Teal:'#25777b',Turquoise:'#57b9b5',Mint:'#a9d5b6',Sage:'#a1ae8b',Moss:'#68754b','Forest green':'#244c38',Emerald:'#147e58',Charcoal:'#45474b',Slate:'#687784',Silver:'#b9babe',Stone:'#b4afa2'};
const families:Record<typeof additionalColors[number],BaseColor>={Ivory:'Cream','Off-white':'White',Oatmeal:'Cream',Sand:'Beige',Khaki:'Olive',Taupe:'Beige',Camel:'Brown',Tan:'Brown',Caramel:'Brown',Chocolate:'Brown',Espresso:'Brown',Coffee:'Brown',Rust:'Orange',Terracotta:'Orange',Copper:'Orange',Mustard:'Yellow',Gold:'Yellow','Butter yellow':'Yellow',Burgundy:'Red',Maroon:'Red',Wine:'Red',Coral:'Pink',Salmon:'Pink','Dusty pink':'Pink',Blush:'Pink',Lavender:'Purple',Plum:'Purple',Lilac:'Purple','Sky blue':'Blue','Powder blue':'Blue','Denim blue':'Blue','Royal blue':'Blue',Teal:'Green',Turquoise:'Blue',Mint:'Green',Sage:'Olive',Moss:'Olive','Forest green':'Green',Emerald:'Green',Charcoal:'Grey',Slate:'Grey',Silver:'Grey',Stone:'Beige'};
export const colorFamily=(color:Color):BaseColor=>families[color as keyof typeof families]||color as BaseColor;
export const colorMatches=(a:Color,b:Color)=>a===b||colorFamily(a)===colorFamily(b);
export const kinds:Record<Category,string[]> = {Top:['T-shirt','Oversized T-shirt','Shirt','Full-sleeve shirt','Half-sleeve shirt','Polo','Sweater','Sweatshirt','Hoodie','Knit vest','Turtleneck','Thermal top','Other'],Bottom:['Jeans','Trousers','Chinos','Cargo pants','Shorts','Joggers','Thermal pants','Other'],Shoes:['Sneakers','Loafers','Boots','Dress shoes','Sandals','Other'],Outerwear:['Jacket','Blazer','Coat','Trench coat','Cardigan','Overshirt','Other'],Accessory:['Belt','Watch','Scarf','Hat','Bag','Gloves','Sunglasses','Other'],Unclassified:['Other']};
export const occasions=['Campus','Casual','Smart casual','Interview','Business','Date','Coffee date','Dinner date','Party','Nightclub','Formal','Travel','Outdoor','Gym'] as const;
export type Occasion=typeof occasions[number];
export const fits=['Slim','Regular','Relaxed','Oversized','Tailored'] as const;
export type Fit=typeof fits[number];
export const fabrics=['Cotton','Denim','Linen','Wool','Leather','Synthetic','Other'] as const;
export const patterns=['Solid','Striped','Checked','Printed','Textured','Graphic','Floral','Paisley','Geometric','Abstract','Polka dot','Animal print','Camouflage','Color block','Embroidered','Unknown'] as const;
export const analysisVersion=2;
export const shirtKinds=['Shirt','Full-sleeve shirt','Half-sleeve shirt'] as const;
export const baseKind=(kind:string)=>shirtKinds.includes(kind as typeof shirtKinds[number])?'Shirt':kind;
export const matchesKind=(actual:string,target:string)=>actual===target||target==='Shirt'&&baseKind(actual)==='Shirt';
export const shirtKindFromSleeve=(sleeve?:string)=>sleeve==='long'?'Full-sleeve shirt':sleeve==='short'?'Half-sleeve shirt':'Shirt';
export type VisualTrait='minimal'|'tailored'|'relaxed'|'sporty'|'heritage'|'statement';
export interface VisualAnalysis {
 version:number;
 shirtSleeveChecked?:boolean;
 traits?:Partial<Record<VisualTrait,number>>;
 neckline?:string; sleeve?:string; collar?:string; cut?:string; length?:string; rise?:string; texture?:string; weight?:string; details?:string; patternScale?:string; patternIntensity?:number;
}
export interface Item {analysis?:VisualAnalysis;detectedColors?:{color:Color;hex:string;share:number}[];recognition?:'vision'|'color-only';recognitionNote?:string;id:string;name:string;category:Category;kind:string;color:Color;shade?:string;fit:Fit;fabric:string;pattern:string;warmth:number;formal:number;favorite:boolean;available:boolean;price:number;notes:string;photo?:string;imagePath?:string;created:string}
export const layeringModes=['Auto','Layered','Minimal layers'] as const;
export type LayeringMode=typeof layeringModes[number];
export interface OutfitPiece {id:string;role:'Base'|'Midlayer'|'Outer layer'|'Bottom'|'Shoes'|'Accessory'|'Thermal top'|'Thermal pants';wear?:string}
export interface OutfitAlternative {fromId:string;toId:string;role:OutfitPiece['role'];wear?:string;score:number}
export interface Outfit {alternateLooks?:Outfit[];alternatives?:OutfitAlternative[];pieces?:OutfitPiece[];breakdown?:Record<string,number>;ids:string[];score:number;style:string;occasion:Occasion;reasons:string[];missing:string[]}
export interface Wear {id:string;date:string;ids:string[];style:string;rating:number;occasion:Occasion;planned:boolean}
export interface Inspiration {analysis?:VisualAnalysis;id:string;title:string;style:string;colors:Color[];notes:string;photo?:string;imagePath?:string}
export interface Profile {height:number;proportions:boolean;city:string;dark:boolean;style:string;temperature:number}
export interface State {taste?:Record<string,number>;items:Item[];wear:Wear[];inspiration:Inspiration[];profile:Profile;feedback:Record<string,number>;saved:Outfit[]}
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

// Preserve legacy garments while retiring unsupported labels; do not guess a new type.
export const isThermalTop=(i:Item)=>i.category==='Top'&&(i.kind==='Thermal top'||/\bthermal (?:shirt|top|undershirt)\b/i.test(i.name));
export const isThermalPants=(i:Item)=>i.category==='Bottom'&&(i.kind==='Thermal pants'||/\b(?:thermal (?:pants?|leggings|trousers|bottoms?)|long johns)\b/i.test(i.name));
export const hasShirtCollar=(i:Item)=>baseKind(i.kind)==='Shirt'&&!['crew neck','v-neck','Henley','high neck'].includes(i.analysis?.neckline||'')&&i.analysis?.collar!=='none';
export function normalizeGarmentType(item:Item):Item{
 if(isThermalPants(item)&&item.kind!=='Thermal pants')return {...item,kind:'Thermal pants'};
 if(isThermalTop(item)&&item.kind!=='Thermal top')return {...item,kind:'Thermal top'};
 if(item.category==='Outerwear'&&item.kind==='Coat'&&/\btrench[ -]coat\b/i.test(item.name))return {...item,kind:'Trench coat'};
 if(item.category!=='Top')return item;
 if(item.kind==='Tank')return {...item,kind:'Other'};
 if(item.kind==='Shirt'&&item.analysis?.shirtSleeveChecked){const kind=shirtKindFromSleeve(item.analysis.sleeve);if(kind!=='Shirt')return {...item,kind};}
 if(item.kind==='Oversized T-shirt'&&item.fit!=='Oversized')return {...item,fit:'Oversized'};
 if(item.kind==='T-shirt'&&item.fit==='Oversized')return {...item,kind:'Oversized T-shirt'};
 return item;
}
export function normalizeWardrobeTypes(state:State):State{
 const items=state.items.map(normalizeGarmentType);
 return items.some((item,i)=>item!==state.items[i])?{...state,items}:state;
}
