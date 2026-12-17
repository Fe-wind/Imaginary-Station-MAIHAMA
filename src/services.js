export const CYCLE=144;
export const TOKYO_ARRIVAL=16;
export function tokyoService(cycle){
 if(cycle<=0)return 'express';
 if(cycle===1)return 'pass';
 return 'local';
}
export function localArrivalAfter(time,lead=8){
 const first=TOKYO_ARRIVAL+2*CYCLE-lead;
 return first+CYCLE*Math.max(0,Math.ceil((time-first)/CYCLE));
}
export function localBoardTime(time){
 const first=TOKYO_ARRIVAL+2*CYCLE+3.1;
 return first+CYCLE*Math.max(0,Math.ceil((time-first)/CYCLE));
}
