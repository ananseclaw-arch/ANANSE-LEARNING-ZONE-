/* wheel_hands.js - puts the test driver's hands on the player's own controls: the wheel (any feel) and the DRIVE and REVERSE buttons (jobs 1224-0949, 1224-1113). Where he brakes he lets go of DRIVE, or holds REVERSE to brake harder.
   The driver was written for the old car, where holding Brake at a standstill reversed. Here it holds REVERSE for that, like the player.
   o: {feel, help, real: town speed, aid: the traffic to watch (brake help), dh: driving help 0 / 1 / 2, tr: the traffic, dest(): where to; space: 1 = brake with the space key instead} */
(function(G){"use strict";
G.RWHANDS=function(R,o){o=Object.assign({feel:0,help:1,real:1,aid:null,dh:0,tr:null,dest:null,space:0},o);const st={rv:0,t:0};return function(car,i){const m=Math.abs(car.v)*R.MPH,k=Math.abs(i.steer||0),share=Math.pow(k,1.3-0.15*R.clamp((m-20)/30,0,1));let gas=i.gas||0,brake=i.brake||0,rev=0;
  if(!st.rv){if(brake>0.05&&gas<0.05&&car.v<0.3){st.t+=1/60;if(st.t>=0.3){st.rv=1;st.t=0;}}else st.t=0;}
  if(st.rv){if(gas>0.05){if(car.v<-0.2){brake=gas;gas=0;}else st.rv=0;}else{rev=brake;brake=0;}}
  else if(brake>0.05&&!o.space){if(brake>0.45&&car.v>1.5)rev=1;gas=0;brake=0;}
  if(o.real&&R.FAST)gas/=R.FAST.acc;/* this driver was tuned to the older pick-up: the same push now takes less pedal */
  return{easy:1,feel:o.feel,help:o.dh?0:o.help,dh:o.dh,tr:o.tr||o.aid,dest:o.dest?o.dest():null,hold:1,real:o.real,aid:o.aid,gas,brake,rev,steer:k?Math.sign(i.steer)*R.feelInv(share,m,o.feel):0};};};
if(typeof module!=="undefined")module.exports=G.RWHANDS;
})(typeof window!=="undefined"?window:globalThis);
