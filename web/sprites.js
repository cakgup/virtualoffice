/* Sprite atlas: 4 columns x 24 rows (6 actions x 4 directions). */
const OfficeSprites=(()=>{
 const width=72,height=96; const images=new Map();for(const a of ['standard','glasses','hijab'])for(const u of ['navy','royal']){const img=new Image();img.src=`./assets/sprite-${a}-${u}.png`;images.set(`${a}-${u}`,img)}
 function prayerPose(c,a,p){
   const pose=Math.min(3,Math.floor(a.activityTime/3.7));
   if(!pose)return false;
   const uniform=a.agent.uniform==='royal'?'#345ba1':'#17375d';
   const drawLine=(points,color,w)=>{
     c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();
     points.forEach(([x,y],i)=>i?c.lineTo(p.x+x,p.y+y):c.moveTo(p.x+x,p.y+y));
     c.stroke();
   };
   const [headX,headY]=[[0,0],[25,-36],[26,-10],[1,-37]][pose];
   c.save();
   if(pose===1){
     drawLine([[-12,-4],[-12,-31],[16,-36]],uniform,14);
     drawLine([[8,-31],[4,-16],[-9,-14]],'#25466b',7);
   }else if(pose===2){
     drawLine([[-18,-3],[-5,-19],[17,-10]],uniform,15);
     drawLine([[9,-10],[18,-2],[25,-2]],'#25466b',6);
   }else{
     drawLine([[-17,-3],[2,-8],[1,-29]],uniform,15);
     drawLine([[3,-21],[13,-11],[4,-9]],'#25466b',7);
   }
   c.fillStyle=a.agent.appearance==='hijab'?'#314e7a':'#202c40';
   c.beginPath();c.ellipse(p.x+headX,p.y+headY,10,10,0,0,Math.PI*2);c.fill();
   c.fillStyle='#e6b58d';
   c.beginPath();c.ellipse(p.x+headX+3,p.y+headY+2,6,6,0,0,Math.PI*2);c.fill();
   c.restore();
   return true;
 }
 function draw(c,a,p){const travelling=a.path.length>0;const moving=travelling&&!a.yielding;const activity=travelling?(moving?1:0):({typing:2,reading:3,queued:3,coffee:4,review:5,meeting:5,chat:5,chess:5,tv:5}[a.activity]??0);const direction=moving?(a.direction??0):0;const frame=Math.floor(a.phase*(moving?9:activity===2?8:3))%4;const key=`${a.agent.appearance||'standard'}-${a.agent.uniform||'navy'}`;const img=images.get(key)||images.get('standard-navy');c.fillStyle='#132a4130';c.beginPath();c.ellipse(p.x,p.y,24,8,0,0,Math.PI*2);c.fill();if(!travelling&&a.activity==='prayer'&&prayerPose(c,a,p))return;if(img.complete&&img.naturalWidth){c.imageSmoothingEnabled=false;c.drawImage(img,frame*48,(activity*4+direction)*64,48,64,Math.round(p.x-width/2),Math.round(p.y-height+6),width,height)}else{c.fillStyle='#173b75';c.fillRect(p.x-14,p.y-45,28,37);c.fillStyle='#e6b58d';c.fillRect(p.x-11,p.y-66,22,22)}}
 return {draw,width,height};
})();
