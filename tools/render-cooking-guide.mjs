// Build two silent 16:9 cooking demonstrations from the site's artwork.
// Usage: FFMPEG=/path/to/ffmpeg node tools/render-cooking-guide.mjs
// Pass --samples to review storyboard frames or --steps to render the four
// square method illustrations without encoding either movie.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const media = fileURLToPath(new URL('../src/media/', import.meta.url));
const output = join(media, 'cooking');
const samples = process.argv.includes('--samples');
const stepsOnly = process.argv.includes('--steps');
const proof = join(tmpdir(), 'ritc-recipe-proof');
const fps = 24;
const duration = 36;
const dataURL = async (file, type) => 'data:' + type + ';base64,' + (await readFile(join(media, file))).toString('base64');

function setup({ spanish, body, title, chef, dish }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext('2d', {alpha: false});
  const ink = '#321e31', plum = '#752451', golden = '#ffbd30', green = '#3b581e';
  const chefImage = new Image();
  const dishImage = new Image();
  chefImage.src = chef;
  dishImage.src = dish;
  const fonts = [new FontFace('Fig', 'url(' + body + ')', {weight:'100 900'}),
    new FontFace('Bitter', 'url(' + title + ')', {weight:'800'})];
  fonts.forEach(f=>document.fonts.add(f));
  const { PI, sin, cos, min, max } = Math;
  const tau = 2 * PI;
  const clamp = n => min(1, max(0,n));
  const ease = n => (n=clamp(n),n*n*(3-2*n));
  const mix = (a,b,t) => a+(b-a)*t;
  const copy = (a,b) => spanish?b:a;
  const at = (x,y,r,draw) => {
    c.save(); c.translate(x,y); c.rotate(r); draw(); c.restore();
  };
  const rect = (x,y,w,h,r,fill) => {
    c.fillStyle=fill; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  };
  const ellipse = (x,y,rx,ry,fill,angle=0) => {
    c.fillStyle=fill; c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau);c.fill();
  };
  const gradient = (x,y,x1,y1,a,b) => {
    const color = c.createLinearGradient(x,y,x1,y1);
    color.addColorStop(0,a);color.addColorStop(1,b);return color;
  };
  const type = (str,x,y,size,weight=680,color=ink,face='Fig') => {
    c.fillStyle=color; c.font=weight+' '+size+'px '+face;
    for (const line of str.split('|')) {
      if(c.measureText(line).width>526)throw Error('Text too wide: '+line);
      c.fillText(line,x,y);
      y += size*1.12;
    }
  };
  const seed = i => .5+.5*sin(736.932*i+1234.57);
  function sprinkle(x,y,angle) {
    ellipse(x,y,9,3,'#496331',angle);
    ellipse(x-1,y-1,5,1.6,'#8a983b',angle);
  }
  function tomatoPiece(x,y,r,w=30) {
    at(x,y,r,()=>{
      rect(-w/2,-w/2+3,w,w,7,'#b9351c');
      rect(-w/2,-w/2,w,w-1,7,'#ea4a29');
      rect(-w/2+3,-w/2+2,w-7,w-8,5,'#ff7251');
      ellipse(-w/7,-w/10,3,1.8,'#ffdf90',-.7);
      ellipse(w/9,w/10,2.6,1.6,'#fff1b0',.8);
    });
  }
  function cuttingBoard(t) {
    rect(-248,-177,492,394,48,'#a9612b');
    rect(-248,-189,492,394,48,gradient(-105,-190,27,201,'#ffdfad','#eca658'));
    for(let i=-7;i<8;i+=2)rect(-234,i*22,466,20,7,'#a46c2422');
    c.strokeStyle='#b5622c80';c.lineWidth=4;
    c.beginPath();c.roundRect(-233,-174,461,364,38);c.stroke();
    const progress=clamp(t/4.6)*6;
    for(let j=0;j<6;j++)for(let i=0;i<6;i++){
      if((j-2.5)**2+(i-2.5)**2>10)continue;
      const q=ease((progress-i-.7)*1.7);
      const x=(i-2.5)*43-q*(18+seed(i+j)*34);
      const y=(j-2.5)*42+q*(seed(j*i+1)-.5)*40;
      tomatoPiece(x,y,q*(seed(6*i+j)-.45)*1.5,41-q*4);
    }
    const x=(min(5,Math.floor(progress))-2)*43 + 6;
    const cut=sin(PI*(progress%1));
    const lift=ease((t-4.55)/1.05);
    at(x+lift*315, -cut*31 - lift*230, .06+lift*.8,()=>{
      rect(2,-115,61,245,12,'#54253530');
      c.beginPath();c.moveTo(0,114);c.lineTo(0,-161);
      c.quadraticCurveTo(56,-129,56,-29);c.lineTo(56,116);c.closePath();
      c.fillStyle=gradient(0,0,57,0,'#f3f5f3','#a7bdcc');c.fill();
      rect(2,-123,7,232,2,'#fff');
      rect(19,106,36,163,13,ink);
      ellipse(37,135,5,5,'#dfced0');ellipse(37,240,5,5,'#dfced0');
    });
  }
  function whisk(t) {
    ellipse(6,13,233,233,'#4321342b');
    ellipse(0,0,232,232,'#577768');
    ellipse(0,0,223,223,'#faf2dd');
    ellipse(0,0,202,202,gradient(0,-185,0,207,'#c3ddbc','#83ad94'));
    const blended=ease((t-.6)/3.85);
    ellipse(0,0,183,183,blended>.95?'#ffcb48':'#ffe398');
    c.save();c.globalAlpha=blended;
    ellipse(0,0,182,182,'#ffcb48');c.restore();
    for(let j=0;j<4;j++){
      const a=j*PI/2+.56+t*1.7;
      const x=cos(a)*90,y=sin(a)*90;
      c.save();c.globalAlpha=1-blended;
      ellipse(x,y,63+blended*25,58*(1-.85*blended),'#f59418',a+PI/2);
      ellipse(x-10,y-12,31,18*(1-blended),'#ffcd43',a+PI/2);
      c.restore();
    }
    for(let i=0;i<16;i++){
      const a=t*2.6+i*.39;
      c.strokeStyle=i%3?'#ffef90':'#f4ac22';
      c.lineWidth=i%4+3;
      c.beginPath();c.arc(0,0,28+i*9,a,a+.75);c.stroke();
      ellipse(cos(a)*167,sin(a)*167,4,4,'#fff1ac');
    }
    at(86*cos(t*4),69*sin(t*4),.72+.33*sin(4*t),()=>{
      rect(-19,-369,38,252,16,ink);
      rect(-19,-156,38,42,4,'#a2abb9');
      for(let i=1;i<=3;i++){
        c.lineWidth=5;c.strokeStyle='#4b3e48';c.beginPath();
        c.moveTo(-7,-118); c.bezierCurveTo(-16*i,-49,-29*i,59,0,61);
        c.bezierCurveTo(29*i,59,16*i,-49,7,-118);c.stroke();
      }
    });
  }
  function pan(t,egg) {
    at(0,0,-.72,()=>{
      rect(187,-42,241,84,25,'#181e28');
      rect(219,-35,182,70,23,'#614459');
      rect(236,-21,156,7,4,'#9a7589');
    });
    ellipse(6,15,247,247,'#43213430');
    ellipse(0,0,248,248,'#1d1624');
    ellipse(0,0,242,242,'#8a7677');
    ellipse(0,0,236,236,gradient(0,-200,0,168,'#2c2330','#514053'));
    ellipse(0,0,207,207,'#302a35');
    const pour=egg?ease((t-.15)/1.85):0;
    const set=egg?ease((t-2.1)/4.55):0;
    const sweep=sin(t*2.6);
    const spread=egg?1:ease(t/1.8);
    if(pour)ellipse(0,0,194*pour,191*pour,'#ffc94c');
    for(let i=0;i<74;i++){
      const a=i*2.39996+.2*sin(1.8*t+Math.sqrt(i));
      const r=Math.sqrt((i+.4)/74)*171*spread;
      tomatoPiece(cos(a)*r,sin(a)*r+.5*cos(i*12)*30,i*.76+.2*sweep,27+seed(i)*15);
    }
    if(egg){
      if(t<2.05){
        const thick=48*(1-ease((t-1.5)/.56));
        c.strokeStyle='#ffce46';c.lineWidth=thick;c.lineCap='round';
        c.beginPath();c.moveTo(44,-382);c.quadraticCurveTo(75,-78,0,0);c.stroke();
        c.strokeStyle='#fff097';c.lineWidth=thick*.23;c.stroke();
      }
      c.save();c.globalAlpha=clamp(pour-.32-.7*set);ellipse(0,0,188,188,'#ffc034');c.restore();
      for(let i=0;i<87;i++){
        const a=i*2.39996-.15*cos(1.8*t+.21*i);
        const r=Math.sqrt((i+.5)/87)*173, k=seed(i);
        const x=r*cos(a),y=r*sin(a);
        const q=set*(.71+k*.56);if(q<.01)continue;
        const rot=i*.81+.15*sweep;
        ellipse(x,y+4,q*34,q*21,'#e58811',rot);
        ellipse(x,y,q*34,q*20,i%3?'#ffce3c':'#ffe484',rot);
        ellipse(x-4,y-5,q*25,q*10,'#ffe791',rot);
      }
      for(let j=0;j<29;j++){
        const q=ease(t-2.01-j*.026); const a=1.61*j,rad=152*seed(j);
        if(q)sprinkle(cos(a)*rad,sin(a)*rad-(1-q)*410,j+.3*sweep);
      }
    }else{
      for(let j=0;j<23;j++){
        const a=3.2*j,rad=90+seed(j)*102;
        const s=(t*1.6+j*.43)%1;
        c.strokeStyle='#ffbd82';c.lineWidth=2;
        c.beginPath();c.arc(cos(a)*rad,sin(a)*rad,1+s*7,0,tau);c.stroke();
      }
    }
    if(!egg||t>2){
      const lift=egg?ease((t-6.3)/1.1):0;
      at(90*sweep+lift*330,62*cos(t*2.6)+lift*238,-.72+.19*cos(t*2.6),()=>{
        rect(-16,4,32,418,12,'#b86b3c');
        rect(-11,60,8,313,5,'#e99e5f');
        rect(-53,-63,106,145,28,'#578a65');
        rect(-53,-65,106,135,25,'#a0c59a');
        rect(-50,-61,100,19,8,'#d1dfa6');
      });
    }
    if(!egg||t>3){
      for(let i=0;i<4;i++){
        const q=(i*.239+t*.41)%1;
        const y=-134-128*q;
        c.strokeStyle='rgba(255,251,229,'+sin(PI*q)*.57+')';
        c.lineWidth=7;c.lineCap='round';
        const x=i*65-94;
        c.beginPath(); c.moveTo(x,y);c.bezierCurveTo(x+36,y-30,x-41,y-44,x+16,y-77);c.stroke();
      }
    }
  }
  const sections=[
    [0,copy('DINNER FOR TWO','CENA PARA DOS'),copy('Scrambled|eggs with|tomato','Huevos con|jitomate'),copy('4 eggs, 1 tomato|and dried oregano.','4 huevos, 1 jitomate|y orégano seco.')],
    [5,copy('01   /   PREP','01   /   PREPARA'),copy('Dice the|tomato.','Pica el|jitomate.'),copy('Cut one washed tomato|into small, even pieces.','Lava un jitomate y córtalo|en cubitos parejos.')],
    [11,copy('02   /   PREP','02   /   PREPARA'),copy('Beat the|eggs.','Bate los|huevos.'),copy('Whisk four eggs until|the color looks even.','Bate cuatro huevos hasta|que el color sea uniforme.')],
    [17,copy('03   /   COOK','03   /   COCINA'),copy('Soften the|tomato.','Suaviza el|jitomate.'),copy('Use a nonstick pan over|medium heat. Add a little|water if it sticks.','Usa un sartén antiadherente|a fuego medio. Si se pega,|agrega un poco de agua.')],
    [23,copy('04   /   COOK','04   /   COCINA'),copy('Stir until|fully set.','Revuelve|hasta que|cuajen.'),copy('Add the eggs and oregano.|Fold gently until no liquid|egg remains.','Agrega huevos y orégano.|Revuelve con suavidad hasta|que no quede huevo líquido.')],
    [31,copy('READY TO SERVE','A SERVIR'),copy('Split it|between|two plates.','Reparte en|dos platos.'),copy('Next time, change the|servings to suit your table.','La próxima vez, ajusta las|porciones para tu mesa.')],
  ];
  function frame(n){
    const t=n/24, i=sections.findLastIndex(([start])=>t>=start);
    const [start,label,main,lead]=sections[i], time=t-start;
    c.fillStyle='#fffbf2'; c.fillRect(0,0,1280,720);
    c.save();c.beginPath();c.roundRect(619,24,633,672,52);c.clip();
    const photo=i===0||i===5;
    if(photo){
      c.drawImage(dishImage,423,24,1024,682);
    }else{
      c.fillStyle=i===1?'#f9c3a4':i===2?'#e7efa6':'#ebdeef';c.fillRect(618,24,635,672);
      for(let j=0;j<13;j++){
        rect(605+j*58,24,29,672,0,'#ffffff2a');
        rect(615,j*58,640,29,0,'#ffffff2a');
      }
      at(934,355+19*(1-ease(time/.35)),0,()=>{if(i===1)cuttingBoard(time);else if(i===2)whisk(time);else pan(time,i===4)});
    }
    c.restore();
    c.drawImage(chefImage,35,15,95,95);
    type('Room in the Cart',139,75,33,800,plum,'Bitter');
    const titleCount=main.split('|').length, y=titleCount===3?157:209;
    type(label,63,y,27,800,plum);
    type(main,58,y+86,79,850,ink);
    type(lead,62,y+86+(titleCount-1)*89+64,35,560);
    type(copy('5 min prep   ·   10 min cook','5 min de preparación   ·   10 de cocción'),62,624,spanish?26:29,740,green);
    for(let j=0;j<6;j++){
      rect(62+85*j,659,76,9,5,j<i?'#722451':'#eadfe0');
      if(i===j)rect(62+85*j,659,76*ease(time/((sections[j+1]?.[0]||36)-start)),9,5,'#722451');
    }
    return canvas.toDataURL('image/jpeg',n === 13 * 24 ? .82 : .92).split(',')[1];
  }
  // Reuse the original drawing routines so each method illustration matches
  // the action at its corresponding point in the video. No baked-in labels.
  window.stepArtwork = ({index,size}) => {
    canvas.width=canvas.height=size;
    c.scale(size/640,size/640);
    c.fillStyle=['#f9c3a4','#e7efa6','#ebdeef','#ffe2bd'][index];
    c.fillRect(0,0,640,640);
    for(let j=0;j<12;j++){
      rect(j*58,0,29,640,0,'#ffffff2a');
      rect(0,j*58,640,29,0,'#ffffff2a');
    }
    at(320,317,0,()=>{
      if(index===0)cuttingBoard(4.7);
      else if(index===1)whisk(3);
      else pan(index===2?3.7:5.9,index===3);
    });
    return canvas.toDataURL('image/jpeg',.85).split(',')[1];
  };
  window.frame=frame;
  return Promise.all([chefImage.decode(),dishImage.decode(),...fonts.map(f=>f.load())]).then(()=>true);
}

await mkdir(output,{recursive:true});
await mkdir(proof,{recursive:true});
const browser=await chromium.launch();
try {
  for (const lang of ['en-US','es-MX']) {
    const page=await browser.newPage();
    await page.evaluate(setup, {spanish:lang==='es-MX',body:await dataURL('fonts/figtree-latin-wght-normal.woff2','font/woff2'),
      title:await dataURL('fonts/bitter-latin-800.woff2','font/woff2'),chef:await dataURL('tool-pear-cook.webp','image/webp'),
      dish:await dataURL('tomato-eggs.webp','image/webp')});
    if(stepsOnly){
      for (const [i,name] of ['prep','whisk','tomato','eggs'].entries()) {
        for(const size of [240,640]){
          const data=await page.evaluate(spec=>window.stepArtwork(spec),{index:i,size});
          const suffix=size===640?'':'-'+size;
          await writeFile(join(output,'step-'+name+suffix+'.jpg'),Buffer.from(data,'base64'));
        }
      }
      await page.close();
      break;
    }
    const frame = async n => Buffer.from(await page.evaluate(n=>window.frame(n),n),'base64');
    const key='tomato-eggs-'+lang;
    if(samples) {
      for(const sec of [0,8,12,16,21,24,28,30,35])
        await writeFile(join(proof,key+'-'+sec+'.jpg'),await frame(sec*fps));
    } else {
      await writeFile(join(output,key+'.jpg'),await frame(13 * fps));
      const ff=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-nostdin','-f','image2pipe','-vcodec','mjpeg','-r',String(fps),'-i','pipe:0',
        '-an','-c:v','libx264','-threads','4','-preset','slow','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',join(output,key+'.mp4')],{stdio:['pipe','inherit','inherit']});
      const done=once(ff,'close');
      for(let i=0; i<fps*duration;i++){
        if(!ff.stdin.write(await frame(i)))await once(ff.stdin,'drain');
      }
      ff.stdin.end();
      if((await done)[0]!==0)throw Error('FFmpeg did not finish');
    }
    console.log(lang, samples?'storyboard ready':'published media ready');
    await page.close();
  }
}finally{await browser.close()}
