import type {Inspiration,Occasion} from './model.ts';

export interface CuratedLook extends Inspiration {
  asset: string;
  photographer: string;
  sourceUrl: string;
  occasion: Occasion;
}

export const earthyLooks: CuratedLook[] = [
  {id:'earth-forest-khaki',title:'Forest green & khaki',style:'Smart casual',occasion:'Date',colors:['Green','Beige','Black'],notes:'Deep green button-down, tailored khaki chinos, black belt and loafers. Keep the shirt tucked and choose a comfortable tapered fit.',asset:'forest-khaki.jpg',photographer:'Jaime Blanchart',sourceUrl:'https://www.pexels.com/photo/man-standing-in-green-shirt-belt-and-pants-20559703/'},
  {id:'earth-espresso-sand',title:'Espresso & sand',style:'Smart casual',occasion:'Date',colors:['Brown','Beige'],notes:'Chocolate button-down, sand chinos and brown lace-up boots. Roll the sleeves neatly and keep the trousers free of excess stacking.',asset:'espresso-sand.jpg',photographer:'Jaswant Shekhawat',sourceUrl:'https://www.pexels.com/photo/brunette-man-in-shirt-15059443/'},
  {id:'earth-coffee-knit',title:'Coffee-knit minimalism',style:'Minimalist',occasion:'Date',colors:['Brown','Beige','Black'],notes:'Textured coffee sweater, beige straight trousers and black leather shoes. A simple tonal outfit with a refined texture contrast.',asset:'coffee-knit.jpg',photographer:'BULE',sourceUrl:'https://www.pexels.com/photo/stylish-man-in-neutral-outfit-on-wooden-background-29891445/'},
  {id:'earth-cream-olive',title:'Cream & muted olive',style:'Korean relaxed',occasion:'Casual',colors:['Cream','Olive','Brown','Black'],notes:'Cream collarless shirt, muted olive trousers and dark lace-ups. Relaxed but neat proportions; finish with a brown bag or watch.',asset:'cream-olive.jpg',photographer:'Ravi Sharma',sourceUrl:'https://www.pexels.com/photo/man-in-beige-shirt-and-olive-pants-standing-at-a-colonnade-17292985/'},
  {id:'earth-heritage-blazer',title:'Heritage brown tailoring',style:'Old money',occasion:'Date',colors:['Brown','Beige','White','Black'],notes:'Checked brown blazer, plain light tee, golden-beige trousers and black loafers. Let the jacket be the sole pattern.',asset:'heritage-blazer.jpg',photographer:'Elina Volkova',sourceUrl:'https://www.pexels.com/photo/a-man-in-brown-suit-jacket-and-beige-pants-12056641/'},
  {id:'earth-camel-black',title:'Camel & midnight',style:'Winter layering',occasion:'Date',colors:['Brown','Black'],notes:'Camel textured jacket, black high-neck knit, black jeans and dark boots. Use the jacket as the warm focal point; add weather protection if needed.',asset:'camel-black.jpg',photographer:'Jyron Barclay',sourceUrl:'https://www.pexels.com/photo/stylish-man-walking-in-urban-setting-37215403/'},
  {id:'earth-striped-polo',title:'Retro olive stripes',style:'Old money',occasion:'Smart casual',colors:['Olive','Cream','Beige','Black'],notes:'Vertical striped short-sleeve shirt, pleated neutral trousers and black leather shoes. Keep the trousers solid and the belt understated.',asset:'striped-polo.jpg',photographer:'August de Richelieu',sourceUrl:'https://www.pexels.com/photo/a-man-in-stripe-polo-shirt-and-brown-pants-7433128/'},
  {id:'earth-ivory-blazer',title:'Ivory & black evening',style:'Evening',occasion:'Date',colors:['Cream','Black'],notes:'Ivory blazer over a black crewneck, dark trousers and polished boots. Sharp contrast for an evening dinner or event.',asset:'ivory-blazer.jpg',photographer:'Gursher Gill',sourceUrl:'https://www.pexels.com/photo/man-with-beard-standing-in-white-suit-20037227/'},
  {id:'earth-cream-tailoring',title:'Soft stone tailoring',style:'Monochrome',occasion:'Party',colors:['Cream','Beige','White'],notes:'Cream blazer, white high-neck top, light trousers and neutral sneakers. Balance the relaxed footwear with deliberate tailoring.',asset:'cream-tailoring.jpg',photographer:'Bruno Casttro',sourceUrl:'https://www.pexels.com/photo/elegant-man-in-stylish-cream-suit-fashion-portrait-29242239/'},
  {id:'earth-olive-leather',title:'Olive leather & ecru',style:'Streetwear',occasion:'Casual',colors:['Olive','Cream','Beige','Brown'],notes:'Olive leather jacket, cream top, light jeans and tan boots. Try straighter trousers and a clean hem for a more compact silhouette.',asset:'olive-leather.jpg',photographer:'Bruno Casttro',sourceUrl:'https://www.pexels.com/photo/confident-man-in-green-leather-jacket-portrait-36344664/'},
];

export const findCuratedLook = (id:string) => earthyLooks.find(look=>look.id===id);
export const curatedImage = (look:CuratedLook) => import.meta.env.BASE_URL+'inspiration/'+look.asset;
export function toSavedReference(look:CuratedLook):Inspiration {
  return {id:look.id,title:look.title,style:look.style,colors:[...look.colors],notes:look.notes};
}
