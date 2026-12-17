import {stopDoors} from './doors.js';
// Metres. This is a fictional line; the 150 s and 2.1 km targets are for the
// interstation run. The boarding window and opening dwell are additional.
export const RIDE_DOOR_Z=12.4, DEPART=5, BRIDGE_IN=43, BRIDGE_OUT=75, STOP=155, RIDE_END=158.25;
export const RUN=2100, SCALE=546/250;
export const BORE_IN=-1165, BORE_LENGTH=728, BORE_OUT=BORE_IN-BORE_LENGTH;
const bridgeSpeed=546/(BRIDGE_OUT-BRIDGE_IN), settle=12, brake=20;
const unit=n=>Math.max(0,Math.min(1,n));

// Integral of smoothstep: change speed without a kick entering the tunnel.
const integral=x=>x*x*x*(1-.5*x);
const cruise=d=>(RUN-d-bridgeSpeed*settle*.5)/(STOP-BRIDGE_OUT-(settle+brake)*.5);
export const REVEAL_AT=STOP-brake*.5-(RUN+BORE_OUT-RIDE_DOOR_Z-.56)/cruise(1101+RIDE_DOOR_Z+.56);

export function rideFrame(t,doorZ=RIDE_DOOR_Z){
  const reference=doorZ+.56, near=555+reference, far=near+546;
  let distance,doors={door:0,doorState:'closed',canCross:false},phase;
  if(t<DEPART){
    distance=0; phase='boarding'; doors=stopDoors(t+21,26);
  }else if(t<BRIDGE_IN){
    const span=BRIDGE_IN-DEPART, u=(t-DEPART)/span, k=bridgeSpeed*span/near;
    distance=near*u*u*((3-k)+(k-2)*u);
    phase='approach';
  }else if(t<BRIDGE_OUT){
    distance=near+bridgeSpeed*(t-BRIDGE_IN);
    phase='bridge';
  }else if(t<STOP){
    const speed=cruise(far), age=t-BRIDGE_OUT, remaining=STOP-t;
    if(age<settle){
      distance=far+bridgeSpeed*age+(speed-bridgeSpeed)*settle*integral(age/settle);
    }else if(remaining>brake){
      distance=RUN-speed*(remaining-brake*.5);
    }else{
      distance=RUN-speed*brake*integral(remaining/brake);
    }
    const windowZ=reference-distance;
    phase=windowZ>BORE_IN?'bridge':windowZ>BORE_OUT?'dark':'return';
  }else{
    distance=RUN; doors=stopDoors(t-STOP);
    phase=doors.canCross?'arrived':'return';
  }
  // A change of coordinate origin *inside* the bore, not at the exit. The
  // camera, train and every tunnel fixture use exactly the same translation.
  // distance never wraps; odometry, motor audio and braking stay continuous.
  const originZ=60-distance<=(BORE_IN+BORE_OUT)*.5?RUN:0;
  return {phase,distance,originZ,z:60-distance+originZ,dark:0,cue:null,cueAge:0,cueDuration:0,...doors};
}

// Local service follows the original 2.1 km timing to a real stop at Kasai.
export const KASAI_Z=60-RUN;
// Keep a 728 m bore in world-space and rebase inside it. Its return mouth
// ends at z=207, exactly where the Maihama approach track starts.
export const EXPRESS_BORE=-3920;
export const EXPRESS_RUN=4855;
export const EXPRESS_STOP=247;
export const EXPRESS_END=250.25;

// Advance only the passenger's train clock. Split frames at departure and
// stopping so the bell, door interlocks and opening never run at fast speed,
// even on the frame that crosses the boundary.
export function advanceRideElapsed(t,seconds,service,rate=1){
 const express=service==='express',stop=express?EXPRESS_STOP:STOP;
 const dwell=Math.min(seconds,Math.max(0,DEPART-t));
 const moving=Math.min(seconds-dwell,Math.max(0,stop-t-dwell)/rate);
 return Math.min(express?EXPRESS_END:RIDE_END,t+seconds+moving*(rate-1));
}

export function serviceFrame(t,doorZ,service='express'){
 if(service==='legacy')return rideFrame(t,doorZ);
 const reference=doorZ+.56, near=555+reference, far=near+546;
 const base=t<BRIDGE_OUT?rideFrame(t,doorZ):null;
 if(base)return {...base,service,station:null};
 const express=service==='express', stop=express?EXPRESS_STOP:STOP;
 const total=express?EXPRESS_RUN:RUN;
 const age=t-BRIDGE_OUT,remaining=stop-t;
 let distance,phase,doors={door:0,doorState:'closed',canCross:false},station=null;
 const speed=(total-far-bridgeSpeed*settle*.5)/(stop-BRIDGE_OUT-(settle+brake)*.5);
 if(t>=stop){
  distance=total;doors=stopDoors(t-stop);phase=doors.canCross?'arrived':'return';
  station=express?'maihama':'kasai';
 }else{
  if(age<settle)distance=far+bridgeSpeed*age+(speed-bridgeSpeed)*settle*integral(age/settle);
  else if(remaining>brake)distance=total-speed*(remaining-brake*.5);
  else distance=total-speed*brake*integral(remaining/brake);
  const z=60-distance;
  if(!express)phase=z>-1165?'bridge':'kasaiApproach';
  else if(z>-1165)phase='bridge';
  else if(z>-1925)phase='expressRun';
  else if(z>-2240)phase='kasaiPass';
  else if(z>-2970)phase='expressRun';
  else if(z>-3816)phase='arakawa';
  else if(z>EXPRESS_BORE)phase='expressRun';
  else if(z>EXPRESS_BORE-BORE_LENGTH)phase='dark';
  else phase='return';
 }
 const originZ=express&&60-distance<=EXPRESS_BORE-BORE_LENGTH*.5?EXPRESS_RUN:0;
 return {service,station,phase,distance,originZ,z:60-distance+originZ,dark:0,cue:null,cueAge:0,cueDuration:0,...doors};
}
