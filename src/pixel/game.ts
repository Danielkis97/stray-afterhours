import R from "@dimforge/rapier3d-compat";
import {Sound} from "./audio";
import {STRAYS,type Stray} from "../model";
import {actor,foe,itemIcon,type Pose} from "./art";
import {city,DISTRICTS,WORLD,type City,type Prop} from "./world";
import {choices,evolutions,neededXp,rank,stats,threat,UPGRADES,type Phase,type Build,type Power,type Upgrade} from "./rules";
import {beginRun,finishRun,rollItem,RARITY_COLORS,type Item} from "./loot";

type Enemy={id:number;body:R.RigidBody;collider:R.Collider;kind:number;hp:number;max:number;r:number;spawn:number;windup:number;cooldown:number;charge:number;dx:number;dy:number;flash:number;burn:number;chill:number;stun:number;elite:boolean;orbit:number;};
type Shot={x:number;y:number;vx:number;vy:number;life:number;damage:number;hostile:boolean;hit:Set<number>;pierce:number;bounce:number;type:"bolt"|"blade"|"orb";age:number;};
type Drop={x:number;y:number;xp:number;heal:number;item?:Item;age:number;};
type Fx={x:number;y:number;vx:number;vy:number;life:number;max:number;size:number;color:string;kind:"spark"|"ring"|"text"|"ghost"|"blast";text?:string;};
type Beam={points:{x:number;y:number}[];life:number;color:string;};
type Zone={x:number;y:number;r:number;life:number;tick:number;friendly:boolean;};
type Grenade={x:number;y:number;tx:number;ty:number;age:number;damage:number;r:number;};
export type Snapshot={phase:Phase;hp:number;maxHp:number;time:number;level:number;xp:number;needed:number;kills:number;score:number;wave:number;wardens:number;bossHp:number|null;bossMaxHp:number;build:Build;dash:number;nova:number;district:string;items:Item[];enemies:number;synergies:string[];};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
function segmentHit(ax:number,ay:number,bx:number,by:number,x:number,y:number,r:number){const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(ax+t*dx-x,ay+t*dy-y)<=r;}
function boxHit(ax:number,ay:number,bx:number,by:number,p:Prop){let lo=0,hi=1;for(const [a,d,min,max]of[[ax,bx-ax,p.x-p.w/2,p.x+p.w/2],[ay,by-ay,p.y-p.h/2,p.y+p.h/2]]){if(Math.abs(d)<.001){if(a<min||a>max)return false;}else{let t1=(min-a)/d,t2=(max-a)/d;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi)return false;}}return true;}

export class Game{
  readonly sound=new Sound();
  onPhase:(p:Phase)=>void=()=>{};
  onEvent:(s:string)=>void=()=>{};
  private ctx:CanvasRenderingContext2D;
  private world!:R.World;
  private player!:R.RigidBody;
  private playerCollider!:R.Collider;
  private props=new Map<number,R.RigidBody>();
  private city:City=city(0);
  private selected:Stray=STRAYS[0];
  private phase:Phase="lobby";
  private keys=new Set<string>();
  private move={x:0,y:0};
  private aim={x:1,y:0,manual:0};
  private face=1;
  private hp=100;
  private elapsed=0;
  private kills=0;
  private level=1;
  private xp=0;
  private wardens=0;
  private nextBoss=90;
  private build:Build={};
  private options:Upgrade[]=[];
  private enemies:Enemy[]=[];
  private shots:Shot[]=[];
  private drops:Drop[]=[];
  private effects:Fx[]=[];
  private beams:Beam[]=[];
  private zones:Zone[]=[];
  private grenades:Grenade[]=[];
  private items:Item[]=[];
  private runId="";
  private started=false;
  private nextId=1;
  private spawnTimer=1;
  private shotTimer=0;
  private dashTimer=0;
  private novaTimer=0;
  private dashing=0;
  private casting=0;
  private firePose=0;
  private hurtPose=0;
  private immune=0;
  private arcTimer=1;
  private bladeTimer=1;
  private bombTimer=1;
  private orbitTime=0;
  private hitstop=0;
  private shake=0;
  private district=0;
  private gate=false;
  private camera={x:560,y:460};
  private drawTime=0;
  private last=0;
  private accumulator=0;
  private publishTimer=0;
  private reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  private inStart=false;
  private width=768;
  private height=480;
  private logo=new Image();
  private frame=0;
  private roam=false;
  static async create(canvas:HTMLCanvasElement,onUpdate:(s:Snapshot)=>void){await R.init();return new Game(canvas,onUpdate);}
  private constructor(private canvas:HTMLCanvasElement,private onUpdate:(s:Snapshot)=>void){
    this.ctx=canvas.getContext("2d",{alpha:false})!;this.logo.src="/brand/society-wordmark.webp";this.resetWorld();this.resize();
    addEventListener("resize",()=>this.resize());
    addEventListener("keydown",e=>{
      if((e.target as HTMLElement)?.closest("input,textarea,select,[contenteditable=true]"))return;
      if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();
      if(e.code==="Escape"&&this.phase!=="lobby"&&this.phase!=="defeat"&&this.phase!=="upgrade"){e.preventDefault();this.pause();}
      if(!e.repeat&&e.code==="Space")this.dash();if(!e.repeat&&e.code==="KeyQ")this.nova();
      if(!e.repeat&&e.code==="KeyE")this.interact();this.keys.add(e.code);
    });
    addEventListener("keyup",e=>this.keys.delete(e.code));addEventListener("blur",()=>{this.keys.clear();this.move={x:0,y:0};if(this.phase==="playing")this.pause();});
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&this.phase==="playing")this.pause();});
    canvas.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse"||this.phase!=="playing")return;const p=this.position();this.aim={x:e.clientX/innerWidth*this.width-this.width/2+this.camera.x-p.x,y:e.clientY/innerHeight*this.height-this.height/2+this.camera.y-p.y,manual:1.3};});
    canvas.addEventListener("pointerdown",e=>{if(e.button===0&&this.phase==="playing"){this.aim.manual=2;}});
    this.frame=requestAnimationFrame(this.loop);
  }
  private resize(){const ratio=innerWidth/innerHeight;this.width=innerWidth<650?360:Math.min(860,Math.round(innerWidth/2));this.height=Math.round(this.width/ratio);this.canvas.width=this.width;this.canvas.height=this.height;this.ctx.imageSmoothingEnabled=false;}
  private resetWorld(){this.world?.free();this.world=new R.World({x:0,y:0,z:0});this.world.timestep=1/60;this.props.clear();
    const fixed=(x:number,y:number,w:number,h:number)=>{const b=this.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x,0,y));this.world.createCollider(R.ColliderDesc.cuboid(w/2,3,h/2).setCollisionGroups(0x0001ffff),b);return b;};
    fixed(WORLD.left-12,470,24,780);fixed(WORLD.right+12,470,24,780);fixed(560,WORLD.top-12,1030,24);fixed(560,WORLD.bottom+12,1030,24);
    for(const p of this.city.props)if(!p.broken&&!p.opened)this.props.set(p.id,fixed(p.x,p.y,p.w,p.h));
    this.player=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(560,0,340).enabledTranslations(true,false,true).lockRotations().setCanSleep(false).setCcdEnabled(true));
    this.playerCollider=this.world.createCollider(R.ColliderDesc.ball(9).setFriction(0).setRestitution(0).setCollisionGroups(0x00020005),this.player);
  }
  position(){const p=this.player.translation();return{x:p.x,y:p.z};}
  select(s:Stray){if(this.phase!=="lobby")return;this.selected=s;this.hp=stats(s.species,{}).hp;this.publish();}
  async start(){if(this.inStart)return false;this.inStart=true;
    try{const id=await beginRun();if(this.started)this.bank();this.runId=id;this.started=true;this.city=city(0,Math.floor(Math.random()*1e8));this.district=0;this.gate=false;this.build={};this.elapsed=0;this.kills=0;this.level=1;this.xp=0;this.wardens=0;this.nextBoss=90;this.nextId=1;
      this.enemies=[];this.shots=[];this.drops=[];this.effects=[];this.beams=[];this.zones=[];this.grenades=[];this.items=[];this.options=[];this.resetWorld();this.hp=stats(this.selected.species,this.build).hp;
      this.shotTimer=0;this.spawnTimer=1;this.dashTimer=0;this.novaTimer=0;this.dashing=0;this.casting=0;this.firePose=0;this.hurtPose=0;this.immune=1;this.arcTimer=1;this.bombTimer=1;this.bladeTimer=1;this.orbitTime=0;this.hitstop=0;this.keys.clear();this.move={x:0,y:0};this.camera={x:560,y:460};this.sound.unlock();this.setPhase("playing");for(let i=0;i<4;i++)this.spawn(0);return true;
    }finally{this.inStart=false;}
  }
  private bank(){if(!this.started)return;try{finishRun(this.runId,this.items,this.score(),this.kills);this.started=false;}catch{this.onEvent("Could not save this local inventory. Keep this tab open and free browser storage.");}}
  lobby(){this.bank();this.keys.clear();this.move={x:0,y:0};this.enemies=[];this.shots=[];this.drops=[];this.effects=[];this.beams=[];this.zones=[];this.grenades=[];this.city=city(0);this.resetWorld();this.camera={x:560,y:430};this.setPhase("lobby");}
  pause(){if(this.phase==="playing"){this.keys.clear();this.move={x:0,y:0};this.setPhase("paused");}else if(this.phase==="paused")this.setPhase("playing");}
  setMove(x:number,y:number){this.move={x,y};}
  dash(){if(this.phase!=="playing"||this.dashTimer>0)return;const s=stats(this.selected.species,this.build);let dx=this.move.x+Number(this.keys.has("KeyD")||this.keys.has("ArrowRight"))-Number(this.keys.has("KeyA")||this.keys.has("ArrowLeft")),dy=this.move.y+Number(this.keys.has("KeyS")||this.keys.has("ArrowDown"))-Number(this.keys.has("KeyW")||this.keys.has("ArrowUp"));const d=Math.hypot(dx,dy);if(!d){dx=this.face;dy=0;}else{dx/=d;dy/=d;}this.aim.x=dx;this.aim.y=dy;this.dashing=.2;this.immune=Math.max(this.immune,.26);this.dashTimer=s.dash;this.sound.play("dash");
    if(this.has("ghost")){const p=this.position();for(let i=-1;i<=1;i++)this.shots.push({x:p.x,y:p.y,vx:dx*220-dy*i*65,vy:dy*220+dx*i*65,damage:s.damage*2,life:.9,pierce:4,bounce:0,hostile:false,hit:new Set(),type:"blade",age:0});}
  }
  nova(){if(this.phase!=="playing"||this.novaTimer>0)return;this.casting=.27;this.novaTimer=6.5;this.immune=Math.max(this.immune,.32);}
  interact(){if(this.phase!=="playing")return;const p=this.position();if(this.gate&&distance(p,{x:560,y:190})<60){this.changeDistrict();return;}const chest=this.city.props.find(o=>o.kind==="chest"&&!o.opened&&!o.broken&&distance(p,o)<68);if(chest)this.openChest(chest);}
  private setPhase(p:Phase){this.phase=p;this.publish();this.onPhase(p);}
  private score(){return Math.floor(this.elapsed*12+this.kills*50+this.wardens*1500);}
  snapshot():Snapshot{const s=stats(this.selected.species,this.build),boss=this.enemies.find(e=>e.kind===3);return{phase:this.phase,hp:this.hp,maxHp:s.hp,time:this.elapsed,level:this.level,xp:this.xp,needed:neededXp(this.level),kills:this.kills,score:this.score(),wave:threat(this.elapsed).wave,wardens:this.wardens,bossHp:boss?.hp??null,bossMaxHp:boss?.max??1,build:{...this.build},dash:clamp(this.dashTimer/s.dash,0,1),nova:clamp(this.novaTimer/6.5,0,1),district:DISTRICTS[this.district].name,items:[...this.items],enemies:this.enemies.length,synergies:evolutions(this.build).map(e=>e.name)};}
  private publish(){this.onUpdate(this.snapshot());}
  getChoices(){return this.options;}
  chooseUpgrade(id:Power){if(this.phase!=="upgrade"||!this.options.some(u=>u.id===id))return;const before=new Set(evolutions(this.build).map(e=>e.id));this.build[id]=rank(this.build,id)+1;if(id==="vitality")this.hp=Math.min(stats(this.selected.species,this.build).hp,this.hp+30);this.options=[];this.sound.play("upgrade");this.setPhase("playing");for(const e of evolutions(this.build))if(!before.has(e.id))this.onEvent(`EVOLUTION UNLOCKED — ${e.name}`);this.levelUp();}
  private addXp(n:number){this.xp+=n;if(this.phase==="playing")this.levelUp();}
  private levelUp(){while(this.xp>=neededXp(this.level)&&this.phase==="playing"){this.xp-=neededXp(this.level);this.level++;this.options=choices(this.build);if(this.options.length){this.keys.clear();this.move={x:0,y:0};this.setPhase("upgrade");}else{this.hp=Math.min(stats(this.selected.species,this.build).hp,this.hp+15);this.onEvent(`LEVEL ${this.level} — build complete, recovered 15 health`);}}}
  private has(id:string){return evolutions(this.build).some(e=>e.id===id);}
  private spawn(kind?:number){if(this.enemies.length>=(kind===3?81:80))return;const t=threat(this.elapsed),p=this.position();let x=0,y=0;let found=false;for(let i=0;i<40;i++){const a=Math.random()*Math.PI*2,d=210+Math.random()*110;x=clamp(p.x+Math.cos(a)*d,WORLD.left+20,WORLD.right-20);y=clamp(p.y+Math.sin(a)*d,WORLD.top+20,WORLD.bottom-20);if(distance(p,{x,y})>150&&!this.city.props.some(o=>!o.broken&&!o.opened&&Math.abs(x-o.x)<o.w/2+20&&Math.abs(y-o.y)<o.h/2+20)){found=true;break;}}if(!found)return;
    const k=kind??(this.elapsed<25?0:Math.random()<.3?0:[1,2,4,5][Math.floor(Math.random()*4)]),elite=k!==3&&this.elapsed>100&&Math.random()<.1,r=k===3?21:k===5?12:9;
    const body=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,0,y).enabledTranslations(true,false,true).lockRotations().setCanSleep(false).setCcdEnabled(true));
    const collider=this.world.createCollider(R.ColliderDesc.ball(r).setFriction(0).setRestitution(0).setCollisionGroups(0x00040007),body);collider.setEnabled(false);
    const hp=(k===3?720*(1+this.wardens*.3):k===5?95:k===1?44:k===4?38:54)*t.hp*(elite?2:1);
    this.enemies.push({id:this.nextId++,body,collider,kind:k,hp,max:hp,r,spawn:.8,windup:0,cooldown:1+Math.random(),charge:0,dx:0,dy:0,flash:0,burn:0,chill:0,stun:0,elite,orbit:0});
    if(k===3)this.onEvent(["THE WARDEN — keep out of the marked blast","THE SIGNAL — break the projectile pattern","THE FURNACE — watch the burning ground"][this.wardens%3]);
  }
  private enemyPosition(e:Enemy){const p=e.body.translation();return{x:p.x,y:p.z};}
  private hurt(n:number){if(this.immune>0||this.phase!=="playing")return;this.hp=Math.max(0,this.hp-n);this.immune=.7;this.hurtPose=.13;this.shake=4;this.sound.play("hit");this.fx(this.position(),"text","#f5b5a2",.8,10,`−${Math.round(n)}`);if(this.hp<=0){this.bank();this.sound.play("end");this.setPhase("defeat");}}
  private hit(e:Enemy,damage:number,element=false,critical=false){if(e.hp<=0||e.spawn>0)return;e.hp-=damage;const p=this.enemyPosition(e);if(damage>2){e.flash=.08;this.spark(p,critical?"#f7d7a1":"#e3d4ad",critical?9:4);}if(damage>3)this.fx(p,"text",critical?"#f8d48c":"#f1e7ce",.65,critical?12:8,`${Math.round(damage)}${critical?"!":""}`);
    if(!element){if(rank(this.build,"fire"))e.burn=3;if(rank(this.build,"frost"))e.chill=2;if(critical){this.hitstop=.025;this.shake=2;if(this.has("shatter")&&e.chill>0){this.fx(p,"ring","#a0e1e2",.28,40);for(const other of this.enemies)if(other!==e&&distance(p,this.enemyPosition(other))<40)this.hit(other,damage*.4,true);}}}
    if(e.hp<=0){this.kills++;this.spark(p,e.kind===3?"#f7cb80":"#ac8d9d",e.kind===3?35:12);this.fx(p,"ring",e.kind===3?"#f7cb80":"#c299a2",.35,e.kind===3?70:20);
      this.drops.push({x:p.x,y:p.y,xp:e.kind===3?65:e.elite?14:5,heal:0,age:0});
      if(Math.random()<.08||e.elite)this.drops.push({x:p.x+8,y:p.y,heal:14,xp:0,age:0});
      if(e.elite||e.kind===3||Math.random()<.018)this.drops.push({x:p.x-8,y:p.y-5,xp:0,heal:0,item:rollItem(threat(this.elapsed).wave,e.kind===3,this.runId),age:0});
      if(rank(this.build,"leech")&&this.kills%8===0)this.hp=Math.min(stats(this.selected.species,this.build).hp,this.hp+2*rank(this.build,"leech"));
      if(e.kind===3){this.wardens++;this.gate=true;this.nextBoss=Math.max(this.nextBoss,this.elapsed+65);this.hp=Math.min(stats(this.selected.species,this.build).hp,this.hp+25);this.immune=2;this.onEvent("WARDEN DOWN — rare loot dropped. North gate opens a new district.");}
    }
  }
  private fx(p:{x:number;y:number},kind:Fx["kind"],color:string,life:number,size:number,text?:string){if(this.effects.length>=420)this.effects.shift();this.effects.push({x:p.x,y:p.y,vx:0,vy:kind==="text"?-18:0,life,max:life,size,color,kind,text});}
  private spark(p:{x:number;y:number},color:string,n:number){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,d=15+Math.random()*90;this.fx(p,"spark",color,.15+Math.random()*.3,1+Math.floor(Math.random()*3));const f=this.effects.at(-1)!;f.vx=Math.cos(a)*d;f.vy=Math.sin(a)*d;}}
  private blast(x:number,y:number,r:number,damage:number,friendly=true){const p={x,y};this.fx(p,"blast",friendly?"#f5c48a":"#e38983",.4,r);this.spark(p,friendly?"#f7cc91":"#e59194",16);this.shake=Math.max(this.shake,3);
    if(friendly){for(const e of this.enemies)if(distance(p,this.enemyPosition(e))<r+e.r)this.hit(e,damage,true);for(const o of this.city.props)if(distance(p,o)<r+o.w/2)this.breakProp(o,damage);}else if(distance(p,this.position())<r+8)this.hurt(damage);
  }
  private openChest(o:Prop){if(o.opened||o.broken)return;o.opened=true;const b=this.props.get(o.id);if(b){this.world.removeRigidBody(b);this.props.delete(o.id);}this.drops.push({x:o.x,y:o.y+13,xp:0,heal:0,item:rollItem(threat(this.elapsed).wave,false,this.runId),age:0});this.spark(o,"#f4cb8c",20);this.sound.play("upgrade");}
  private breakProp(o:Prop,n:number){if(o.broken||o.opened||!Number.isFinite(o.hp))return;o.hp-=n;if(o.hp>0)return;if(o.kind==="chest"){this.openChest(o);return;}o.broken=true;const b=this.props.get(o.id);if(b){this.world.removeRigidBody(b);this.props.delete(o.id);}this.spark(o,"#b59d7e",14);this.drops.push({x:o.x,y:o.y,xp:3,heal:Math.random()<.25?10:0,age:0});}
  private changeDistrict(){this.district=(this.district+1)%DISTRICTS.length;this.city=city(this.district,Math.floor(Math.random()*1e8));this.enemies=[];this.shots=[];this.zones=[];this.grenades=[];this.effects=[];this.beams=[];
    // Collect earned item drops before changing districts; XP and healing stay behind.
    for(const d of this.drops)if(d.item)this.items.push(d.item);this.drops=[];this.resetWorld();this.gate=false;this.immune=2;this.spawnTimer=2;this.camera={x:560,y:460};this.onEvent(`${DISTRICTS[this.district].name} — threat continues to rise`);}
  private nearest(p:{x:number;y:number},range:number,exclude=new Set<number>()){let best:Enemy|undefined,d=range;for(const e of this.enemies){if(e.spawn>0||e.hp<=0||exclude.has(e.id))continue;const n=distance(p,this.enemyPosition(e));if(n<d){best=e;d=n;}}return best;}
  private shoot(){if(this.shots.length>200)return;const p=this.position(),s=stats(this.selected.species,this.build),target=this.nearest(p,310);let angle:number;
    if(this.aim.manual>0)angle=Math.atan2(this.aim.y,this.aim.x);else if(target){const t=this.enemyPosition(target);angle=Math.atan2(t.y-p.y,t.x-p.x);}else return;
    this.face=Math.cos(angle)>=0?1:-1;this.firePose=.14;this.sound.play("shot");const count=1+rank(this.build,"split");for(let i=0;i<count;i++){const a=angle+(i-(count-1)/2)*.14;this.shots.push({x:p.x+Math.cos(a)*13,y:p.y+Math.sin(a)*13,vx:Math.cos(a)*380,vy:Math.sin(a)*380,damage:s.damage,life:.9,hostile:false,hit:new Set(),pierce:rank(this.build,"pierce"),bounce:rank(this.build,"ricochet"),type:"bolt",age:0});}
    this.spark({x:p.x+Math.cos(angle)*17,y:p.y+Math.sin(angle)*17},"#fff0c2",4);
  }
  private enemyShot(e:Enemy,a:number,speed=120){const p=this.enemyPosition(e);this.shots.push({x:p.x,y:p.y-2,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,damage:e.kind===3?16:11,life:4.5,hostile:true,hit:new Set(),pierce:0,bounce:0,type:"orb",age:0});}
  step(dt:number){if(this.phase!=="playing")return;const s=stats(this.selected.species,this.build),p=this.position();this.elapsed+=dt;this.orbitTime+=dt;this.aim.manual=Math.max(0,this.aim.manual-dt);this.immune=Math.max(0,this.immune-dt);this.dashTimer=Math.max(0,this.dashTimer-dt);this.novaTimer=Math.max(0,this.novaTimer-dt);this.hurtPose=Math.max(0,this.hurtPose-dt);this.firePose=Math.max(0,this.firePose-dt);this.hp=Math.min(s.hp,this.hp+s.regen*dt);
    let dx=this.move.x+Number(this.keys.has("KeyD")||this.keys.has("ArrowRight"))-Number(this.keys.has("KeyA")||this.keys.has("ArrowLeft")),dy=this.move.y+Number(this.keys.has("KeyS")||this.keys.has("ArrowDown"))-Number(this.keys.has("KeyW")||this.keys.has("ArrowUp"));const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}if(Math.abs(dx)>.05)this.face=dx>0?1:-1;this.roam=l>.05;
    this.playerCollider.setCollisionGroups(this.dashing>0?0x00020001:0x00020005);
    if(this.dashing>0){this.dashing=Math.max(0,this.dashing-dt);const d=Math.hypot(this.aim.x,this.aim.y)||1;dx=this.aim.x/d*3.8;dy=this.aim.y/d*3.8;if(Math.floor(this.elapsed*60)%3===0)this.fx(p,"ghost","#96d2ce",.23,1);}else if(this.casting>0){dx*=.5;dy*=.5;}
    this.player.setLinvel({x:dx*s.speed,y:0,z:dy*s.speed},true);
    if(this.casting>0){this.casting-=dt;if(this.casting<=0){this.fx(p,"ring",this.has("supernova")?"#f5b583":"#b3e1db",.42,s.novaRadius);this.fx(p,"blast","#a2d7db",.22,s.novaRadius*.65);this.sound.play("nova");this.shake=3;
      for(const e of this.enemies){const ep=this.enemyPosition(e),d=distance(p,ep);if(d<s.novaRadius+e.r){this.hit(e,s.novaDamage,true);if(this.has("supernova"))e.burn=4;e.stun=.3;e.dx=(ep.x-p.x)/(d||1)*240;e.dy=(ep.y-p.y)/(d||1)*240;}}
      for(const o of this.city.props)if(distance(p,o)<s.novaRadius)this.breakProp(o,s.novaDamage);
    }}
    this.spawnTimer-=dt;const pace=threat(this.elapsed);if(this.spawnTimer<=0){for(let i=0;i<pace.pack;i++)this.spawn();this.spawnTimer=pace.spawn;}
    if(this.elapsed>=this.nextBoss&&!this.enemies.some(e=>e.kind===3)){this.spawn(3);if(this.enemies.some(e=>e.kind===3))this.nextBoss+=90;}
    this.shotTimer-=dt;if(this.shotTimer<=0&&this.casting<=0){this.shoot();this.shotTimer=s.delay;}
    this.passives(dt,p);
    for(const e of this.enemies){if(e.hp<=0)continue;e.flash=Math.max(0,e.flash-dt);e.orbit=Math.max(0,e.orbit-dt);e.chill=Math.max(0,e.chill-dt);
      if(e.spawn>0){e.spawn-=dt;e.body.setLinvel({x:0,y:0,z:0},true);if(e.spawn<=0)e.collider.setEnabled(true);continue;}
      if(e.burn>0){e.burn-=dt;this.hit(e,(8*Math.max(1,rank(this.build,"fire")))*dt,true);if(Math.random()<dt*8)this.spark(this.enemyPosition(e),"#eeb273",1);}
      if(e.hp<=0)continue;const ep=this.enemyPosition(e),d=Math.max(1,distance(ep,p)),nx=(p.x-ep.x)/d,ny=(p.y-ep.y)/d;
      let vx=nx,vy=ny,speed=(e.kind===0?43:e.kind===1?63:e.kind===2?37:e.kind===3?31:e.kind===4?56:34)*pace.speed*(e.chill>0?1-(.22+.08*Math.max(0,rank(this.build,"frost")-1)):1);
      e.cooldown-=dt;
      if(e.stun>0){e.stun-=dt;vx=e.dx;vy=e.dy;speed=1;}
      else if(e.charge>0){e.charge-=dt;vx=e.dx;vy=e.dy;speed=240;}
      else if(e.windup>0){vx=0;vy=0;e.windup-=dt;if(e.windup<=0){
        if(e.kind===1)e.charge=.48;
        if(e.kind===2){this.enemyShot(e,Math.atan2(e.dy,e.dx));if(e.elite){this.enemyShot(e,Math.atan2(e.dy,e.dx)-.2);this.enemyShot(e,Math.atan2(e.dy,e.dx)+.2);}}
        if(e.kind===4){this.blast(ep.x,ep.y,47,18,false);this.zones.push({x:ep.x,y:ep.y,r:29,life:3,tick:0,friendly:false});e.hp=0;this.kills++;this.drops.push({x:ep.x,y:ep.y,xp:5,heal:0,age:0});}
        if(e.kind===3){const variant=this.wardens%3;this.blast(ep.x,ep.y,92,25,false);for(let i=0;i<12+variant*4;i++)this.enemyShot(e,i*Math.PI*2/(12+variant*4)+this.elapsed*.2,90+variant*12);if(variant===2)this.zones.push({x:ep.x,y:ep.y,r:70,life:5,tick:0,friendly:false});}
      }}else{
        // Avoid solid objects; short perpendicular steering prevents piling into a vent.
        for(const o of this.city.props)if(!o.broken&&!o.opened&&Math.abs(ep.x+nx*24-o.x)<o.w/2+e.r+4&&Math.abs(ep.y+ny*24-o.y)<o.h/2+e.r+4){const side=(e.id%2?1:-1);vx+=-ny*side*1.5;vy+=nx*side*1.5;}
        if(e.kind===2){const dir=d<140?-1:d>190?1:0;vx=nx*dir-ny*.45;vy=ny*dir+nx*.45;}
        if(e.cooldown<=0&&((e.kind===1&&d<230)||(e.kind===2&&d<280)||(e.kind===4&&d<43)||(e.kind===3&&d<200))){e.windup=e.kind===3?1.05:e.kind===4?.75:.65;e.dx=nx;e.dy=ny;e.cooldown=e.kind===3?3.7:e.kind===2?2.6:3;vx=0;vy=0;}
      }
      e.body.setLinvel({x:vx*speed,y:0,z:vy*speed},true);
      if(d<e.r+11&&e.kind!==4)this.hurt(e.kind===3?25:e.charge>0?18:10);
    }
    for(const grenade of this.grenades){grenade.age+=dt;if(grenade.age>=.6)this.blast(grenade.tx,grenade.ty,grenade.r,grenade.damage);}
    this.grenades=this.grenades.filter(g=>g.age<.6);
    this.world.step();
    this.updateShots(dt);this.updateDrops(dt);
    for(const z of this.zones){z.life-=dt;z.tick-=dt;if(z.tick<=0){z.tick=.5;if(distance(z,this.position())<z.r)this.hurt(7);}}
    this.zones=this.zones.filter(z=>z.life>0);
    for(let i=this.enemies.length-1;i>=0;i--)if(this.enemies[i].hp<=0){this.world.removeRigidBody(this.enemies[i].body);this.enemies.splice(i,1);}
    if(this.drops.length>220){const xpDrops=this.drops.filter(d=>d.xp>0);if(xpDrops.length>100){const target=xpDrops[0];for(const d of xpDrops.slice(1,50)){target.xp+=d.xp;this.drops.splice(this.drops.indexOf(d),1);}}}
  }
  private passives(dt:number,p:{x:number;y:number}){
    const orbit=rank(this.build,"orbit");if(orbit)for(let i=0;i<orbit+1;i++){const a=this.orbitTime*2.3+i*Math.PI*2/(orbit+1),o={x:p.x+Math.cos(a)*46,y:p.y+Math.sin(a)*46};for(const e of this.enemies)if(e.orbit<=0&&distance(o,this.enemyPosition(e))<e.r+10){e.orbit=.4;this.hit(e,15+6*orbit,true);}}
    this.arcTimer-=dt;if(this.arcTimer<=0&&rank(this.build,"arc")){this.arcTimer=3;const hit=new Set<number>(),points=[{...p}];let origin=p;for(let i=0;i<rank(this.build,"arc")+2;i++){const e=this.nearest(origin,i?110:240,hit);if(!e)break;hit.add(e.id);const ep=this.enemyPosition(e);points.push(ep);this.hit(e,23+12*rank(this.build,"arc"),true);if(this.has("plasma"))e.burn=3;origin=ep;}if(points.length>1){this.beams.push({points,life:.2,color:this.has("plasma")?"#f3ba86":"#c6b8fa"});this.sound.play("dash");}}
    this.bladeTimer-=dt;if(this.bladeTimer<=0&&rank(this.build,"blade")){this.bladeTimer=2;const target=this.nearest(p,260);if(target){const ep=this.enemyPosition(target),a=Math.atan2(ep.y-p.y,ep.x-p.x);for(let i=0;i<rank(this.build,"blade");i++){const angle=a+(i-(rank(this.build,"blade")-1)/2)*.35;this.shots.push({x:p.x,y:p.y,vx:Math.cos(angle)*220,vy:Math.sin(angle)*220,life:1.6,damage:24+8*rank(this.build,"blade"),hostile:false,hit:new Set(),pierce:6,bounce:0,type:"blade",age:0});}}}
    this.bombTimer-=dt;if(this.bombTimer<=0&&rank(this.build,"bomb")){this.bombTimer=4;const target=this.nearest(p,190);if(target){const ep=this.enemyPosition(target);this.grenades.push({x:p.x,y:p.y,tx:ep.x,ty:ep.y,age:0,r:38+8*rank(this.build,"bomb"),damage:35+16*rank(this.build,"bomb")});}}
  }
  private updateShots(dt:number){const s=stats(this.selected.species,this.build);
    for(const b of this.shots){b.life-=dt;b.age+=dt;if(b.life<=0)continue;const ax=b.x,ay=b.y;if(b.type==="blade"&&b.age>.65){const p=this.position(),d=Math.max(1,distance(p,b));b.vx+=(p.x-b.x)/d*800*dt;b.vy+=(p.y-b.y)/d*800*dt;}
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.x<WORLD.left||b.x>WORLD.right||b.y<WORLD.top||b.y>WORLD.bottom){b.life=0;continue;}
      const blocked=this.city.props.find(o=>!o.broken&&!o.opened&&boxHit(ax,ay,b.x,b.y,o));if(blocked){if(!b.hostile)this.breakProp(blocked,b.damage);this.spark(b,b.hostile?"#e9a088":"#dfc697",3);b.life=0;continue;}
      if(b.hostile){const p=this.position();if(segmentHit(ax,ay,b.x,b.y,p.x,p.y,10)){this.hurt(b.damage);b.life=0;}continue;}
      for(const e of this.enemies){const ep=this.enemyPosition(e);if(e.hp<=0||e.spawn>0||b.hit.has(e.id)||!segmentHit(ax,ay,b.x,b.y,ep.x,ep.y,e.r+3))continue;
        b.hit.add(e.id);const critical=Math.random()<s.crit,shield=e.kind===5&&Math.sign(b.vx)!==Math.sign(this.position().x-ep.x);this.hit(e,b.damage*(critical?2:1)*(shield?.55:1),false,critical);
        if(b.bounce>0){const next=this.nearest(ep,130,b.hit);if(next){const n=this.enemyPosition(next),d=Math.max(1,distance(n,ep)),speed=Math.hypot(b.vx,b.vy);b.vx=(n.x-ep.x)/d*speed;b.vy=(n.y-ep.y)/d*speed;b.bounce--;b.life=Math.max(b.life,.4);break;}}
        if(b.pierce>0)b.pierce--;else b.life=0;if(b.life<=0)break;
      }
    }this.shots=this.shots.filter(b=>b.life>0).slice(-260);
  }
  private updateDrops(dt:number){const p=this.position(),s=stats(this.selected.species,this.build);for(let i=this.drops.length-1;i>=0;i--){const d=this.drops[i];d.age+=dt;const dist=distance(p,d);if(dist<s.pickup+(d.item?14:0)){const speed=180*dt;d.x+=(p.x-d.x)/(dist||1)*Math.min(dist,speed);d.y+=(p.y-d.y)/(dist||1)*Math.min(dist,speed);}if(distance(p,d)<13){this.drops.splice(i,1);if(d.heal){this.hp=Math.min(s.hp,this.hp+d.heal);this.fx(p,"text","#a9d9a2",.7,9,`+${d.heal}`);}if(d.item){this.items.push(d.item);this.onEvent(`${d.item.rarity.toUpperCase()} FOUND — ${d.item.name}`);this.sound.play("upgrade");}else this.sound.play("pickup");if(d.xp)this.addXp(d.xp);}}
  }
  private loop=(time:number)=>{const dt=Math.min(.05,(time-(this.last||time))/1000);this.last=time;
    if(this.phase==="playing"){this.hitstop=Math.max(0,this.hitstop-dt);if(this.hitstop<=0){this.accumulator+=dt;while(this.accumulator>=1/60&&this.phase==="playing"){this.step(1/60);this.accumulator-=1/60;}}this.drawTime+=dt;this.updateFx(dt);}else{this.accumulator=0;if(this.phase==="lobby")this.drawTime+=dt;}
    this.render(dt);this.publishTimer+=dt;if(this.publishTimer>.1){this.publish();this.publishTimer=0;}this.frame=requestAnimationFrame(this.loop);
  };
  private updateFx(dt:number){for(const f of this.effects){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.kind==="spark")f.vy+=60*dt;}this.effects=this.effects.filter(f=>f.life>0);for(const b of this.beams)b.life-=dt;this.beams=this.beams.filter(b=>b.life>0);this.shake=Math.max(0,this.shake-dt*15);}
  private render(dt:number){const c=this.ctx,w=this.width,h=this.height,p=this.position(),lobby=this.phase==="lobby";
    const focus=lobby?{x:560+Math.sin(this.drawTime*.06)*35,y:295}:p;this.camera.x+=(focus.x-this.camera.x)*Math.min(1,dt*7);this.camera.y+=(focus.y-this.camera.y)*Math.min(1,dt*7);
    const shake=this.reduced?0:this.shake,ox=Math.round(w/2-this.camera.x+(Math.random()-.5)*shake),oy=Math.round(h/2-this.camera.y+(Math.random()-.5)*shake);
    c.fillStyle="#142033";c.fillRect(0,0,w,h);c.save();c.translate(ox,oy);c.drawImage(this.city.ground,0,0);
    // Pixel reflections, lamp halos and moving rain create atmosphere behind the combat.
    for(const l of this.city.lights){c.globalAlpha=.065;c.fillStyle=l.color;c.fillRect(l.x-24,l.y+4,48,33);c.fillRect(l.x-16,l.y+37,32,16);c.globalAlpha=1;}
    if(this.gate){const t=this.drawTime;c.fillStyle="#8fc7c0";c.globalAlpha=.15+.08*Math.sin(t*3);c.fillRect(525,161,70,38);c.globalAlpha=1;this.label("NEXT DISTRICT",560,175,"#c3e6d8",8);this.label("E / TAP INTERACT",560,188,"#86b4b1",6);}
    for(const z of this.zones){c.fillStyle="#e89d7233";this.disc(z.x,z.y,z.r);c.strokeStyle="#eaa078";c.lineWidth=1;c.stroke();}
    for(const e of this.enemies){const ep=this.enemyPosition(e);if(e.spawn>0){c.globalAlpha=.5;c.strokeStyle="#db9295";c.lineWidth=1;c.strokeRect(ep.x-14,ep.y-8,28,16);c.globalAlpha=1;continue;}
      if(e.windup>0){c.fillStyle="#de7c7c22";c.strokeStyle="#e99990";c.lineWidth=1;if(e.kind===3||e.kind===4){this.disc(ep.x,ep.y,e.kind===3?92:47);c.stroke();}else if(e.kind===1){c.save();c.translate(ep.x,ep.y);c.rotate(Math.atan2(e.dy,e.dx));c.fillRect(0,-8,124,16);c.strokeRect(0,-8,124,16);c.restore();}else{c.beginPath();c.moveTo(ep.x,ep.y);c.lineTo(ep.x+e.dx*130,ep.y+e.dy*130);c.stroke();}}
    }
    for(const d of this.drops){const bob=Math.sin(this.drawTime*4+d.x)*2;if(d.item){const col=RARITY_COLORS[d.item.rarity];c.fillStyle=col+"22";c.fillRect(d.x-8,d.y-39,16,39);c.strokeStyle=col;c.strokeRect(d.x-10,d.y-9,20,15);c.drawImage(itemIcon(d.item.icon),Math.round(d.x-9),Math.round(d.y-16+bob),18,18);}else if(d.heal){c.fillStyle="#b0dca6";c.fillRect(d.x-2,d.y-7+bob,4,10);c.fillRect(d.x-5,d.y-4+bob,10,4);}else{c.fillStyle=d.xp>10?"#d0b0ef":"#a1ddd1";c.beginPath();c.moveTo(d.x,d.y-7+bob);c.lineTo(d.x+4,d.y-3+bob);c.lineTo(d.x,d.y+2+bob);c.lineTo(d.x-4,d.y-3+bob);c.fill();c.fillStyle="#edf0cf";c.fillRect(d.x-1,d.y-5+bob,2,2);}}
    const layers:{y:number;draw:()=>void}[]=[];
    for(const o of this.city.props){layers.push({y:o.y,draw:()=>{if(o.broken||o.opened){c.fillStyle=o.kind==="chest"?"#8e9a9a":"#897262";c.fillRect(o.x-18,o.y-3,16,4);c.fillRect(o.x+6,o.y+4,12,3);return;}this.shadow(o.x,o.y+3,o.w*.55,10);c.drawImage(o.art,Math.round(o.x-56),Math.round(o.y-88));if(o.kind==="chest"&&distance(p,o)<68&&!lobby)this.label("E · OPEN",o.x,o.y-45,"#eecb8f",7);}});}
    for(const e of this.enemies){if(e.spawn>0)continue;const ep=this.enemyPosition(e);layers.push({y:ep.y,draw:()=>{const size=e.kind===3?70:e.elite?45:36;this.shadow(ep.x,ep.y+2,size*.35,5);c.save();c.translate(Math.round(ep.x),Math.round(ep.y));if(p.x<ep.x)c.scale(-1,1);if(e.flash>0)c.filter="brightness(1.8)";c.drawImage(foe(e.kind,Math.floor(this.drawTime*(e.charge?16:8)),e.windup>0),-size/2,-size*.84,size,size);c.filter="none";c.restore();if(e.hp<e.max){c.fillStyle="#172331";c.fillRect(ep.x-12,ep.y-size*.85-3,24,3);c.fillStyle=e.elite?"#d8b58a":"#cc9194";c.fillRect(ep.x-12,ep.y-size*.85-3,24*e.hp/e.max,2);}if(e.chill>0){c.strokeStyle="#8ad7e0";c.strokeRect(ep.x-10,ep.y-14,20,12);}}});}
    if(!lobby)layers.push({y:p.y,draw:()=>this.drawPlayer(p.x,p.y,1)});
    layers.sort((a,b)=>a.y-b.y);for(const l of layers)l.draw();
    if(!lobby){const orbit=rank(this.build,"orbit");for(let i=0;i<(orbit?orbit+1:0);i++){const a=this.orbitTime*2.3+i*Math.PI*2/(orbit+1),x=p.x+Math.cos(a)*46,y=p.y+Math.sin(a)*46;this.shadow(x,y+4,7,3);c.fillStyle="#243e4b";c.fillRect(x-6,y-9,12,8);c.fillStyle="#b1d0bb";c.fillRect(x-5,y-10,10,6);c.fillStyle="#f0c790";c.fillRect(x-2,y-8,4,2);}}
    for(const b of this.shots){c.save();c.translate(Math.round(b.x),Math.round(b.y-8));c.rotate(b.type==="blade"?b.age*17:Math.atan2(b.vy,b.vx));if(b.hostile){c.fillStyle="#5a3047";c.fillRect(-6,-5,12,10);c.fillStyle="#e9918b";c.fillRect(-4,-3,8,6);c.fillStyle="#ffe0af";c.fillRect(-2,-2,4,4);}else if(b.type==="blade"){c.fillStyle="#72a5b8";c.fillRect(-10,-3,20,6);c.fillStyle="#dcdfcb";c.fillRect(-8,-1,16,2);}else{c.fillStyle=rank(this.build,"fire")?"#d97768":rank(this.build,"frost")?"#86c7d1":"#d5a970";c.fillRect(-13,-2,14,4);c.fillStyle="#fff2c9";c.fillRect(-4,-1,7,2);}c.restore();}
    for(const g of this.grenades){const t=g.age/.6,x=g.x+(g.tx-g.x)*t,y=g.y+(g.ty-g.y)*t,jump=Math.sin(t*Math.PI)*48;this.shadow(x,y,5,2);c.save();c.translate(x,y-jump-8);c.rotate(t*7);c.fillStyle="#263b52";c.fillRect(-5,-5,10,10);c.fillStyle="#d6b98d";c.fillRect(-3,-4,6,7);c.fillStyle="#f7d59b";c.fillRect(0,-7,2,3);c.restore();}
    for(const b of this.beams){c.globalAlpha=Math.min(1,b.life*8);c.strokeStyle=b.color;c.lineWidth=2;c.beginPath();b.points.forEach((p,i)=>{if(!i)c.moveTo(p.x,p.y-12);else{const before=b.points[i-1];c.lineTo((p.x+before.x)/2+Math.sin(this.drawTime*90)*5,(p.y+before.y)/2-17);c.lineTo(p.x,p.y-12);}});c.stroke();c.globalAlpha=1;}
    for(const f of this.effects){const t=1-f.life/f.max;c.globalAlpha=Math.min(1,f.life/f.max*2);c.fillStyle=f.color;c.strokeStyle=f.color;
      if(f.kind==="spark")c.fillRect(Math.round(f.x),Math.round(f.y-6),f.size,f.size);
      if(f.kind==="text")this.label(f.text??"",f.x,f.y-26,f.color,f.size);
      if(f.kind==="ring"){c.lineWidth=3*(1-t)+1;c.beginPath();c.ellipse(f.x,f.y,Math.max(1,f.size*t),Math.max(1,f.size*t*.7),0,0,Math.PI*2);c.stroke();}
      if(f.kind==="blast"){c.globalAlpha=(1-t)*.45;this.disc(f.x,f.y,f.size*(.2+t*.8));c.globalAlpha=(1-t)*.7;for(let i=0;i<8;i++){const a=i*Math.PI/4,r=f.size*t;c.fillRect(f.x+Math.cos(a)*r-2,f.y+Math.sin(a)*r*.7-2,4,4);}}
      if(f.kind==="ghost"){c.globalAlpha=(1-t)*.3;c.drawImage(actor(this.selected.species,"dash",0),Math.round(f.x-22),Math.round(f.y-45),44,50);}c.globalAlpha=1;
    }
    // Sparse rain is drawn in the world, never across menus or HUD panels.
    if(!this.reduced){c.strokeStyle="#bbcbd21d";c.lineWidth=1;for(let i=0;i<65;i++){const x=(i*147+this.drawTime*27)%1120,y=(i*79+this.drawTime*160)%880;c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y+7);c.stroke();}}
    // Warm pools of light fall across the street; cool corners stay readable.
    c.globalCompositeOperation="screen";
    for(const l of this.city.lights){if(l.x+160<this.camera.x-w/2||l.x-160>this.camera.x+w/2||l.y+160<this.camera.y-h/2||l.y-160>this.camera.y+h/2)continue;const glow=c.createRadialGradient(l.x,l.y,4,l.x,l.y,145);glow.addColorStop(0,l.color+"25");glow.addColorStop(.4,l.color+"12");glow.addColorStop(1,l.color+"00");c.fillStyle=glow;c.fillRect(l.x-145,l.y-145,290,290);}
    c.globalCompositeOperation="source-over";
    c.restore();
    if(lobby){c.fillStyle="#131c2c77";c.fillRect(0,0,w,h);const bounds=document.getElementById("pixel-portrait")?.getBoundingClientRect();if(bounds&&bounds.width){const sx=bounds.x/innerWidth*w,sy=bounds.y/innerHeight*h,sw=bounds.width/innerWidth*w,sh=bounds.height/innerHeight*h;const scale=Math.min(sw/53,sh/69);this.drawPlayer(sx+sw/2,sy+sh*.88,scale,true);}}
  }
  private disc(x:number,y:number,r:number){const c=this.ctx;c.beginPath();c.ellipse(x,y,r,r*.7,0,0,Math.PI*2);c.fill();}
  private shadow(x:number,y:number,rx:number,ry:number){this.ctx.fillStyle="#0b172b66";this.ctx.beginPath();this.ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);this.ctx.fill();}
  private label(text:string,x:number,y:number,color:string,size=8){const c=this.ctx;c.font=`bold ${Math.round(size)}px monospace`;c.textAlign="center";c.fillStyle="#172031";c.fillText(text,Math.round(x)+1,Math.round(y)+1);c.fillStyle=color;c.fillText(text,Math.round(x),Math.round(y));}
  private drawPlayer(x:number,y:number,scale:number,lobby=false){const c=this.ctx;let pose:Pose=lobby?"idle":this.hurtPose>0?"hurt":this.dashing>0?"dash":this.casting>0?"cast":this.firePose>0?"fire":this.roam?"run":"idle";const frame=pose==="fire"?Math.floor((.14-this.firePose)/.14*7):pose==="cast"?Math.floor((.27-this.casting)/.27*7):Math.floor(this.drawTime*(pose==="run"?14:5));const size=44*scale;this.shadow(x,y+1,size*.32,size*.1);c.save();c.translate(Math.round(x),Math.round(y));if(!lobby&&this.face<0)c.scale(-1,1);if(this.immune>0&&!lobby&&Math.floor(this.drawTime*18)%2===0)c.globalAlpha=.45;c.drawImage(actor(this.selected.species,pose,frame),-size/2,-size*.95,size,size*1.125);c.restore();}
  debug={state:()=>this.snapshot(),position:()=>this.position(),teleport:(x:number,y:number)=>this.player.setTranslation({x,y:0,z:y},true),physics:()=>this.world.bodies.len(),grantXp:(n=200)=>this.addXp(n),defeat:()=>{this.immune=0;this.hurt(9999);},boss:()=>{this.elapsed=Math.max(this.elapsed,91);this.spawn(3);},win:()=>{for(const e of this.enemies)if(e.kind===3){e.spawn=0;this.hit(e,e.hp+1,true);}},power:(id:Power,n=2)=>{this.build[id]=clamp(n,0,UPGRADES.find(u=>u.id===id)?.max??0);},step:(seconds:number)=>{for(let n=0;n<seconds*60;n++){if(this.phase==="upgrade")this.chooseUpgrade(this.options[0].id);this.step(1/60);this.updateFx(1/60);}},spawn:(kind:number)=>this.spawn(kind),loot:()=>{const p=this.position();this.drops.push({...p,xp:0,heal:0,item:rollItem(5,true,this.runId),age:0});},district:()=>this.changeDistrict(),clips:()=>["idle","run","fire","dash","cast","hurt"]};
}
