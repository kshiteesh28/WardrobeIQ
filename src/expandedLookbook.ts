import type {Color,Category,Occasion} from './model.ts';
import type {LookPiece,Recipe,LookCategory} from './lookbook.ts';

// Each row is a curated top and five coordinated bottoms; optional outerwear
// changes the visible silhouette, not merely the footwear. No personal IDs.
type Group=[style:string,top:string,bottoms:string,shoe:string,tip:string,outer?:string];
const groups:Record<LookCategory,Group[]>={
 Casual:[
 ['Minimalist','Oatmeal/T-shirt','Black/Cargo pants;Navy/Jeans;Moss/Chinos;Slate/Trousers;Taupe/Jeans','Beige/Sneakers','Keep the tee untucked and the hem above the fly; avoid stacking fabric at the ankle.'],
 ['Streetwear','Black/Oversized T-shirt','Black/Cargo pants;Denim blue/Jeans;Stone/Trousers;Moss/Chinos;Taupe/Jeans','Black/Sneakers','Leave the oversized tee untucked; keep the trousers straight rather than excessively wide.'],
 ['Korean relaxed','Beige/Oversized T-shirt','Black/Jeans;Black/Cargo pants;Navy/Chinos;Slate/Trousers;Denim blue/Jeans','Black/Sneakers','Let the relaxed top drape naturally; keep the waistband and shoe line neat.'],
 ['Classic denim','Rust/T-shirt','Navy/Jeans;Denim blue/Jeans;Black/Jeans;Cream/Chinos;Stone/Chinos','Beige/Sneakers','Make rust the sole accent; keep accessories dark or neutral.'],
 ['Campus casual','Forest green/T-shirt','Cream/Chinos;Taupe/Chinos;Denim blue/Jeans;Black/Cargo pants;Stone/Trousers','Beige/Sneakers','Choose a clean untucked hem and uncomplicated accessories.'],
 ['Smart casual','Stone/Polo','Navy/Chinos;Black/Jeans;Moss/Chinos;Slate/Trousers;Denim blue/Jeans','Beige/Sneakers','Leave one collar button open; tuck into trousers, leave out over denim.'],
 ['Campus casual','Coffee/Sweatshirt','Cream/Chinos;Black/Jeans;Denim blue/Jeans;Slate/Trousers;Stone/Chinos','Beige/Sneakers','Leave ribbed hem at the hip; keep cuffs flat.'],
 ['Streetwear','Mustard/T-shirt','Navy/Jeans;Black/Cargo pants;Slate/Trousers;Denim blue/Jeans;Black/Jeans','Black/Sneakers','Use mustard as the one vivid color; keep the shirt and bottoms free of competing prints.']
 ],
 Date:[
 ['Smart casual','Caramel/Full-sleeve shirt','Cream/Chinos;Navy/Chinos;Slate/Trousers;Black/Jeans;Stone/Trousers','Brown/Dress shoes','Full tuck with tailored trousers; open only the top button and fold sleeves neatly if warm.'],
 ['Old money','Cream/Polo','Moss/Chinos;Navy/Chinos;Slate/Trousers;Taupe/Chinos;Black/Jeans','Brown/Dress shoes','Tuck a longer polo into tailored pants; keep the collar flat and accessories subdued.'],
 ['Smart casual','Oatmeal/Full-sleeve shirt','Navy/Jeans;Black/Jeans;Moss/Chinos;Slate/Trousers;Taupe/Chinos','Brown/Dress shoes','Full tuck into chinos or trousers; leave a short casual hem untucked over jeans.'],
 ['Smart casual','Burgundy/Polo','Stone/Trousers;Slate/Trousers;Navy/Chinos;Cream/Chinos;Black/Jeans','Brown/Dress shoes','Let burgundy lead; keep the collar open by one button and use a restrained watch.'],
 ['Old money','Forest green/Sweater','Cream/Chinos;Navy/Chinos;Slate/Trousers;Stone/Trousers;Black/Jeans','Brown/Dress shoes','Let knit end at the hip; avoid bunching the hem and keep the trousers pressed.'],
 ['Minimalist','Cream/Sweater','Black/Jeans;Slate/Trousers;Navy/Chinos;Moss/Chinos;Taupe/Jeans','Brown/Dress shoes','Balance the pale knit with a darker bottom and a clean shoe.'],
 ['Smart casual','Navy/Full-sleeve shirt','Cream/Chinos;Stone/Trousers;Taupe/Chinos;Slate/Trousers;Moss/Chinos','Brown/Dress shoes','Keep the collar crisp and tuck the shirt into tailored bottoms.'],
 ['Korean relaxed','Stone/Full-sleeve shirt','Black/Jeans;Navy/Chinos;Slate/Trousers;Moss/Chinos;Black/Cargo pants','Black/Sneakers','For a casual cafe date, wear a short straight hem untucked or a neat half tuck if relaxed.']
 ],
 Party:[
 ['Evening','Black/Full-sleeve shirt','Slate/Trousers;Stone/Trousers;Taupe/Chinos;Navy/Chinos;Black/Jeans','Brown/Dress shoes','Keep buttons understated; use a full tuck for trousers and dress to the venue.'],
 ['Evening','Charcoal/Full-sleeve shirt','Cream/Chinos;Black/Jeans;Stone/Trousers;Navy/Chinos;Slate/Trousers','Brown/Dress shoes','Contrast charcoal with the bottom; keep the shirt pressed and wear a discreet watch.'],
 ['Evening','Black/Half-sleeve shirt','Slate/Trousers;Cream/Chinos;Stone/Trousers;Black/Jeans;Taupe/Chinos','Black/Sneakers','For informal parties, let the shirt be the focus; skip additional bold patterns.'],
 ['Evening','Coffee/Half-sleeve shirt','Black/Jeans;Cream/Chinos;Slate/Trousers;Navy/Chinos;Stone/Trousers','Brown/Dress shoes','Choose an open collar and clean waistline; a printed shirt needs neutral bottoms.'],
 ['Smart casual','Navy/Half-sleeve shirt','Cream/Chinos;Slate/Trousers;Stone/Trousers;Taupe/Chinos;Black/Jeans','Brown/Dress shoes','Keep the contrast understated; wear the shirt tucked for a dressier venue.'],
 ['Evening','Burgundy/Sweater','Slate/Trousers;Black/Jeans;Cream/Chinos;Navy/Chinos;Stone/Trousers','Brown/Dress shoes','Keep the knit smooth and use quiet dark accessories.'],
 ['Korean relaxed','Slate/Half-sleeve shirt','Black/Jeans;Stone/Trousers;Navy/Chinos;Cream/Chinos;Taupe/Chinos','Black/Sneakers','Wear a relaxed short hem untucked for a casual party; choose one statement accessory at most.'],
 ['Evening','Cream/Full-sleeve shirt','Black/Jeans;Navy/Chinos;Slate/Trousers;Stone/Trousers;Moss/Chinos','Brown/Dress shoes','Tuck in the shirt, keep one button open and make the look crisp with the dark outer layer.','Black/Jacket']
 ],
 Vacation:[
 ['Summer linen','Orange/Half-sleeve shirt','Navy/Shorts;Black/Shorts;Khaki/Shorts;Cream/Chinos;Stone/Chinos','Beige/Sneakers','Keep any print as the focal point; wear a short hem untucked.'],
 ['Summer linen','Pink/Half-sleeve shirt','Navy/Shorts;Black/Shorts;Khaki/Shorts;Cream/Chinos;Slate/Trousers','Beige/Sneakers','Ground the warm color with neutral bottoms; avoid another bright accent.'],
 ['Summer linen','Cream/Half-sleeve shirt','Navy/Shorts;Black/Shorts;Khaki/Shorts;Moss/Chinos;Stone/Chinos','Beige/Sneakers','Wear the collar relaxed and prioritize airflow; tuck only for restaurant dress codes.'],
 ['Weekend travel','Oatmeal/Half-sleeve shirt','Navy/Shorts;Black/Shorts;Khaki/Shorts;Navy/Chinos;Black/Jeans','Beige/Sneakers','Roll the sleeve only if it lies neatly; keep the hem relaxed.'],
 ['Summer linen','Turquoise/Full-sleeve shirt','Navy/Shorts;Black/Shorts;Cream/Chinos;Stone/Chinos;Slate/Trousers','Beige/Sneakers','Roll sleeves just below the elbow if warm; let turquoise be the only colorful element.'],
 ['Weekend travel','Espresso/T-shirt','Khaki/Shorts;Navy/Shorts;Cream/Chinos;Stone/Chinos;Denim blue/Jeans','Beige/Sneakers','Use light bottoms to lift espresso; choose comfortable footwear for extended walking.'],
 ['Summer linen','Navy/Polo','Khaki/Shorts;Black/Shorts;Stone/Chinos;Cream/Chinos;Taupe/Chinos','Beige/Sneakers','Keep the collar flat, leave one button open; tuck only when the venue calls for it.'],
 ['Weekend travel','White/T-shirt','Khaki/Shorts;Black/Shorts;Navy/Shorts;Black/Cargo pants;Taupe/Jeans','Black/Sneakers','Wear the tee lightly untucked, with a neat waistband and practical shoes.']
 ],
 Winter:[
 ['Winter layering','Coffee/Sweatshirt','Cream/Chinos;Navy/Jeans;Black/Jeans;Slate/Trousers;Stone/Trousers','Black/Boots','Keep the sweatshirt hem relaxed and add thermals in cold conditions.','Charcoal/Coat'],
 ['Winter layering','Oatmeal/Sweatshirt','Black/Jeans;Navy/Chinos;Slate/Trousers;Moss/Chinos;Taupe/Jeans','Brown/Boots','Keep the light knit visible at the neck; fasten the coat outdoors.','Coffee/Coat'],
 ['Winter layering','Forest green/Sweater','Stone/Trousers;Navy/Jeans;Black/Jeans;Slate/Trousers;Cream/Chinos','Black/Boots','Keep the knit fitted enough to layer; add a neutral scarf.','Charcoal/Coat'],
 ['Winter layering','Cream/Sweater','Slate/Trousers;Black/Jeans;Navy/Chinos;Taupe/Jeans;Stone/Trousers','Brown/Boots','Create light-to-dark depth; use a scarf and thermals when needed.','Moss/Coat'],
 ['Winter layering','Burgundy/Sweater','Black/Jeans;Slate/Trousers;Navy/Chinos;Cream/Chinos;Stone/Trousers','Black/Boots','Let burgundy be the accent, with the coat closed in wind.','Charcoal/Coat'],
 ['Winter layering','Red/Sweatshirt','Black/Cargo pants;Black/Jeans;Denim blue/Jeans;Slate/Trousers;Navy/Jeans','Black/Boots','Use red sparingly beneath the dark coat; keep accessories neutral.','Charcoal/Coat'],
 ['Winter layering','Yellow/Hoodie','Black/Cargo pants;Black/Jeans;Navy/Jeans;Slate/Trousers;Taupe/Jeans','Black/Boots','Keep the hood flat at the back unless needed; avoid another vivid color.','Charcoal/Coat'],
 ['Winter layering','Oatmeal/Sweatshirt','Black/Cargo pants;Denim blue/Jeans;Cream/Chinos;Slate/Trousers;Stone/Chinos','Black/Boots','Keep the sweatshirt hem inside the coat; add a warm scarf.','Moss/Coat']
 ]
};
const occasions:Record<LookCategory,Occasion>={Casual:'Casual',Date:'Date',Party:'Party',Vacation:'Travel',Winter:'Outdoor'};
const piece=(category:Category,spec:string):LookPiece=>{const [color,kind]=spec.split('/') as [Color,string];return {category,color,kind,label:color+' '+kind.toLowerCase()}};
export const expandedRecipes:Recipe[]=Object.entries(groups).flatMap(([key,rows])=>{
 const category=key as LookCategory;
 return rows.flatMap(([style,top,bottoms,shoe,tip,outer],g)=>bottoms.split(';').map((bottom,i)=>{
  const pieces=[piece('Top',top),piece('Bottom',bottom),piece('Shoes',shoe),...(outer?[piece('Outerwear',outer)]:[])];
  const title=pieces[0].label+' · '+pieces[1].label+(outer?' · '+pieces[3].label:'');
  return {id:'recipe-'+category.toLowerCase()+'-'+String(21+g*5+i),title,category,occasion:occasions[category],style,pieces,colors:[...new Set(pieces.map(p=>p.color))],notes:pieces.map(p=>p.label).join(' · '),tip:tip+(category==='Winter'?' Weatherproof footwear, warm socks and thermal layers may be necessary; check actual temperatures.':'')};
 }));
});
