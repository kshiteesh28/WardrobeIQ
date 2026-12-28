/** Independent pairwise votes. Long sleeves or a button front alone never establish outerwear. */
export const shirtRolePrompts=[
 'ordinary collared button-front shirt worn as a top, including a full length sleeve dress shirt, casual button-up or flannel shirt',
 'heavy structured shirt jacket or overshirt explicitly designed as an outer layer, thick fabric, roomy jacket cut',
 'garment construction obscured or ambiguous'
] as const;
export const shirtConstructionPrompts=[
 'light or medium weight regular button-up shirt construction, ordinary shirt cuffs and hem',
 'substantial jacket-weight material with structured outerwear construction, reinforced patch pockets and roomy shirt jacket silhouette',
 'fabric thickness and construction cannot be seen clearly'
] as const;
type Vote={label:string;score:number};
function vote(votes:Vote[],prompts:readonly string[]){
 const scores=prompts.map((label,index)=>({index,score:votes.find(v=>v.label===label)?.score||0})).sort((a,b)=>b.score-a.score);
 return scores[0].index!==2&&scores[0].score>=.66&&scores[0].score-scores[1].score>=.24?scores[0].index:undefined;
}
export function resolveShirtRole(role:Vote[],construction:Vote[]):'shirt'|'overshirt'|undefined{
 const a=vote(role,shirtRolePrompts),b=vote(construction,shirtConstructionPrompts);
 if(a===1&&b===1)return 'overshirt';
 if(a===0&&b!==1||b===0&&a!==1)return 'shirt';
 return undefined;
}
