// Metres; all contacts use the walking cylinder's radius, not a camera trigger.
export const BODY_R=.23, EYE=1.49, FLOOR=.04;
export const TRAIN_X=-7.15, DECK_EDGE=-5.50, BODY_EDGE=TRAIN_X+1.467;
const DOORS=[-7.2,-2.4,2.4,7.2];
export const doorWidth=1.30, carPitch=20;
export function coach(z){
 const i=Math.min(7,Math.max(0,Math.round((130-z)/carPitch)));
 return {i,center:130-i*carPitch};
}
export function nearestDoor(z,reached=.65-BODY_R){
 const {center}=coach(z);
 for(const q of DOORS){const d=center+q;if(Math.abs(z-d)<=reached)return d;}
 return null;
}
export function cabin(x,z,open=false){
 const local=x-TRAIN_X, {i,center}=coach(z), q=z-center;
 // Cab bulkhead on the end-facing half of each leading/trailing coach.
 const lo=i===7?-7.938:-9.55, hi=i===0?7.938:9.55;
 if(q<lo+BODY_R||q>hi-BODY_R)return false;
 // Between seats, use the actual projecting handrail. The vestibule widens
 // at each door, including opposite windows while the platform side is shut.
 const door=nearestDoor(z)!==null;
 const half=(door?1.348:.762)-BODY_R;
 if(local < -half)return false;
 return local<=half || (open&&door&&x<=DECK_EDGE+BODY_R);
}
/* Exported separately so contact geometry can be tested without WebGL. */
export function contact(x,z,aboard,docked,solid){
 if(aboard){
  if(docked&&x>=DECK_EDGE&&nearestDoor(z)!==null&&!solid(x,z))return 'platform';
  return cabin(x,z,docked)?'cabin':null;
 }
 if(x>=DECK_EDGE+BODY_R&&!solid(x,z))return 'platform';
 if(!docked||nearestDoor(z)===null||solid(x,z))return null;
 if(x>=BODY_EDGE)return 'platform';
 return cabin(x,z,true)?'cabin':null;
}
