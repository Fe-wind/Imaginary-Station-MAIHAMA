// Gameplay timings in seconds, not certified measurements of a specific train.
export const OPEN_TRAVEL=2.5, CLOSE_TRAVEL=3.2, BELL_DURATION=3.2;
export const OPEN_DELAY=.45, INTERLOCK=.60;
export const CLOSE_LEAD=CLOSE_TRAVEL+INTERLOCK;
export const OPEN_END=OPEN_DELAY+OPEN_TRAVEL;
// Constant speed through most of the stroke, with acceleration and damping
// at the ends. Position and velocity agree at each join.
export function doorTravel(t){
 const u=Math.max(0,Math.min(1,t)), edge=.18, length=1-edge;
 if(u<edge)return u*u/(2*edge*length);
 if(u>1-edge)return 1-(1-u)*(1-u)/(2*edge*length);
 return (u-edge*.5)/length;
}
export function stopDoors(age,dwell=Infinity,delay=OPEN_DELAY){
 const beginClose=dwell-CLOSE_LEAD, beginBell=beginClose-BELL_DURATION, endOpen=delay+OPEN_TRAVEL;
 if(age<delay)return {door:0,doorState:'closed',canCross:false};
 if(age<endOpen)return {door:doorTravel((age-delay)/OPEN_TRAVEL),doorState:'opening',canCross:false,cue:'opening',cueAge:age-delay,cueDuration:OPEN_TRAVEL};
 if(age<beginBell)return {door:1,doorState:'open',canCross:true};
 if(age<beginClose)return {door:1,doorState:'bell',canCross:true,cue:'bell',cueAge:age-beginBell,cueDuration:BELL_DURATION};
 if(age<beginClose+CLOSE_TRAVEL)return {door:1-doorTravel((age-beginClose)/CLOSE_TRAVEL),doorState:'closing',canCross:false,cue:'closing',cueAge:age-beginClose,cueDuration:CLOSE_TRAVEL};
 return {door:0,doorState:'closed',canCross:false};
}
