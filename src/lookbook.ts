import {trenchRecipes} from "./trenchLookbook.ts";
import {expandedRecipes} from "./expandedLookbook.ts";
import {colorMatches,matchesKind,baseKind,sleeveOf} from "./model.ts";
import type {Category,Color,Inspiration,Item,Occasion,SleeveLength} from './model.ts';

export const lookCategories=['Casual','Date','Party','Vacation','Winter'] as const;
export type LookCategory=typeof lookCategories[number];
export interface LookPiece {category:Category;color:Color;kind:string;label:string;fabric?:string;sleeveLength?:SleeveLength}
export interface Recipe extends Inspiration {category:LookCategory;occasion:Occasion;pieces:LookPiece[];tip:string}
type PieceSpec=[Color,string,string,string?];
type Row=[string,string,PieceSpec,PieceSpec,PieceSpec,PieceSpec?,string?];
const p=(category:Category,spec:PieceSpec):LookPiece=>({category,color:spec[0],kind:spec[1],label:spec[2],fabric:spec[3]});
const options:Record<LookCategory,Row[]>={
Casual:[
['Olive campus classic','Campus casual',['Olive','T-shirt','Olive crewneck tee'],['Beige','Chinos','Sand chinos'],['White','Sneakers','Clean white sneakers']],
['Coffee & cream','Minimalist',['Brown','Sweater','Coffee crewneck knit'],['Cream','Jeans','Cream straight jeans'],['White','Sneakers','Off-white sneakers']],
['White-on-denim','Classic denim',['White','T-shirt','White heavyweight tee'],['Blue','Jeans','Straight blue denim'],['Brown','Boots','Brown suede boots']],
['Sandstone layers','Smart casual',['Cream','T-shirt','Cream tee'],['Brown','Trousers','Chocolate trousers'],['White','Sneakers','White trainers'],['Beige','Jacket','Sand overshirt']],
['Soft forest','Campus casual',['Green','Polo','Forest pique polo'],['Grey','Trousers','Grey straight trousers'],['White','Sneakers','White low-tops']],
['Espresso minimal','Minimalist',['Brown','T-shirt','Espresso tee'],['Black','Jeans','Black straight jeans'],['Black','Sneakers','Black minimalist sneakers']],
['Sunday stripes','Old money',['Cream','Polo','Cream striped polo'],['Olive','Chinos','Olive chinos'],['Brown','Loafers','Brown suede loafers']],
['Blue & oatmeal','Classic denim',['Cream','Sweater','Oatmeal sweater'],['Navy','Jeans','Dark-rinse jeans'],['Brown','Boots','Tan desert boots']],
['Olive utility','Streetwear',['White','T-shirt','White tee'],['Olive','Trousers','Olive cargo trousers'],['Cream','Sneakers','Cream sneakers'],['Brown','Jacket','Brown workwear jacket']],
['Neat navy','Smart casual',['Navy','Polo','Navy polo'],['Cream','Trousers','Cream pleated trousers'],['Brown','Loafers','Chocolate loafers']],
['Stone & ink','Minimalist',['Grey','T-shirt','Stone grey tee'],['Black','Trousers','Black tapered trousers'],['White','Sneakers','White leather sneakers']],
['Relaxed sage','Korean relaxed',['Olive','Shirt','Soft sage shirt'],['Cream','Trousers','Cream relaxed trousers'],['Black','Sneakers','Black low-profile sneakers']],
['Clay weekend','Campus casual',['Orange','T-shirt','Muted rust tee'],['Beige','Jeans','Beige straight jeans'],['Cream','Sneakers','Cream canvas sneakers']],
['Denim & tan','Classic denim',['Blue','Shirt','Blue chambray shirt'],['Brown','Chinos','Tan chinos'],['Brown','Boots','Suede desert boots']],
['Warm grey','Minimalist',['Grey','Sweater','Warm grey half-zip'],['Cream','Jeans','Ecru jeans'],['Black','Sneakers','Black sneakers']],
['Clean campus','Campus casual',['White','Shirt','White oxford'],['Navy','Chinos','Navy chinos'],['White','Sneakers','White trainers']],
['Forest layering','Streetwear',['Cream','Hoodie','Cream hoodie'],['Black','Jeans','Black jeans'],['White','Sneakers','White skate sneakers'],['Olive','Jacket','Olive bomber']],
['Caramel polo','Old money',['Brown','Polo','Caramel knit polo'],['White','Trousers','White straight trousers'],['Brown','Loafers','Brown penny loafers']],
['Muted blue','Korean relaxed',['Blue','Shirt','Dusty blue shirt'],['Beige','Trousers','Beige wide-straight trousers'],['Cream','Sneakers','Cream retro sneakers']],
['Off-duty charcoal','Athleisure',['Grey','Hoodie','Charcoal hoodie'],['Olive','Joggers','Olive joggers'],['Black','Sneakers','Black running sneakers']]
],
Date:[
['Forest dinner','Smart casual',['Green','Shirt','Forest green button-down'],['Beige','Trousers','Sand tailored trousers'],['Brown','Loafers','Chocolate loafers']],
['Mocha evening','Old money',['Brown','Polo','Mocha knit polo'],['Cream','Trousers','Cream pleated trousers'],['Brown','Loafers','Dark brown loafers']],
['Ivory contrast','Evening',['Black','Sweater','Black fine-gauge knit'],['Black','Trousers','Black tailored trousers'],['Black','Boots','Black Chelsea boots'],['Cream','Blazer','Ivory blazer']],
['Rust rendezvous','Smart casual',['Orange','Shirt','Muted terracotta shirt'],['Navy','Trousers','Navy trousers'],['Brown','Loafers','Brown penny loafers']],
['Cafe cream','Old money',['Cream','Polo','Ivory knit polo'],['Brown','Trousers','Espresso trousers'],['Brown','Loafers','Dark suede loafers']],
['Evening olive','Evening',['Olive','Shirt','Olive open-collar shirt'],['Black','Trousers','Black slim-straight trousers'],['Black','Loafers','Black leather loafers']],
['Navy & camel','Smart casual',['Navy','Sweater','Navy merino knit'],['Beige','Trousers','Camel trousers'],['Brown','Boots','Tan suede Chelsea boots']],
['Quiet chocolate','Minimalist',['Brown','Shirt','Chocolate shirt'],['Brown','Trousers','Lighter taupe trousers'],['Black','Loafers','Black loafers']],
['White linen dinner','Summer linen',['White','Shirt','White linen shirt','Linen'],['Olive','Trousers','Olive tailored trousers'],['Brown','Loafers','Brown loafers']],
['Sunset stroll','Smart casual',['Cream','Shirt','Cream textured shirt'],['Navy','Jeans','Dark clean jeans'],['Brown','Boots','Brown suede boots']],
['Stone date','Monochrome',['Beige','Polo','Taupe knit polo'],['Cream','Trousers','Cream trousers'],['Cream','Sneakers','Minimal cream sneakers']],
['Heritage dinner','Old money',['White','T-shirt','Crisp white tee'],['Beige','Trousers','Sand tailored trousers'],['Black','Loafers','Black penny loafers'],['Brown','Blazer','Brown checked blazer']],
['Espresso date','Evening',['Brown','Shirt','Espresso button-down'],['Black','Jeans','Black clean jeans'],['Brown','Boots','Brown Chelsea boots']],
['Soft grey date','Minimalist',['Grey','Sweater','Light grey knit'],['Brown','Trousers','Chocolate tailored trousers'],['Black','Loafers','Black loafers']],
['Sage & ivory','Korean relaxed',['Olive','Shirt','Sage relaxed shirt'],['White','Trousers','Ivory straight trousers'],['Brown','Loafers','Brown loafers']],
['Ink-blue dinner','Smart casual',['Blue','Shirt','Muted blue oxford'],['Grey','Trousers','Charcoal trousers'],['Black','Dress shoes','Black derby shoes']],
['Camel cardigan','Old money',['White','T-shirt','White fitted tee'],['Olive','Trousers','Olive pleated trousers'],['Brown','Loafers','Brown loafers'],['Brown','Cardigan','Camel cardigan']],
['Black & sand','Minimalist',['Black','Polo','Black knit polo'],['Beige','Trousers','Sand tapered trousers'],['Black','Loafers','Black loafers']],
['Cream denim night','Smart casual',['Brown','Sweater','Chocolate knit'],['Cream','Jeans','Cream straight denim'],['Brown','Boots','Suede boots']],
['Tonal forest','Evening',['Green','Shirt','Dark forest shirt'],['Olive','Trousers','Olive tailored trousers'],['Black','Dress shoes','Black derbies']]
],
Party:[
['Velvet espresso','Evening',['Black','Shirt','Black dress shirt'],['Brown','Trousers','Dark chocolate trousers'],['Black','Dress shoes','Black derbies'],['Brown','Blazer','Espresso velvet blazer']],
['Cream event','Modern formal',['White','Shirt','White dress shirt'],['Cream','Trousers','Cream tailored trousers'],['Brown','Dress shoes','Brown oxfords'],['Cream','Blazer','Matching cream blazer']],
['Midnight clean','Evening',['Black','Shirt','Black open-neck shirt'],['Black','Trousers','Black tapered trousers'],['Black','Loafers','Black leather loafers']],
['Olive after dark','Evening',['Olive','Shirt','Deep olive dress shirt'],['Grey','Trousers','Charcoal tailored trousers'],['Black','Boots','Black Chelsea boots']],
['Navy lounge','Modern formal',['White','Shirt','White dress shirt'],['Navy','Trousers','Navy tailored trousers'],['Brown','Dress shoes','Dark brown oxfords'],['Navy','Blazer','Navy blazer']],
['Caramel club','Evening',['Brown','Polo','Caramel knit polo'],['Black','Trousers','Black pleated trousers'],['Black','Loafers','Black loafers']],
['Stone party','Monochrome',['Beige','Shirt','Taupe satin-finish shirt'],['Cream','Trousers','Cream tailored trousers'],['Brown','Loafers','Brown leather loafers']],
['Retro lounge','Old money',['Cream','Polo','Cream retro stripe polo'],['Brown','Trousers','Chocolate pleated trousers'],['Black','Loafers','Black penny loafers']],
['Rust social','Evening',['Orange','Shirt','Burnt-orange dress shirt'],['Black','Trousers','Black tailored trousers'],['Brown','Boots','Dark brown boots']],
['Sable leather','Streetwear',['White','T-shirt','White fitted tee'],['Black','Jeans','Black clean denim'],['Black','Boots','Black Chelsea boots'],['Brown','Jacket','Brown leather jacket']],
['Charcoal reception','Modern formal',['Black','Shirt','Black dress shirt'],['Grey','Trousers','Charcoal trousers'],['Black','Dress shoes','Black derby shoes'],['Grey','Blazer','Charcoal blazer']],
['Olive reception','Smart casual',['Cream','Shirt','Cream oxford'],['Olive','Trousers','Olive tailored trousers'],['Brown','Loafers','Dark brown loafers']],
['Sandstone celebration','Old money',['Blue','Shirt','Pale blue shirt'],['Beige','Trousers','Sand tailored trousers'],['Brown','Loafers','Brown loafers'],['Beige','Blazer','Sand blazer']],
['Espresso tonal','Monochrome',['Brown','Shirt','Deep brown shirt'],['Brown','Trousers','Cocoa trousers'],['Brown','Dress shoes','Espresso dress shoes']],
['Winter-white room','Evening',['Cream','Sweater','Cream fine knit'],['Black','Trousers','Black tailored trousers'],['Black','Boots','Black Chelsea boots']],
['Muted burgundy','Evening',['Red','Shirt','Muted burgundy shirt'],['Grey','Trousers','Charcoal tapered trousers'],['Black','Loafers','Black loafers']],
['Denim cocktail','Smart casual',['White','Shirt','Crisp white shirt'],['Navy','Jeans','Dark rinse denim'],['Brown','Boots','Brown Chelsea boots'],['Brown','Blazer','Brown textured blazer']],
['Ink & olive','Evening',['Black','Polo','Black knit polo'],['Olive','Trousers','Deep olive trousers'],['Black','Loafers','Black loafers']],
['Stone-dressed','Modern formal',['Cream','Shirt','Cream dress shirt'],['Grey','Trousers','Stone-grey trousers'],['Brown','Dress shoes','Brown derby shoes'],['Beige','Blazer','Beige blazer']],
['Navy knit night','Smart casual',['Navy','Polo','Navy knit polo'],['White','Trousers','Ivory tailored trousers'],['Brown','Loafers','Chocolate loafers']]
],
Vacation:[
['Beach linen','Summer linen',['White','Shirt','White linen shirt','Linen'],['Beige','Shorts','Sand tailored shorts'],['Brown','Sandals','Brown leather sandals']],
['Mediterranean morning','Summer linen',['Blue','Shirt','Sky-blue linen shirt','Linen'],['Cream','Trousers','Cream linen trousers','Linen'],['White','Sneakers','White canvas shoes']],
['Resort olive','Summer linen',['Olive','Shirt','Olive linen shirt','Linen'],['Cream','Shorts','Cream shorts'],['Brown','Sandals','Brown sandals']],
['Desert dusk','Weekend travel',['Orange','T-shirt','Muted rust tee'],['Beige','Chinos','Sand lightweight chinos'],['Cream','Sneakers','Cream walking sneakers']],
['Coastal stripe','Old money',['Cream','Polo','Cream striped polo'],['Navy','Shorts','Navy tailored shorts'],['Brown','Loafers','Brown suede loafers']],
['Tropical white','Summer linen',['White','T-shirt','White cotton tee'],['Olive','Shorts','Olive shorts'],['Cream','Sneakers','Cream canvas sneakers']],
['Lake weekend','Weekend travel',['Navy','T-shirt','Navy tee'],['Beige','Shorts','Khaki shorts'],['White','Sneakers','White walking sneakers']],
['Cafe abroad','Smart casual',['Brown','Polo','Brown knit polo'],['White','Chinos','White lightweight chinos'],['Brown','Loafers','Brown loafers']],
['Museum day','Korean relaxed',['Beige','Shirt','Sand relaxed shirt'],['Navy','Trousers','Navy relaxed trousers'],['White','Sneakers','White sneakers']],
['Airport comfort','Weekend travel',['Grey','T-shirt','Grey crewneck tee'],['Olive','Joggers','Olive travel joggers'],['Black','Sneakers','Black walking shoes'],['Beige','Jacket','Light sand jacket']],
['Seaside espresso','Summer linen',['Brown','Shirt','Chocolate linen shirt','Linen'],['White','Shorts','White shorts'],['Brown','Sandals','Leather sandals']],
['City excursion','Weekend travel',['Cream','T-shirt','Cream tee'],['Brown','Chinos','Taupe chinos'],['Cream','Sneakers','Neutral walking shoes']],
['Warm-weather navy','Summer linen',['Navy','Shirt','Navy linen shirt','Linen'],['Beige','Shorts','Beige shorts'],['Brown','Loafers','Brown loafers']],
['Sage escape','Summer linen',['Olive','Polo','Sage polo'],['Cream','Trousers','Cream linen trousers','Linen'],['White','Sneakers','White sneakers']],
['Sunset resort','Summer linen',['Orange','Shirt','Muted terracotta linen shirt','Linen'],['Cream','Trousers','Cream linen trousers','Linen'],['Brown','Sandals','Brown sandals']],
['Riviera lunch','Old money',['White','Polo','White pique polo'],['Brown','Shorts','Tan tailored shorts'],['Brown','Loafers','Brown loafers']],
['Island evening','Summer linen',['Beige','Shirt','Beige linen shirt','Linen'],['Olive','Trousers','Olive lightweight trousers'],['Brown','Sandals','Brown sandals']],
['Train to town','Weekend travel',['Blue','Shirt','Blue chambray shirt'],['Black','Jeans','Black straight jeans'],['White','Sneakers','White walking sneakers']],
['Mountain lodge','Weekend travel',['Cream','Sweater','Cream light knit'],['Brown','Jeans','Brown jeans'],['Brown','Boots','Brown walking boots'],['Olive','Jacket','Olive wind-resistant jacket']],
['Road-trip neutral','Weekend travel',['Brown','T-shirt','Mocha tee'],['Grey','Chinos','Grey comfortable chinos'],['Black','Sneakers','Black walking sneakers']]
],
Winter:[
['Camel over black','Winter layering',['Black','Sweater','Black wool turtleneck','Wool'],['Black','Trousers','Black wool trousers','Wool'],['Black','Boots','Insulated black boots'],['Brown','Coat','Camel wool overcoat','Wool']],
['Oatmeal & espresso','Winter layering',['Cream','Sweater','Oatmeal wool knit','Wool'],['Brown','Trousers','Chocolate wool trousers','Wool'],['Brown','Boots','Insulated brown boots'],['Brown','Coat','Espresso overcoat','Wool']],
['Olive campus coat','Winter layering',['Cream','Hoodie','Cream warm hoodie'],['Navy','Jeans','Dark jeans'],['Brown','Boots','Weatherproof brown boots'],['Olive','Jacket','Insulated olive parka']],
['Charcoal snow day','Winter layering',['Grey','Sweater','Grey wool knit','Wool'],['Black','Trousers','Black thermal trousers'],['Black','Boots','Waterproof insulated boots'],['Black','Jacket','Black insulated puffer']],
['Cream & forest','Winter layering',['Green','Sweater','Forest wool sweater','Wool'],['Cream','Trousers','Cream warm trousers'],['Brown','Boots','Brown winter boots'],['Brown','Coat','Camel overcoat','Wool']],
['Navy heritage','Winter layering',['Navy','Sweater','Navy cable knit','Wool'],['Beige','Trousers','Beige wool trousers','Wool'],['Brown','Boots','Brown insulated boots'],['Navy','Coat','Navy wool coat','Wool']],
['Cocoa weekend','Winter layering',['Brown','Hoodie','Chocolate hoodie'],['Black','Jeans','Black straight denim'],['Black','Boots','Black winter boots'],['Beige','Jacket','Sand insulated puffer']],
['Sage city snow','Winter layering',['Olive','Sweater','Olive ribbed wool knit','Wool'],['Grey','Trousers','Charcoal wool trousers','Wool'],['Black','Boots','Black weatherproof boots'],['Grey','Coat','Grey wool topcoat','Wool']],
['Ivory winter date','Winter layering',['Cream','Sweater','Ivory merino turtleneck','Wool'],['Black','Trousers','Black wool trousers','Wool'],['Brown','Boots','Chocolate Chelsea boots'],['Brown','Coat','Dark brown overcoat','Wool']],
['Midnight navy','Winter layering',['Navy','Sweater','Navy high-neck sweater','Wool'],['Grey','Trousers','Grey wool trousers','Wool'],['Black','Boots','Black insulated boots'],['Black','Coat','Black wool coat','Wool']],
['Sandstone puffer','Winter layering',['Brown','Sweater','Mocha thick sweater'],['Beige','Chinos','Warm khaki chinos'],['Brown','Boots','Tan winter boots'],['Cream','Jacket','Cream insulated puffer']],
['Forest lodge','Winter layering',['Green','Sweater','Dark green thick knit','Wool'],['Brown','Jeans','Chocolate jeans'],['Brown','Boots','Brown snow boots'],['Olive','Jacket','Olive insulated jacket']],
['Denim winter','Winter layering',['Grey','Hoodie','Grey warm hoodie'],['Blue','Jeans','Blue straight denim'],['Black','Boots','Black waterproof boots'],['Brown','Jacket','Brown shearling-style jacket']],
['Rust alpine','Winter layering',['Orange','Sweater','Muted rust wool sweater','Wool'],['Navy','Trousers','Navy warm trousers'],['Brown','Boots','Brown insulated boots'],['Beige','Coat','Sand wool overcoat','Wool']],
['Black & taupe','Winter layering',['Black','Sweater','Black merino sweater','Wool'],['Beige','Trousers','Taupe wool trousers','Wool'],['Black','Boots','Black Chelsea boots'],['Grey','Coat','Charcoal overcoat','Wool']],
['Warm cream denim','Winter layering',['Cream','Sweater','Cream chunky knit','Wool'],['Navy','Jeans','Dark straight denim'],['Brown','Boots','Brown lined boots'],['Olive','Jacket','Olive insulated parka']],
['Monochrome cocoa','Winter layering',['Brown','Sweater','Deep espresso turtleneck','Wool'],['Brown','Trousers','Lighter cocoa wool trousers','Wool'],['Brown','Boots','Brown weatherproof boots'],['Brown','Coat','Camel wool coat','Wool']],
['Winter night out','Winter layering',['Black','Sweater','Black fine wool knit','Wool'],['Grey','Trousers','Charcoal tailored wool trousers','Wool'],['Black','Boots','Black winter Chelsea boots'],['Navy','Coat','Navy tailored overcoat','Wool']],
['Frosted forest','Winter layering',['Cream','Sweater','Ivory cable knit','Wool'],['Olive','Trousers','Olive warm trousers'],['Brown','Boots','Brown insulated boots'],['Black','Jacket','Black insulated jacket']],
['Quiet winter tailoring','Winter layering',['Grey','Sweater','Light grey turtleneck','Wool'],['Cream','Trousers','Cream wool trousers','Wool'],['Brown','Boots','Brown lined boots'],['Beige','Coat','Taupe wool overcoat','Wool']]
]};
const occasionFor:Record<LookCategory,Occasion>={Casual:'Casual',Date:'Date',Party:'Party',Vacation:'Travel',Winter:'Outdoor'};
const tipFor:Record<LookCategory,string>={Casual:'Keep the hem clean and footwear fresh.',Date:'Choose a neat fit, pressed fabric and understated accessories.',Party:'Keep one focal point and match the dress code.',Vacation:'Choose lightweight pieces and comfortable footwear for the destination.',Winter:'Add thermal base layers, warm socks, gloves and a hat as conditions require; check wind, ice and precipitation.'};
const originalRecipes:Recipe[]=lookCategories.flatMap(category=>options[category].map(([title,style,top,bottom,shoe,outer,tip],i)=>{
 const pieces=[p('Top',top),p('Bottom',bottom),p('Shoes',shoe),...(outer?[p('Outerwear',outer)]:[])];
 return {id:'recipe-'+category.toLowerCase()+'-'+String(i+1).padStart(2,'0'),title,style,category,occasion:occasionFor[category],pieces,colors:[...new Set(pieces.map(x=>x.color))],notes:pieces.map(x=>x.label).join(' · '),tip:tip||tipFor[category]};
}));
export const recipes:Recipe[]=[...originalRecipes,...expandedRecipes,...trenchRecipes].map(r=>({...r,pieces:r.pieces.map(p=>p.kind==='Full-sleeve shirt'||p.kind==='Half-sleeve shirt'?{...p,kind:'Shirt',sleeveLength:p.kind==='Full-sleeve shirt'?'Full sleeve' as const:'Half sleeve' as const}:p)}));
export const findRecipe=(id:string)=>recipes.find(x=>x.id===id);
export function pieceMatch(item:Item,piece:LookPiece){
 if(item.category!==piece.category || !item.available)return 0;
 return (item.color===piece.color?50:colorMatches(item.color,piece.color)?40:0)+(matchesKind(item.kind,piece.kind)?(piece.sleeveLength&&sleeveOf(item)!==piece.sleeveLength?20:40):0)+(!piece.fabric||item.fabric===piece.fabric?10:0);
}
export function recipeCoverage(items:Item[],recipe:Recipe){
 return recipe.pieces.map(piece=>({piece,item:items.filter(i=>pieceMatch(i,piece)>=90).sort((a,b)=>Number(b.color===piece.color)-Number(a.color===piece.color)||Number(b.favorite)-Number(a.favorite))[0]}));
}
export const recipeMatch=(items:Item[],recipe:Recipe)=>Math.round(recipe.pieces.reduce((n,piece)=>n+Math.max(0,...items.map(item=>pieceMatch(item,piece))),0)/recipe.pieces.length);

/** Prefer exact garment type and shade while allowing sensible shade-family substitutes. */
export function recipeAffinity(items:Item[],recipe:Recipe){return recipe.pieces.reduce((sum,p)=>sum+Math.max(0,...items.map(i=>pieceMatch(i,p)+(pieceMatch(i,p)>=90&&i.color===p.color?15:0))),0)/recipe.pieces.length;}
