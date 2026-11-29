import { Subspace } from "./world.js";
function stage(snare){
  const s=new Subspace(); s.getScroll("trust",0,0); s.getScroll("trust",1,0); s.monsters.length=0;
  const m=s.spawnMonster("trust",30,10,"stratum"); m.aggro=false; m.engaged=false; m.hx=m.gx; m.hy=m.gy;
  if(snare) m.snareTicks=snare;
  for(let i=0;i<12;i++) s.tick({realmId:"trust",bx:21,bz:21});
  return m.gx;
}
console.log("pace0",stage(0),"paceSnare",stage(999));
const s=new Subspace(); s.getScroll("trust",0,0); s.monsters.length=0;
const u=s.spawnMonster("trust",10,10,"stratum");
console.log("hp/role",u.hp,u.role);
for(let i=0;i<6;i++) s.tick({realmId:"trust",bx:21,bz:21});
console.log("evs6",JSON.stringify(s.drainFightEvents().filter(e=>e.monsterId===u.id)));
for(let i=0;i<14;i++) s.tick({realmId:"trust",bx:21,bz:21});
console.log("stageAt20",u.fightStage,u.fightTicks);
let rises=0; const {stratumRises}=await import("./world.js");
for(let x=0;x<16;x++)for(let y=0;y<16;y++) if(stratumRises("trust-fall",x,y)) rises++;
console.log("rises256",rises);
const s2=new Subspace(); for(let sy=0;sy<6;sy++)for(let sx=0;sx<6;sx++) s2.getScroll("trust",sx,sy);
console.log("trust monsters",s2.monsters.filter(m=>m.kind==="stratum").length, "total",s2.monsters.length);
