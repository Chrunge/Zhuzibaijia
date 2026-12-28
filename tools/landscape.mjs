// Render the masthead once with Playwright. The reader only needs the static image.
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage();
 const webp=await page.evaluate(()=>{
 const canvas=document.createElement('canvas');
 canvas.width=1890;canvas.height=500;
 const c=canvas.getContext('2d');
 c.scale(2.5,2.5);
 let seed=181;
 function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 function noise(x){return .45*Math.sin(x*1.03)+.32*Math.sin(3.4*x)+.18*Math.cos(9.1*x)+.05*Math.cos(27.1*x)}
 function dot(x,y,r,w,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,w,0,0,Math.PI*2);c.fill()
 }
 function brush(x,y,a,b,w,col){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 function wash(top,bottom,rgb,alpha){
   const g=c.createLinearGradient(0,top,0,bottom);
   g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.62,'rgba('+rgb+','+alpha*.57+')');
   g.addColorStop(1,'rgba('+rgb+',0)');return g;
 }
 dot(540,59,21,21,'#c46749');
 for(let i=0;i<1000;i++){
  let a=rnd()*6.28,r=Math.sqrt(rnd())*21;
  dot(540+Math.cos(a)*r,59+Math.sin(a)*r,.3,.32,'#e9a97c55')
 }
 function ridge(points,rgb,alpha,fade,rough=1){
  let [x,y]=points[0],samples=[];
  for(const [u,v] of points.slice(1)){
   const start=x,base=y;
   while(x<u){
    let f=(x-start)/(u-start);
    y=base+(v-base)*f+rough*(noise(x/6)*4.7+noise(x/1.8)*2+(rnd()-.5)*1.4);
    samples.push([x,y]);
    x+=.45;
   }
   x=u;y=v;
  }
  c.beginPath();c.moveTo(points[0][0],fade);
  for(const [x,y] of samples)c.lineTo(x,y);
  c.lineTo(x,fade);c.closePath();
  c.fillStyle=wash(Math.min(...points.map(p=>p[1]))+10,fade,rgb,alpha);c.fill();
  c.save();c.clip();
  for(const [x,y] of samples){
   if(rnd()>.85)continue;
   const h=(fade-y)*rnd();
   const slope=noise(x/36)*.32-.24;
   c.beginPath();c.moveTo(x,y);
   for(let k=0;k<h;k+=1.1)c.lineTo(x+slope*k+noise(k/5+x/30)*1.3,y+k);
   c.strokeStyle=wash(y,y+h+2,rgb,rnd()*.45*alpha);c.lineWidth=rnd()*2;c.stroke();
   for(let i=0;i<7;i++)dot(x+5*rnd(),y+rnd()*h,.12+.8*rnd(),.14+1.1*rnd(),'rgba('+rgb+','+alpha*.3+')');
  }
  c.restore();
 }
 ridge([[36,134],[146,110],[165,115],[237,86],[270,98],[321,68],[357,79],[391,51],[418,78],[441,57],[459,72],[487,69],[514,86],[563,72],[646,106],[756,64]],'116,145,141',.27,140,1.1);
 ridge([[115,138],[200,119],[249,98],[280,120],[320,100],[354,91],[370,94],[402,75],[432,87],[454,81],[491,95],[524,101],[555,84],[573,86],[616,55],[653,67],[692,43],[756,98]],'93,125,122',.36,136);
 ridge([[40,146],[151,122],[197,132],[242,111],[269,114],[299,93],[321,86],[346,103],[372,105],[385,113],[415,116],[449,133],[462,142]],'76,117,114',.53,148,.87);
 ridge([[407,135],[487,108],[523,105],[557,91],[584,95],[614,71],[636,77],[672,50],[704,63],[731,94],[756,103]],'64,102,99',.56,146,1.21);
 ridge([[478,148],[517,135],[555,119],[609,109],[647,78],[668,84],[707,62],[742,76],[756,81]],'51,84,83',.63,159,1.35);
 for(let i=0;i<640;i++){
   const x=90+rnd()*666,y=144+rnd()*50;
   const a=.19*rnd()*(1-(y-144)/50);
   brush(x,y,x+rnd()*31,y,.1+rnd()*.58,'rgba(62,98,94,'+a+')')
 }
 for(let i=0;i<58;i++){
   const y=143+rnd()*21;
   brush(530+rnd()*12,y,541+rnd()*13,y,.6,'#c2634029')
 }
 function pine(x,y,h){
  let tip=x+(rnd()-.65)*h*.31;
  brush(x,y,tip,y-h,h*.032,'#344a46c7');
  for(let k=0;k<8;k++){
   const dx=(k%2?1:-1)*h*(.05+k*.014)*(.5+rnd()*.7),Y=y-h+k*h*.09;
   const xx=tip+(x-tip)*k/11;
   brush(xx,Y+h*.1,xx+dx,Y,h*.016,'#233e39b3');
   for(let j=0;j<10;j++)dot(xx+dx+(rnd()-.5)*h*.14,Y+(rnd()-.52)*h*.073,rnd()*h*.054,.6*rnd()+h*.014,'#26403dc0')
  }
 }
 const bank=[[468,182],[497,166],[550,160],[578,155],[609,151],[627,145],[659,140],[682,131],[718,115],[738,116],[756,101]];
 ridge(bank,'35,65,62',.9,183,.84);
 for(let i=1;i<bank.length;i++){
  const [x,y]=bank[i-1],[u,v]=bank[i];
  for(let q=0;q<u-x;q+=2+rnd()*7)pine(x+q,y+q*(v-y)/(u-x)+1.7,3+rnd()*(x-460)*.08);
 }
 for(const [x,y,h] of [[705,129,32],[720,124,42],[731,122,28],[749,120,53],[661,144,21],[678,139,30],[603,156,17]])pine(x,y,h);
 ridge([[525,199],[568,179],[621,172],[667,166],[719,145],[756,131]],'30,51,47',.88,198,1);
 for(let i=0;i<85;i++){
  const x=572+rnd()*185;
  brush(x,170+rnd()*14,x+rnd()*46,170+rnd()*14,.5,'#4051470c')
 }
 // A shallow boat and a lone ferryman.
 c.save();c.translate(412,159);
 c.fillStyle='#293c38';c.beginPath();c.moveTo(-25,-4);c.quadraticCurveTo(-13,0,19,-3);c.lineTo(27,-5);
 c.quadraticCurveTo(20,3,-18,1);c.fill();
 brush(5,-14,26,2,.72,'#3c443e');
 c.beginPath();c.moveTo(-13,-3);c.quadraticCurveTo(-11,-15,-5,-12);
 c.lineTo(3,-11);c.quadraticCurveTo(6,-10,6,-3);c.fillStyle='#4f5d53';c.fill();
 dot(8,-15,1.4,1.5,'#263735');brush(8,-13,8.5,-9,2.6,'#263735');brush(8,-12,12,-9,1.1,'#263735');
 brush(8,-10,6,-3,1.6,'#263735');brush(8,-10,10,-3,1.6,'#263735');
 brush(4,-16,12,-16,.87,'#263735');dot(8,-16.8,2.3,.9,'#263735');
 for(let j=0;j<50;j++){
  let y=rnd()*6;brush(-19+rnd()*24,y+2,6+rnd()*15,y+2,.36,'#4b615426')
 }
 c.restore();
 for(const [x,y,w,r] of [[453,45,10,-.13],[472,32,6,.23],[431,37,7,-.26],[465,52,5,-.04],[418,46,4,.2]]){
  c.save();c.translate(x,y);c.rotate(r);
  c.fillStyle='#3a504e';c.beginPath();c.moveTo(-w,-w*.25);c.quadraticCurveTo(-w*.65,-w*.39,0,0);
  c.quadraticCurveTo(w*.31,-w*.6,w,-w*.52);c.quadraticCurveTo(w*.3,-w*.44,0,w*.23);c.quadraticCurveTo(-w*.6,-w*.23,-w,-w*.25);c.fill();c.restore();
 }
 const pixels=c.getImageData(0,0,canvas.width,canvas.height);
 for(let i=3;i<pixels.data.length;i+=4){
  const x=(i>>2)%canvas.width/2.5;
  pixels.data[i]*=(.91+rnd()*.17)*Math.min(1,x/260);
 }
 c.putImageData(pixels,0,0);
 return canvas.toDataURL('image/webp',.87).split(',')[1];
 });
 writeFileSync('site/landscape.webp',Buffer.from(webp,'base64'));
}finally{await browser.close()}
