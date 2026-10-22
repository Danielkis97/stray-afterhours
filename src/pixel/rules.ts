import type { Species } from "../model";

export type Phase = "lobby" | "playing" | "upgrade" | "paused" | "defeat";
export type Power = "damage" | "rate" | "split" | "pierce" | "dash" | "nova" | "vitality" | "magnet" | "regen" | "fire" | "frost" | "arc" | "orbit" | "blade" | "crit" | "leech" | "ricochet" | "bomb";
export type Upgrade = {id:Power;name:string;description:string;category:string;max:number;color:string;icon:number};
export const UPGRADES: Upgrade[] = [
  {id:"damage",name:"Heavy exposure",description:"Camera bolts deal 22% more damage per rank.",category:"CAMERA",max:6,color:"#efbb70",icon:0},
  {id:"rate",name:"Rapid shutter",description:"Fire 18% faster per rank.",category:"CAMERA",max:5,color:"#efbb70",icon:1},
  {id:"split",name:"Double take",description:"Fire one additional bolt in a spread.",category:"CAMERA",max:4,color:"#efbb70",icon:2},
  {id:"pierce",name:"See through",description:"Bolts pass through one additional enemy.",category:"CAMERA",max:3,color:"#efbb70",icon:3},
  {id:"dash",name:"Street runner",description:"Dash cooldown −15% and movement speed +6% per rank.",category:"MOVEMENT",max:4,color:"#99ccb0",icon:4},
  {id:"nova",name:"Bad frequency",description:"Shockwave damage +35%, reach +12% per rank.",category:"SHOCKWAVE",max:4,color:"#8bd9df",icon:5},
  {id:"vitality",name:"Nine lives",description:"Maximum health +20. Recover 30 health now.",category:"SURVIVAL",max:5,color:"#99ccb0",icon:6},
  {id:"magnet",name:"Sticky fingers",description:"Pickup radius +35% per rank. Pull scraps through the crowd.",category:"UTILITY",max:3,color:"#99ccb0",icon:7},
  {id:"regen",name:"Catch a breath",description:"Recover 0.35 health per second per rank.",category:"SURVIVAL",max:4,color:"#99ccb0",icon:8},
  {id:"fire",name:"Afterburn",description:"Bolts ignite enemies for 8 damage/sec per rank over 3 seconds.",category:"FIRE",max:4,color:"#ee8665",icon:9},
  {id:"frost",name:"Cold shoulder",description:"Bolts slow enemies by 22% + 8% per extra rank for 2 seconds.",category:"FROST",max:3,color:"#8bd9df",icon:10},
  {id:"arc",name:"Live wire",description:"Lightning hits 3 nearby targets every 3 seconds. Ranks add a target and +12 damage.",category:"LIGHTNING",max:4,color:"#b9a3ed",icon:11},
  {id:"orbit",name:"Bodyguards",description:"Two orbit drones strike nearby enemies. Ranks add a drone and +6 damage.",category:"DRONES",max:3,color:"#b9a3ed",icon:12},
  {id:"blade",name:"Loose blades",description:"Throw a returning blade every 2 seconds. Ranks add a blade and +8 damage.",category:"BLADES",max:3,color:"#a8cfdd",icon:13},
  {id:"crit",name:"Perfect frame",description:"Critical chance +10% per rank. Critical hits deal double damage.",category:"PRECISION",max:4,color:"#efbb70",icon:14},
  {id:"leech",name:"Last laugh",description:"Every 8 takedowns recover 2 health per rank.",category:"SURVIVAL",max:3,color:"#ee8665",icon:15},
  {id:"ricochet",name:"Ricochet",description:"Bolts jump to one additional nearby enemy per rank.",category:"CAMERA",max:3,color:"#efbb70",icon:16},
  {id:"bomb",name:"Pocket fireworks",description:"Throw an explosive at a nearby enemy every 4 seconds. Ranks increase blast damage and radius.",category:"EXPLOSIVES",max:3,color:"#ee8665",icon:17},
];
export type Build = Partial<Record<Power,number>>;
export const rank=(b:Build,p:Power)=>b[p]??0;
export function stats(species:Species,b:Build){
  return {hp:(species==="frog"||species==="bear"?120:100)+20*rank(b,"vitality"),damage:(species==="robot"?24:20)*(1+.22*rank(b,"damage")),
    speed:(species==="cat"||species==="bunny"?114:104)*(1+.06*rank(b,"dash")),delay:.48/1.18**rank(b,"rate"),
    dash:2.1*.85**rank(b,"dash"),novaDamage:48*(1+.35*rank(b,"nova")),novaRadius:70*(1+.12*rank(b,"nova")),
    pickup:28*(1+.35*rank(b,"magnet")),regen:.35*rank(b,"regen"),crit:.05+.1*rank(b,"crit")};
}
export const EVOLUTIONS = [
  {id:"plasma",name:"PLASMA STORM",a:"fire" as Power,b:"arc" as Power,description:"Lightning ignites every chained enemy."},
  {id:"shatter",name:"SHATTERGLASS",a:"frost" as Power,b:"crit" as Power,description:"Critical hits on chilled enemies burst for area damage."},
  {id:"ghost",name:"GHOST WALK",a:"dash" as Power,b:"blade" as Power,description:"Dash releases spectral blades along your path."},
  {id:"supernova",name:"SUPERNOVA",a:"nova" as Power,b:"bomb" as Power,description:"Shockwave ignites and knocks back the entire blast area."},
];
export const evolutions=(b:Build)=>EVOLUTIONS.filter(e=>rank(b,e.a)>=2&&rank(b,e.b)>=2);
export function choices(b:Build,random= Math.random):Upgrade[]{
  const pool=UPGRADES.filter(u=>rank(b,u.id)<u.max);
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool.slice(0,3);
}
export const neededXp=(level:number)=>Math.floor(13+level*7+level**1.32*2);
export const threat=(seconds:number)=>({wave:Math.floor(seconds/30)+1,hp:1.13**Math.min(80,Math.floor(seconds/30)),spawn:Math.max(.35,1.6-seconds/260),pack:Math.min(4,1+Math.floor(seconds/100)),speed:Math.min(1.65,1+seconds/1100)});
export function seedRandom(seed:number){let a=seed|0;return()=>{a|=0;a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
