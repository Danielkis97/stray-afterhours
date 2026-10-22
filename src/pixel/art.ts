import type { Species } from "../model";
export type Pose="idle"|"run"|"fire"|"dash"|"cast"|"hurt";
type C=CanvasRenderingContext2D;
const ink="#171b2b",dark="#293043",shade="#45465b",paper="#e3dcc8",gold="#e6b56e";
const rect=(c:C,x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c:C,points:number[][],color:string)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
function block(c:C,x:number,y:number,w:number,h:number,color:string){rect(c,x-1,y-1,w+2,h+2,ink);rect(c,x,y,w,h,color);rect(c,x,y,w,1,paper+"55");}
const cache=new Map<string,HTMLCanvasElement>();
export function actor(species:Species,pose:Pose,frame:number):HTMLCanvasElement{
  const f=frame%8,key=`${species}:${pose}:${f}`;const saved=cache.get(key);if(saved)return saved;
  const canvas=document.createElement("canvas");canvas.width=64;canvas.height=72;const c=canvas.getContext("2d")!;c.imageSmoothingEnabled=false;
  const moving=pose==="run",step=moving?Math.round(Math.sin(f*Math.PI/4)*4):0,bob=moving?Math.abs(step)*.4:pose==="idle"&&f>3?-1:0;
  const lean=pose==="dash"?5:pose==="fire"?-Math.round(3*(1-f/7)):0; c.translate(lean,-Math.floor(bob));
  const skin=species==="frog"?"#a7bc70":species==="robot"?"#a5b9c5":species==="bear"?"#b89572":species==="devil"?"#c77773":species==="bunny"?"#c8bdac":"#7ebcaa";
  const shadow=species==="frog"?"#647c4f":species==="robot"?"#647e93":species==="devil"?"#815767":"#508675";
  // Tail, asymmetric cuffed trousers and planted heel/toe poses.
  if(species!=="frog"&&species!=="robot"){
    poly(c,[[43,49],[51,47],[54,41],[53,36],[50,38],[50,43],[44,44]],ink);
    poly(c,[[43,48],[50,46],[52,40],[51,39],[49,44],[43,45]],shadow);rect(c,50,37,3,4,skin);
  }
  block(c,22,49,8,11+Math.max(0,step),dark);block(c,34,49,8,11-Math.min(0,step),dark);
  rect(c,23,51,2,5,shade);rect(c,35,51,2,5,shade);
  block(c,19,60+step,13,5,paper);rect(c,19,64+step,13,2,"#8899a3");rect(c,20,61+step,5,1,"#fff0d4");
  block(c,33,60-step,13,5,paper);rect(c,33,64-step,13,2,"#8899a3");rect(c,34,61-step,5,1,"#fff0d4");
  poly(c,[[21,32],[41,32],[46,38],[44,52],[20,52],[18,38]],ink);
  poly(c,[[22,33],[40,33],[43,39],[42,50],[22,50],[20,39]],dark);
  rect(c,23,34,17,3,shade);rect(c,22,38,3,10,"#3b4554");rect(c,39,37,3,13,"#202637");
  rect(c,25,49,15,2,"#c19b6b");rect(c,31,35,2,15,"#899393");
  const arm=pose==="cast"?-Math.round(3+Math.sin(f/7*Math.PI)*9):pose==="fire"?-Math.round(5*(1-f/7)):step*.5;
  block(c,15,35+arm,7,12,dark);block(c,43,35-arm,7,12,dark);
  rect(c,15,37+arm,2,8,shade);rect(c,44,37-arm,2,8,shade);
  block(c,15,46+arm,7,6,shadow);rect(c,16,46+arm,4,3,skin);
  block(c,43,46-arm,7,6,shadow);rect(c,44,46-arm,4,3,skin);
  // Strapped instant camera, flash, concentric lens and rainbow print slot.
  poly(c,[[23,32],[25,31],[39,44],[37,46]],"#8e775c");
  block(c,24,39,17,11,"#bfc5bc");rect(c,25,40,15,2,paper);rect(c,27,37,6,3,"#879793");
  block(c,31,42,7,7,"#354451");rect(c,33,43,3,4,"#6f9ea9");rect(c,33,43,2,1,"#bce5d2");
  rect(c,25,43,3,3,pose==="fire"&&f<4?"#ffffd5":"#e2d4a1");rect(c,26,49,3,2,"#b76c69");rect(c,29,49,3,2,gold);rect(c,32,49,3,2,"#85bbaa");
  // Sculpted pixel silhouette: cheeks, jaw, ear notches and rim light.
  poly(c,[[20,14],[25,11],[39,11],[44,15],[48,21],[47,29],[42,34],[24,34],[17,28],[16,21]],ink);
  poly(c,[[21,15],[26,12],[38,12],[43,16],[46,22],[45,28],[40,32],[25,32],[19,27],[18,21]],shadow);
  poly(c,[[22,15],[28,13],[37,13],[42,17],[44,23],[40,28],[24,28],[20,24]],skin);
  rect(c,26,14,11,2,"#c2d4b1");rect(c,21,19,3,4,"#a3cdb0");
  if(species==="cat"||species==="bunny"){
    poly(c,[[18,19],[15,12],[18,8],[24,12],[25,17]],ink);poly(c,[[19,17],[17,12],[19,10],[23,13]],skin);rect(c,18,11,2,4,"#c38b9b");
    poly(c,[[40,16],[43,9],[47,10],[49,15],[46,21]],ink);poly(c,[[42,16],[45,11],[47,13],[46,18]],skin);rect(c,44,12,2,4,"#c38b9b");
    // The test cat's distinctive white rabbit headband.
    block(c,25,1,6,13,paper);rect(c,27,3,2,8,"#b98298");rect(c,25,1,4,2,"#f2e9d0");
    block(c,35,0,6,14,paper);rect(c,37,2,2,9,"#b98298");rect(c,36,0,4,2,"#f2e9d0");
    rect(c,24,12,18,2,paper);
  }else if(species==="frog"){
    block(c,18,12,9,7,skin);block(c,38,12,9,7,skin);
    poly(c,[[20,12],[24,6],[40,6],[44,13]],ink);rect(c,24,7,16,7,"#845464");rect(c,20,13,26,3,"#c77a86");rect(c,29,9,6,3,paper);
  }else if(species==="robot"){
    block(c,18,14,29,19,"#839baa");rect(c,21,15,23,3,"#c2d0cb");rect(c,19,18,2,12,"#5b788a");
    block(c,13,20,5,10,gold);block(c,47,20,5,10,gold);rect(c,31,6,2,7,"#aabdbd");block(c,29,3,6,4,"#e98668");
  }else if(species==="devil"){
    poly(c,[[18,16],[19,5],[26,14]],paper);poly(c,[[39,14],[46,5],[46,19]],paper);
  }else {block(c,16,11,9,9,shadow);block(c,40,11,9,9,shadow);}
  if(species==="robot"){
    block(c,23,21,19,7,"#242b43");rect(c,25,23,5,2,"#a0dbcd");rect(c,35,23,5,2,"#a0dbcd");rect(c,27,31,11,1,"#37435b");
  }else{
    block(c,19,20,12,7,gold);block(c,34,20,12,7,gold);rect(c,31,22,3,2,gold);
    rect(c,20,21,10,4,"#232b39");rect(c,35,21,10,4,"#232b39");rect(c,21,21,5,1,"#738986");rect(c,36,21,5,1,"#738986");
    rect(c,29,28,7,3,"#bbaaa0");rect(c,31,27,3,2,"#d78c9f");rect(c,31,31,4,1,ink);
    if(species==="cat"){rect(c,13,28,9,1,"#b3cebb");rect(c,15,31,8,1,"#91ac9d");rect(c,43,28,8,1,"#b3cebb");}
  }
  if(pose==="hurt"){c.globalCompositeOperation="source-atop";rect(c,-8,0,80,72,"#fff4dbcc");}
  cache.set(key,canvas);return canvas;
}
export function foe(kind:number,frame:number,windup=false):HTMLCanvasElement{
  const f=frame%4,key=`e${kind}:${f}:${windup}`;const saved=cache.get(key);if(saved)return saved;
  const a=document.createElement("canvas");a.width=64;a.height=64;const c=a.getContext("2d")!;
  const red=windup?"#ffe2a0":"#ed8976",blue=windup?"#f6bf78":"#7cbec0",step=f<2?2:-2;
  if(kind===0){ // Sewer rat: long muzzle, curved tail, hunched back and crawling paws.
    poly(c,[[40,45],[51,42],[55,35],[58,36],[56,44],[47,49]],ink);rect(c,49,39,3,7,"#a77f87");
    block(c,17,46+step,9,5,"#887a90");block(c,35,46-step,10,5,"#887a90");
    poly(c,[[13,42],[15,29],[23,22],[37,23],[45,32],[46,46],[28,50]],ink);
    poly(c,[[16,39],[18,29],[25,24],[36,25],[42,33],[43,44],[28,47]],"#665b76");rect(c,22,28,14,4,"#8b718b");
    block(c,13,21,10,11,"#8a677f");block(c,33,20,10,11,"#8a677f");rect(c,16,23,4,6,"#bd8892");rect(c,36,22,4,6,"#bd8892");
    poly(c,[[15,34],[33,32],[39,40],[32,47],[16,44],[10,40]],"#9e8892");rect(c,14,36,5,3,red);rect(c,28,35,5,3,red);block(c,12,41,7,3,"#e2a9a0");rect(c,20,44,2,4,paper);
  }else if(kind===1){ // Blade hound, diagonal racing silhouette.
    block(c,16,45+step,7,8,dark);block(c,36,45-step,7,8,dark);
    poly(c,[[12,42],[17,26],[27,20],[41,24],[47,39],[43,47],[21,48]],ink);
    poly(c,[[16,39],[20,28],[29,23],[39,27],[43,40],[39,44],[22,44]],"#788b91");
    poly(c,[[18,26],[14,15],[24,21],[40,19],[49,15],[45,32],[36,37],[20,35]],ink);
    poly(c,[[19,26],[18,20],[25,24],[39,22],[45,20],[41,31],[34,34],[22,32]],"#aaa99b");rect(c,21,27,7,3,red);rect(c,35,26,7,3,red);rect(c,29,32,6,3,"#d09876");
    poly(c,[[17,36],[9,44],[10,51],[19,46]],"#c7cab7");poly(c,[[42,34],[50,40],[52,48],[44,43]],"#c7cab7");
  }else if(kind===2){ // Hooded lantern smuggler.
    poly(c,[[16,54],[19,29],[24,19],[39,18],[45,28],[48,54],[40,51],[34,55],[27,51]],ink);
    poly(c,[[20,51],[22,30],[28,22],[37,21],[42,29],[44,51],[35,48],[28,51]],"#485f68");rect(c,24,33,4,15,"#637e78");
    poly(c,[[24,26],[31,21],[39,25],[39,35],[25,35]],"#202b39");rect(c,27,28,3,3,blue);rect(c,35,28,3,3,blue);
    block(c,45,35,3,17,"#b6a67c");block(c,43,37,10,12,"#b88b5e");rect(c,45,39,6,7,red);rect(c,47,40,2,5,"#ffe3a5");
  }else if(kind===3){ // Armored Warden with shield, articulated feet and exhaust.
    block(c,12,49+step,14,10,dark);block(c,37,49-step,14,10,dark);rect(c,13,54+step,12,4,"#788e9b");rect(c,38,54-step,12,4,"#788e9b");
    block(c,14,18,36,31,"#5e7183");rect(c,17,20,29,6,"#a3aaa5");rect(c,18,29,27,17,"#354756");
    block(c,21,11,22,19,"#a2aa9e");block(c,24,16,16,8,"#293446");rect(c,26,18,12,3,red);
    block(c,5,24,10,24,"#6e8291");block(c,49,24,10,24,"#6e8291");rect(c,7,26,5,12,"#a4ad9f");rect(c,51,26,5,12,"#a4ad9f");
    block(c,23,32,18,12,"#c6ad78");rect(c,27,35,10,6,red);rect(c,30,35,4,6,"#fff0c2");
    for(let x=17;x<47;x+=6)rect(c,x,44,3,3,"#ab9976");
  }else if(kind===4){ // Unstable spore carrier.
    block(c,21,48+step,8,6,"#596c67");block(c,36,48-step,8,6,"#596c67");
    poly(c,[[17,45],[14,30],[20,21],[33,18],[46,25],[49,38],[42,48],[27,51]],ink);
    poly(c,[[20,43],[17,31],[23,24],[34,21],[43,27],[46,37],[40,45],[28,48]],"#658d7b");
    block(c,13,24,9,10,"#a4b780");block(c,39,18,11,10,"#a4b780");block(c,28,15,8,9,"#a4b780");
    rect(c,21,32,6,4,red);rect(c,36,31,6,4,red);rect(c,27,41,10,2,ink);rect(c,25,25,8,3,"#b3c087");
  }else{ // Shield bearer: clearly protected front.
    block(c,20,47+step,8,8,dark);block(c,36,47-step,8,8,dark);block(c,21,25,23,24,"#765f75");
    block(c,23,14,20,17,"#b3a28e");block(c,25,19,16,6,ink);rect(c,28,21,10,2,red);
    poly(c,[[12,29],[31,26],[34,46],[25,55],[14,49]],ink);poly(c,[[15,31],[28,29],[30,44],[25,50],[17,46]],"#8e95a1");
    rect(c,20,33,3,13,"#d0c5a7");rect(c,17,37,10,3,"#d0c5a7");block(c,44,28,4,23,"#9b8b75");rect(c,42,25,8,6,gold);
  }
  cache.set(key,a);return a;
}
export function itemIcon(index:number):HTMLCanvasElement{
  const key=`item${index}`,saved=cache.get(key);if(saved)return saved;const a=document.createElement("canvas");a.width=32;a.height=32;const c=a.getContext("2d")!;
  if(index===0){block(c,5,9,22,15,"#bac9bb");block(c,13,11,11,11,"#41586b");rect(c,16,14,5,5,"#8dd5d0");rect(c,7,11,4,4,gold);}
  else if(index===4){poly(c,[[7,4],[19,4],[19,20],[27,22],[27,27],[6,27]],ink);rect(c,8,6,10,15,"#8dbfb2");rect(c,8,21,17,4,gold);rect(c,6,26,21,2,paper);}
  else if(index===11){poly(c,[[17,2],[7,18],[15,18],[11,30],[27,12],[18,12],[23,2]],ink);poly(c,[[18,5],[11,16],[18,16],[15,24],[23,14],[15,14]],gold);}
  else if(index===19){block(c,5,8,22,17,"#b99ac1");rect(c,8,11,16,7,dark);rect(c,10,13,4,4,paper);rect(c,19,13,4,4,paper);rect(c,9,22,13,2,gold);}
  else if(index===13){poly(c,[[24,2],[28,3],[25,14],[14,25],[7,19],[18,8]],ink);poly(c,[[24,5],[25,6],[22,13],[14,22],[10,19],[20,9]],"#c5d5ce");poly(c,[[24,5],[24,9],[12,21],[10,19]],"#82b0c0");poly(c,[[7,16],[17,25],[14,28],[4,19]],gold);poly(c,[[8,22],[11,25],[6,30],[3,27]],"#a78c82");}
  else if(index===1){block(c,8,7,16,18,"#8cacae");rect(c,10,10,12,12,dark);poly(c,[[16,10],[22,16],[16,22],[10,16]],gold);rect(c,15,2,3,7,paper);rect(c,15,24,3,7,paper);rect(c,2,15,7,3,paper);rect(c,24,15,7,3,paper);}
  else if(index===2){for(const x of [6,20]){rect(c,x,13,5,16,"#879bad");poly(c,[[x-3,14],[x+2,4],[x+8,14]],gold);rect(c,x+1,13,2,10,paper);}}
  else if(index===3){rect(c,5,7,3,19,"#758c9f");rect(c,13,7,3,19,"#758c9f");rect(c,21,7,3,19,"#758c9f");rect(c,2,15,24,4,gold);poly(c,[[23,10],[31,17],[23,23]],paper);}
  else if(index===5){c.strokeStyle="#9cd9d4";c.lineWidth=2;for(const radius of [5,10,14]){c.beginPath();c.arc(16,16,radius,0,Math.PI*2);c.stroke();}rect(c,13,13,6,6,paper);}
  else if(index===7){rect(c,5,7,7,17,"#b97486");rect(c,20,7,7,17,"#85afc1");rect(c,8,23,16,6,"#b9bbb0");rect(c,5,4,7,6,paper);rect(c,20,4,7,6,paper);rect(c,12,13,8,10,ink);}
  else if(index===8){poly(c,[[14,29],[14,19],[6,18],[3,10],[12,11],[16,17],[18,7],[26,4],[26,13],[19,19],[18,29]],ink);poly(c,[[15,28],[15,18],[8,16],[5,12],[11,13],[17,19],[20,10],[24,7],[24,12],[18,20],[18,28]],"#a0ca9c");rect(c,15,19,2,10,"#dec99c");}
  else if(index===15){poly(c,[[4,10],[8,5],[14,5],[17,9],[20,5],[26,5],[30,10],[28,19],[17,29],[6,20]],"#bf748b");rect(c,9,10,4,13,paper);rect(c,22,10,4,13,paper);rect(c,9,23,3,2,gold);rect(c,22,23,3,2,gold);}
  else if(index===16){rect(c,4,5,5,15,"#90b4b4");rect(c,5,19,21,5,gold);poly(c,[[21,13],[31,21],[21,29]],paper);rect(c,2,4,10,3,paper);}
  else if(index===6){poly(c,[[12,5],[19,5],[29,13],[25,18],[22,15],[23,28],[9,28],[10,15],[6,18],[2,13]],ink);poly(c,[[12,7],[19,7],[26,13],[24,15],[20,12],[21,25],[11,25],[12,12],[7,15],[5,13]],"#879aa0");rect(c,15,9,2,16,gold);}
  else if(index===9){poly(c,[[16,2],[20,12],[24,9],[27,23],[20,29],[10,28],[5,21],[12,11]],"#da765c");poly(c,[[16,12],[19,21],[16,26],[10,21]],gold);}
  else if(index===10){rect(c,14,3,4,26,"#a4e0df");rect(c,3,14,26,4,"#a4e0df");for(let i=7;i<26;i+=4){rect(c,i,i,3,3,"#a4e0df");rect(c,29-i,i,3,3,"#a4e0df");}}
  else if(index===12){block(c,5,7,10,10,"#9bcaba");block(c,18,18,10,10,"#9bcaba");rect(c,8,10,4,4,gold);rect(c,21,21,4,4,gold);}
  else if(index===17){block(c,7,11,18,17,"#63778a");rect(c,10,13,3,10,"#a7b9b4");rect(c,14,6,6,5,gold);rect(c,19,3,5,4,"#ef906b");}
  else{poly(c,[[16,3],[21,11],[29,16],[21,21],[16,29],[11,21],[3,16],[11,11]],ink);poly(c,[[16,6],[19,13],[26,16],[19,19],[16,26],[13,19],[6,16],[13,13]],gold);rect(c,14,13,5,6,"#fff0c0");}
  cache.set(key,a);return a;
}
export const iconUrl=(i:number)=>itemIcon(i).toDataURL();
