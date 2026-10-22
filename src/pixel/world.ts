import { seedRandom } from "./rules";
type C=CanvasRenderingContext2D;
export const WORLD={width:1120,height:880,left:64,right:1056,top:144,bottom:800};
export const DISTRICTS=[{name:"LANTERN MARKET",floor:"#34394c",tile:"#42485b",edge:"#222b3e",light:"#edb477",accent:"#ca6f8b",detail:"#668580"},{name:"THE SPILLWAY",floor:"#2d414b",tile:"#3b535b",edge:"#1e303e",light:"#8ac9b5",accent:"#87b4bb",detail:"#7a9c84"},{name:"LAST TRAIN YARD",floor:"#3d3b4b",tile:"#504a58",edge:"#2c2d3f",light:"#ecaa6c",accent:"#bd8b73",detail:"#8c9590"}];
export type Prop={id:number;kind:"vent"|"crate"|"chest"|"stall"|"planter"|"cabinet";x:number;y:number;w:number;h:number;hp:number;broken:boolean;opened:boolean;art:HTMLCanvasElement;};
export type City={ground:HTMLCanvasElement;props:Prop[];district:number;lights:{x:number;y:number;color:string}[];};
const r=(c:C,x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function text(c:C,s:string,x:number,y:number,size:number,color:string){c.font=`bold ${size}px monospace`;c.fillStyle=color;c.fillText(s,x,y);}
function propArt(kind:Prop["kind"],district:number){
  const a=document.createElement("canvas");a.width=112;a.height=104;const c=a.getContext("2d")!;const p=DISTRICTS[district];
  // Each object is painted in stepped planes; its base is at (56, 91).
  if(kind==="vent"){
    r(c,16,41,80,49,"#172131");r(c,18,46,76,43,"#556576");r(c,18,46,76,4,"#94a2a0");r(c,20,52,71,34,"#455365");
    for(let x=24;x<88;x+=7){r(c,x,54,3,25,"#222f42");r(c,x+3,55,1,25,"#80918f");}
    r(c,16,33,80,15,"#849292");r(c,18,34,76,2,"#bdbeaa");r(c,22,37,68,8,"#657a83");
    r(c,38,32,36,14,"#354759");r(c,43,30,26,16,"#364b59");r(c,47,32,19,11,"#202f40");
    r(c,54,32,3,12,"#829593");r(c,45,37,21,3,"#829593");r(c,53,36,5,5,"#c1bfa4");
    r(c,22,82,8,8,"#1b2839");r(c,81,82,8,8,"#1b2839");r(c,24,38,8,5,p.light);
  }else if(kind==="crate"||kind==="chest"){
    const chest=kind==="chest";r(c,31,52,50,39,"#1c2133");r(c,33,54,46,35,chest?"#647c86":"#896f65");r(c,33,54,46,4,chest?"#a6bab5":"#b9a081");
    for(let y=62;y<87;y+=7)r(c,35,y,42,2,chest?"#3a5361":"#5c4c50");
    r(c,31,48,50,12,chest?"#96a89f":"#a78c73");r(c,33,49,46,2,"#d4b58a");
    if(chest){r(c,38,49,4,39,p.light);r(c,70,49,4,39,p.light);r(c,53,61,9,11,"#252f43");r(c,56,63,3,6,p.light);}
    else{for(let i=0;i<32;i++)r(c,38+i,57+i,3,2,"#b0997d");r(c,36,56,4,32,"#b69e7f");r(c,74,56,3,32,"#b69e7f");}
  }else if(kind==="stall"){
    r(c,12,38,4,53,"#4b4350");r(c,94,38,4,53,"#4b4350");r(c,12,36,86,4,"#151f31");
    r(c,8,21,94,20,"#dfc19a");for(let x=8;x<102;x+=16)r(c,x,21,8,20,p.accent);r(c,8,20,94,2,"#f0d6ac");
    for(let x=8;x<100;x+=8)r(c,x,39,7,5,x%16===8?p.accent:"#cfb696");
    r(c,15,64,80,25,"#69505a");r(c,14,60,82,7,"#c49579");r(c,17,62,76,2,"#e6b789");
    for(let i=0;i<7;i++){r(c,20+i*10,53+(i%2)*2,7,8,i%2?"#a3b47c":"#c77871");r(c,22+i*10,52+(i%2)*2,3,2,"#d2c997");}
    r(c,25,70,59,12,"#263442");text(c,"NIGHT BITES",29,79,7,"#dfb78a");
  }else if(kind==="planter"){
    r(c,29,67,56,23,"#635862");r(c,27,66,60,5,"#ab8b79");r(c,31,73,52,2,"#9b7d70");
    for(let i=0;i<9;i++){const x=30+i*6,y=41+(i%3)*8;r(c,x,y,7,27,"#344d50");r(c,x-4,y+3,14,5,"#52766c");r(c,x-1,y,6,4,"#88a07e");r(c,x+4,y+12,8,4,"#688c75");}
  }else{
    r(c,35,24,42,67,"#1e2536");r(c,37,26,38,63,"#707f87");r(c,37,26,38,3,"#abb9ad");r(c,40,32,30,31,"#293c4d");
    for(let y=35;y<60;y+=9)for(let x=43;x<68;x+=8){r(c,x,y,5,6,(x+y)%3?p.light:p.accent);r(c,x,y,5,1,"#ecd8af");}
    r(c,40,68,21,3,"#273543");r(c,64,68,5,7,p.light);r(c,41,78,28,7,"#293547");
  }
  return a;
}
export function city(district=0,seed=1):City{
  const random=seedRandom(seed),p=DISTRICTS[district],ground=document.createElement("canvas");ground.width=WORLD.width;ground.height=WORLD.height;const c=ground.getContext("2d")!;
  r(c,0,0,WORLD.width,WORLD.height,"#152033");
  // Laid paving with actual grout, chips, curb stones and sporadic repairs.
  for(let y=112;y<832;y+=24)for(let x=32;x<1088;x+=32){const n=random();r(c,x,y,31,23,n>.8?p.tile:p.floor);r(c,x,y,31,1,n>.6?"#62707844":"#92948e18");r(c,x+31,y,1,24,p.edge);r(c,x,y+23,32,1,p.edge);
    if(n>.73){r(c,x+3+Math.floor(random()*20),y+4+Math.floor(random()*12),2,1,"#b6b69a33");r(c,x+18,y+18,4,1,"#111e3244");}}
  // Central asphalt lane gives combat silhouettes a quiet background.
  r(c,230,142,660,660,district===1?"#30444d":"#33394a");
  for(let y=145;y<800;y+=11)for(let x=232;x<888;x+=22){const xx=x+(Math.floor(y/11)%2?10:0),n=random();r(c,xx,y,20,9,n>.75?"#48526555":n>.4?"#29354877":"#3c465955");r(c,xx+2,y,16,1,"#7a858122");}
  for(let i=0;i<900;i++){const x=232+random()*654,y=145+random()*650;r(c,x,y,random()>.85?3:1,1,random()>.5?"#707b8233":"#14233844");}
  for(let x=224;x<=888;x+=664){r(c,x,144,5,654,"#7c86824d");r(c,x+4,144,2,654,"#19293b");}
  for(let y=170;y<800;y+=120){r(c,550,y,4,28,"#c2ad7544");r(c,566,y,4,28,"#c2ad7544");}
  // Small drain gratings, patched cracks and irregular puddle islands.
  for(let i=0;i<20;i++){const x=90+random()*930,y=160+random()*590;r(c,x,y,28,5,p.edge);for(let n=0;n<8;n++)r(c,x+n*4,y,1,4,"#6d8681");}
  for(let i=0;i<30;i++){const x=80+random()*940,y=150+random()*620;r(c,x,y,24,1,"#151f3299");r(c,x+12,y-3,1,7,"#151f3299");}
  for(let i=0;i<22;i++){const x=95+random()*900,y=170+random()*570,w=18+random()*50;r(c,x,y,w,7,"#233747");r(c,x+4,y-4,w-7,4,"#263d4c");r(c,x+9,y+7,w-13,3,"#1e3444");r(c,x+7,y+2,w-15,1,p.light+"33");}
  // Brick storefronts, inset windows, pipes and shutters at the back of the arena.
  const lights:City["lights"]=[];
  for(let i=0;i<6;i++){
    const x=55+i*172;r(c,x,15,164,117,"#283044");
    for(let y=20;y<120;y+=9)for(let xx=x;xx<x+160;xx+=18){r(c,xx+(Math.floor(y/9)%2)*8,y,16,7,random()>.7?"#4d4b5b":"#3d3e51");r(c,xx+1,y,14,1,"#76707733");}
    r(c,x-3,10,168,8,"#686876");r(c,x,18,164,4,"#171d31");r(c,x+8,65,145,67,"#1d293b");r(c,x+11,68,139,58,"#4a5665");
    for(let y=70;y<125;y+=5){r(c,x+12,y,137,2,"#7c838155");r(c,x+12,y+2,137,1,"#293849");}
    r(c,x+10,30,142,24,"#1c2a3d");r(c,x+11,31,140,1,p.light);r(c,x+11,53,140,2,p.accent);
    text(c,["NIGHT MARKET","LOST & FOUND","NOODLE CLUB","STRAY RECORDS","OPEN LATE","AFTER HOURS"][i],x+17,47,12,i%2?p.accent:p.light);
    r(c,x+144,17,4,107,"#768082");r(c,x+146,17,1,106,"#b7afa0");r(c,x+141,99,10,4,"#3b4a59");
    lights.push({x:x+82,y:68,color:i%2?p.accent:p.light});
    r(c,x+23,99,8,18,"#293444");r(c,x+29,112,21,3,"#293444");
  }
  for(const x of [32,1067]){r(c,x,126,22,678,"#202c3d");for(let y=128;y<807;y+=14){r(c,x+2,y,18,12,"#4e5c67");r(c,x+2,y,18,2,"#82918b");}r(c,x+22,142,9,660,"#0f1d3055");}
  r(c,32,805,1057,28,"#202c3d");for(let x=34;x<1087;x+=22){r(c,x,805,20,12,"#6b797b");r(c,x,805,20,2,"#9faaa0");}
  // Cable crossings and pools of reflected warm light.
  c.strokeStyle="#111c2a";c.lineWidth=2;for(let n=0;n<3;n++){c.beginPath();c.moveTo(35,128+n*5);c.quadraticCurveTo(560,190+n*6,1087,130+n*4);c.stroke();}
  for(let x=100;x<1050;x+=120){r(c,x,148,1,11,"#253144");r(c,x-3,158,7,6,p.light);lights.push({x,y:160,color:p.light});}
  // A second string of paper lanterns makes the market's ceiling visible from play.
  c.strokeStyle="#172137";c.lineWidth=2;c.beginPath();c.moveTo(176,224);c.quadraticCurveTo(560,285,968,224);c.stroke();
  for(let i=0;i<9;i++){const x=215+i*83,y=232+Math.sin(i/8*Math.PI)*26;r(c,x,y,1,12,"#253044");r(c,x-6,y+10,13,15,i%2?p.accent:p.light);r(c,x-4,y+8,9,2,"#e2c49d");r(c,x-4,y+25,9,2,"#a57f72");r(c,x-3,y+11,1,13,"#ffe2b755");r(c,x+3,y+11,1,13,"#22284244");lights.push({x,y:y+22,color:i%2?p.accent:p.light});}
  if(district===1){for(let y=132;y<824;y+=9){r(c,0,y,29,8,y%3?"#214955":"#295665");r(c,5,y+3,17,1,"#78a5a555");r(c,1094,y,26,8,"#214955");}}
  if(district===2){for(const x of [480,638]){r(c,x,146,5,655,"#19273a");r(c,x+1,146,2,655,"#8f969777");}for(let y=158;y<790;y+=24)r(c,471,y,177,5,"#695c5355");}
  // Painted municipal markings and worn posters, not oversized interface decoration.
  c.globalAlpha=.22;text(c,"KEEP CLEAR",480,426,13,"#d7b97e");r(c,470,435,113,2,"#d7b97e");c.globalAlpha=1;
  const props:Prop[]=[];let id=1;
  const add=(kind:Prop["kind"],x:number,y:number,w:number,h:number)=>props.push({id:id++,kind,x,y,w,h,hp:kind==="crate"?24:kind==="chest"?36:Infinity,broken:false,opened:false,art:propArt(kind,district)});
  add("stall",153,245,90,28);add("stall",965,250,90,28);add("stall",152,615,90,28);
  add("cabinet",958,608,40,24);add("cabinet",155,415,40,24);
  add("vent",365,280,80,35);add("vent",750,290,80,35);add("vent",370,620,80,35);add("vent",750,610,80,35);
  add("planter",170,735,55,25);add("planter",955,735,55,25);add("planter",945,405,55,25);
  for(const [x,y] of [[295,200],[816,218],[260,520],[855,510],[470,715],[650,730],[180,525],[930,335]])add("crate",x,y,46,29);
  add("chest",810,720,46,29);add("chest",310,410,46,29);add("chest",880,180,46,29);
  if(district===1){props.find(o=>o.kind==="vent")!.x=300;add("planter",810,448,55,25);add("cabinet",470,680,40,24);}
  if(district===2){props.find(o=>o.kind==="vent")!.y=390;add("crate",510,570,46,29);add("crate",570,590,46,29);}
  // Directional object shadows and wall lamps, painted into the stable ground layer.
  for(const o of props){c.fillStyle="#13233844";c.beginPath();c.moveTo(o.x-o.w/2,o.y);c.lineTo(o.x+o.w/2,o.y);c.lineTo(o.x+o.w/2+30,o.y+31);c.lineTo(o.x-o.w/2+30,o.y+31);c.closePath();c.fill();}
  for(const x of [205,915])for(const y of [370,565,750]){r(c,x,y-36,3,38,"#152336");r(c,x-6,y-42,15,6,"#78867f");r(c,x-3,y-36,9,4,p.light);r(c,x-4,y+1,12,4,"#4b5f6e");lights.push({x,y:y-30,color:p.light});}
  return{ground,props,district,lights};
}
