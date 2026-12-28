import type {Color,Occasion} from './model.ts';
export interface Style {name:string;description:string;colors:Color[];kinds:string[];occasion:Occasion;formality:number;image?:number;tips:string}
export const styles:Style[]=[
{name:'Old money',description:'Quiet polish and timeless tailoring.',colors:['Navy','Cream','Beige','Brown','White'],kinds:['Polo','Shirt','Sweater','Knit vest','Turtleneck','Chinos','Trousers','Loafers','Dress shoes','Blazer','Cardigan','Trench coat'],occasion:'Smart casual',formality:3,image:0,tips:'Choose clean lines, a textured knit or polo and understated leather footwear.'},
{name:'Smart casual',description:'Effortless structure for everyday plans.',colors:['Olive','White','Beige','Navy','Brown'],kinds:['Shirt','T-shirt','Sweater','Polo','Chinos','Trousers','Sneakers','Dress shoes','Jacket','Overshirt','Cardigan','Blazer','Trench coat'],occasion:'Smart casual',formality:3,image:1,tips:'Balance a relaxed piece with a structured one; keep shoes neat.'},
{name:'Minimalist',description:'A restrained palette, simple silhouettes.',colors:['Black','White','Grey','Cream','Navy'],kinds:['T-shirt','Shirt','Trousers','Sneakers','Coat','Trench coat'],occasion:'Casual',formality:2,image:2,tips:'Use a limited palette and avoid competing patterns.'},
{name:'Korean relaxed',description:'Fluid proportions and refined layers.',colors:['Grey','Blue','Cream','Black','Beige'],kinds:['Shirt','Oversized T-shirt','Sweatshirt','Trousers','Jacket','Sneakers','Cardigan','Overshirt','Knit vest','Trench coat'],occasion:'Casual',formality:2,image:3,tips:'Pair a relaxed shirt with clean straight trousers; balance volume.'},
{name:'Campus casual',description:'Comfortable, practical and put-together.',colors:['Grey','Blue','Navy','White','Black'],kinds:['Sweater','Sweatshirt','Hoodie','Overshirt','Cardigan','Jeans','Cargo pants','T-shirt','Oversized T-shirt','Sneakers','Trench coat'],occasion:'Campus',formality:1,image:4,tips:'Prioritize comfortable footwear and a lightweight layer.'},
{name:'Winter layering',description:'Warm, cohesive and weather-ready.',colors:['Brown','Navy','Grey','Black','Cream'],kinds:['Coat','Sweater','Sweatshirt','Turtleneck','Thermal top','Knit vest','Cardigan','Overshirt','Boots','Trousers','Scarf'],occasion:'Outdoor',formality:2,image:5,tips:'Layer breathable base pieces with insulation and outer protection.'},
{name:'Business casual',description:'Approachable professional polish.',colors:['Navy','White','Grey','Brown','Blue'],kinds:['Shirt','Trousers','Chinos','Blazer','Loafers','Trench coat'],occasion:'Business',formality:3,tips:'Choose a crisp shirt, tailored trousers and understated shoes.'},
{name:'Streetwear',description:'Relaxed shapes and deliberate contrast.',colors:['Black','Grey','White','Olive','Red'],kinds:['Hoodie','Sweatshirt','T-shirt','Oversized T-shirt','Shirt','Overshirt','Jeans','Cargo pants','Joggers','Sneakers','Jacket','Trench coat'],occasion:'Casual',formality:1,tips:'Limit statement pieces to one focal point.'},
{name:'Evening',description:'Understated, elevated after dark.',colors:['Black','Navy','White','Brown','Grey'],kinds:['Shirt','Turtleneck','Trousers','Blazer','Loafers','Dress shoes','Trench coat'],occasion:'Party',formality:4,tips:'Choose darker tones, clean textures and well-maintained footwear.'},
{name:'Summer linen',description:'Airy textures and sun-washed tones.',colors:['Cream','White','Beige','Blue','Olive'],kinds:['Shirt','Polo','T-shirt','Overshirt','Shorts','Chinos','Loafers','Sandals'],occasion:'Casual',formality:2,tips:'Prioritize airflow and natural fabric in warm weather.'},
{name:'Monochrome',description:'Continuous color and varied textures.',colors:['Black','Grey','White','Navy','Cream'],kinds:['T-shirt','Shirt','Trousers','Jeans','Sneakers','Trench coat'],occasion:'Casual',formality:2,tips:'Vary the texture or tone within the same color family.'},
{name:'Classic denim',description:'Reliable denim with thoughtful pairings.',colors:['Blue','Navy','White','Black','Brown'],kinds:['Jeans','T-shirt','Shirt','Jacket','Boots','Sneakers','Trench coat'],occasion:'Casual',formality:1,tips:'Contrast a denim bottom with an uncomplicated top.'},
{name:'Athleisure',description:'Movement-friendly off-duty clothing.',colors:['Black','Grey','White','Navy','Green'],kinds:['Joggers','Hoodie','Sweatshirt','T-shirt','Sneakers'],occasion:'Gym',formality:0,tips:'Choose breathable fabric and footwear suited to movement.'},
{name:'Modern formal',description:'Clean tailoring and restrained details.',colors:['Black','Navy','Grey','White','Brown'],kinds:['Shirt','Trousers','Blazer','Dress shoes','Loafers','Trench coat'],occasion:'Formal',formality:4,tips:'Match formality across all pieces; a blazer alone is not a full suit.'},
{name:'Weekend travel',description:'Versatile layers and practical comfort.',colors:['Olive','Navy','Cream','Grey','Beige'],kinds:['T-shirt','Oversized T-shirt','Sweatshirt','Chinos','Jeans','Cargo pants','Sneakers','Jacket','Trench coat'],occasion:'Travel',formality:1,tips:'Select interchangeable layers, comfortable shoes and easy-care fabrics.'}
];

// Preserve established identifiers in saved outfits and reference recipes; translate labels only.
export const automaticStyle='Auto (recommended)';
const plainLabels:Record<string,string>={
 'Old money':'Classic polished (Old money)','Smart casual':'Smart casual — neat everyday',
 'Minimalist':'Simple neutrals (Minimalist)','Korean relaxed':'Relaxed fit (Korean-inspired)',
 'Campus casual':'College / everyday','Winter layering':'Warm winter layers',
 'Business casual':'Office / business casual','Streetwear':'Streetwear — relaxed and bold',
 'Evening':'Evening / party','Summer linen':'Light summer outfits','Monochrome':'One-color outfits',
 'Classic denim':'Jeans-based casual','Athleisure':'Sporty casual','Modern formal':'Formal / tailored','Weekend travel':'Travel / weekend'
};
export const styleLabel=(name:string)=>plainLabels[name]||name;
export function resolveStyle(name:string,occasion:Occasion,temp:number){
 if(name!==automaticStyle)return name;
 if(['Interview','Formal'].includes(occasion))return 'Modern formal';
 if(occasion==='Business')return 'Business casual';
 if(temp<5)return 'Winter layering';
 if(occasion==='Gym')return 'Athleisure';
 if(['Party','Nightclub'].includes(occasion))return 'Evening';
 if(occasion==='Campus')return 'Campus casual';
 if(occasion==='Travel')return 'Weekend travel';
 if(['Date','Coffee date','Dinner date','Smart casual'].includes(occasion))return 'Smart casual';
 return temp>=25?'Summer linen':'Minimalist';
}
