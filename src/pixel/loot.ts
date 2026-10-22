export const DAILY_LIMIT=3;
export type Rarity="Common"|"Uncommon"|"Rare"|"Epic"|"Legendary";
export const RARITIES:Rarity[]=["Common","Uncommon","Rare","Epic","Legendary"];
export const RARITY_COLORS:Record<Rarity,string>={Common:"#b3bcc1",Uncommon:"#a2d29b",Rare:"#83c8ec",Epic:"#b99af2",Legendary:"#efbd6f"};
export type Item={id:string;name:string;kind:string;rarity:Rarity;level:number;affix:string;value:number;icon:number;runId:string;demo:true};
type Ledger={day:string;starts:number;inventory:Item[];finished:string[];best:number;totalRuns:number;totalKills:number;};
const KEY="stray-afterhours-pixel-profile-v1";
const utcDay=(now:number)=>new Date(now).toISOString().slice(0,10);
const fresh=(now:number):Ledger=>({day:utcDay(now),starts:0,inventory:[],finished:[],best:0,totalRuns:0,totalKills:0});
function read(now=Date.now()):Ledger{
  try{const raw=JSON.parse(localStorage.getItem(KEY)??"null");if(!raw||!Array.isArray(raw.inventory))return fresh(now);
    const p:Ledger={...fresh(now),...raw,starts:Math.max(0,Math.min(DAILY_LIMIT,Number(raw.starts)||0)),inventory:raw.inventory.filter((i:Item)=>i&&typeof i.id==="string"&&RARITIES.includes(i.rarity)).slice(-500),finished:Array.isArray(raw.finished)?raw.finished.slice(-400):[]};
    if(p.day!==utcDay(now)){p.day=utcDay(now);p.starts=0;}return p;
  }catch{return fresh(now);}
}
function write(p:Ledger){localStorage.setItem(KEY,JSON.stringify(p));}
export function profile(now=Date.now()){const p=read(now);return{...p,left:Math.max(0,DAILY_LIMIT-p.starts),reset:new Date(`${utcDay(now)}T00:00:00Z`).getTime()+86400000};}
export async function beginRun(now=Date.now()):Promise<string>{
  const start=()=>{const p=read(now);if(p.starts>=DAILY_LIMIT)throw Error("All 3 runs used. New runs unlock at 00:00 UTC.");p.starts++;p.totalRuns++;write(p);return crypto.randomUUID();};
  // Serialise local tabs. This is a prototype limit, not server-side entitlement.
  if(navigator.locks)return navigator.locks.request("stray-daily-start",start);
  return start();
}
export function finishRun(id:string,items:Item[],score:number,kills:number){const p=read();if(p.finished.includes(id))return;
  p.finished.push(id);p.finished=p.finished.slice(-400);const existing=new Set(p.inventory.map(i=>i.id));
  p.inventory.push(...items.filter(i=>i.runId===id&&!existing.has(i.id)));p.inventory=p.inventory.slice(-500);p.best=Math.max(p.best,score);p.totalKills+=kills;write(p);
}
const BASES=[{name:"Shutter lens",kind:"Camera part",icon:0,affix:"Exposure"},{name:"Alley runners",kind:"Footwear",icon:4,affix:"Footwork"},{name:"Copper coil",kind:"Circuit",icon:11,affix:"Conductivity"},{name:"Stray insignia",kind:"Charm",icon:14,affix:"Fortune"},{name:"Ghost cassette",kind:"Relic",icon:19,affix:"Echo"},{name:"Street jacket",kind:"Outfit",icon:6,affix:"Resilience"}];
export function rollItem(depth:number,boss:boolean,runId:string,random=Math.random):Item{
  const roll=random(),boost=Math.min(.12,depth*.008);let tier=roll<.004+boost*.08?4:roll<.035+boost*.4?3:roll<.16+boost?2:roll<.45+boost?1:0;
  if(boss)tier=Math.max(2,tier);const base=BASES[Math.floor(random()*BASES.length)];const level=Math.max(1,Math.floor(depth));
  return{id:crypto.randomUUID(),name:base.name,kind:base.kind,rarity:RARITIES[tier],level,affix:base.affix,value:Math.round(2+tier*3+level*.7+random()*3),icon:base.icon,runId,demo:true};
}
