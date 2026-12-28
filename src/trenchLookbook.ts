import type {Color,Occasion} from './model.ts';
import type {Recipe,LookCategory,LookPiece} from './lookbook.ts';
type Row=[LookCategory,Occasion,string,string,string,string,string,string];
const rows:Row[]=[
 ['Casual','Casual','Charcoal trench · clean denim','Classic denim','Oatmeal/T-shirt','Denim blue/Jeans','Beige/Sneakers','Wear the trench open; keep the tee hem neat and jeans at a clean ankle line.'],
 ['Casual','Casual','Charcoal trench · monochrome city','Monochrome','Black/T-shirt','Black/Jeans','Black/Sneakers','Keep the coat open to show the dark column; use minimal accessories.'],
 ['Casual','Campus','Charcoal trench · coffee knit','Campus casual','Coffee/Sweatshirt','Navy/Jeans','Beige/Sneakers','Let the sweatshirt sit naturally at the waist; leave the coat open in mild weather.'],
 ['Date','Smart casual','Charcoal trench · creamy knit','Old money','Cream/Sweater','Slate/Trousers','Brown/Dress shoes','Let the knit hem sit at the hip and wear the coat open; keep the trouser break slight.'],
 ['Date','Dinner date','Charcoal trench · caramel tailoring','Smart casual','Caramel/Full-sleeve shirt','Cream/Chinos','Brown/Dress shoes','Full tuck the shirt, one button open, cuffs down; tie a belt loosely if present.'],
 ['Date','Coffee date','Charcoal trench · forest and stone','Smart casual','Forest green/Sweater','Stone/Trousers','Brown/Dress shoes','Keep the knit untucked and show the contrasting trousers beneath an open coat.'],
 ['Party','Party','Charcoal trench · burgundy after dark','Evening','Burgundy/Sweater','Black/Jeans','Brown/Dress shoes','Keep the burgundy as the focal point; remove the coat indoors.'],
 ['Party','Party','Charcoal trench · clean black shirt','Evening','Black/Full-sleeve shirt','Slate/Trousers','Brown/Dress shoes','Full tuck and keep collar flat; wear the coat open for a sharp silhouette.'],
 ['Party','Nightclub','Charcoal trench · navy and cream','Evening','Navy/Half-sleeve shirt','Cream/Chinos','Black/Sneakers','Keep the shirt as the focal point; choose clean sneakers if the venue permits.'],
 ['Vacation','Travel','Charcoal trench · understated travel','Weekend travel','Navy/Polo','Taupe/Chinos','Beige/Sneakers','Keep the collar neat; stay comfortable for walking and use the trench only when cool.'],
 ['Vacation','Travel','Charcoal trench · stone and dark denim','Weekend travel','Stone/T-shirt','Black/Jeans','Black/Sneakers','Use an open coat for a clean vertical line; avoid dragging hems.'],
 ['Vacation','Smart casual','Charcoal trench · city restaurant','Smart casual','Oatmeal/Full-sleeve shirt','Moss/Chinos','Brown/Dress shoes','Tuck the shirt into chinos and smooth the waist; close the trench outdoors only if needed.']
];
const piece=(category:LookPiece['category'],value:string):LookPiece=>{const [color,kind]=value.split('/') as [Color,string];return {category,color,kind,label:color+' '+kind.toLowerCase()}};
export const trenchRecipes:Recipe[]=rows.map(([category,occasion,title,style,top,bottom,shoe,tip],index)=>{
 const pieces=[piece('Top',top),piece('Bottom',bottom),piece('Shoes',shoe),piece('Outerwear','Charcoal/Trench coat')];
 return {id:'recipe-trench-'+String(index+1).padStart(2,'0'),category,occasion,title,style,pieces,colors:[...new Set(pieces.map(p=>p.color))],notes:pieces.map(p=>p.label).join(' · '),tip:tip+' Best for cool transitional weather; a light trench is not a substitute for an insulated winter coat.'};
});
