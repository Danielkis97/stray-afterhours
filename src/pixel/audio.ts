type Cue="shot"|"hit"|"dash"|"pickup"|"upgrade"|"nova"|"end";
export class Sound{
  enabled=true;private ctx:AudioContext|null=null;private noise:AudioBuffer|null=null;private lastShot=0;
  unlock(){try{this.ctx??=new AudioContext();void this.ctx.resume().catch(()=>{});if(!this.noise){this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate,this.ctx.sampleRate);const d=this.noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}}catch{/* Silent play is still available. */}}
  toggle(){this.enabled=!this.enabled;if(this.enabled)this.unlock();return this.enabled;}
  play(kind:Cue){if(!this.enabled||!this.ctx||this.ctx.state!=="running")return;const c=this.ctx,t=c.currentTime;if(kind==="shot"&&t-this.lastShot<.055)return;if(kind==="shot")this.lastShot=t;
    const tone=(from:number,to:number,duration:number,volume:number,type:OscillatorType="triangle",delay=0)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(from,t+delay);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+delay+duration);g.gain.setValueAtTime(.001,t+delay);g.gain.linearRampToValueAtTime(volume,t+delay+.006);g.gain.exponentialRampToValueAtTime(.001,t+delay+duration);o.connect(g);g.connect(c.destination);o.start(t+delay);o.stop(t+delay+duration+.01);};
    const noise=(duration:number,volume:number,freq:number)=>{if(!this.noise)return;const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=this.noise;f.type="bandpass";f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(130,t+duration);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);n.connect(f);f.connect(g);g.connect(c.destination);n.start(t);n.stop(t+duration);};
    if(kind==="shot"){tone(740,230,.055,.024,"square");noise(.04,.025,2100);}
    if(kind==="hit"){tone(110,34,.14,.07);noise(.12,.13,1100);}
    if(kind==="dash"){noise(.16,.09,1800);tone(260,780,.12,.025);}
    if(kind==="pickup")tone(1050,1600,.075,.018,"sine");
    if(kind==="upgrade"){[392,494,587,784].forEach((f,i)=>tone(f,f,.25,.032,"triangle",i*.065));}
    if(kind==="nova"){tone(95,26,.45,.13,"sine");noise(.35,.22,1300);tone(620,170,.2,.035);}
    if(kind==="end"){[294,247,196,147].forEach((f,i)=>tone(f,f*.85,.4,.055,"triangle",i*.1));}
  }
}
