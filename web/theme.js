/* Isometric tilemap and furniture render queue. World geometry follows v0.5 navigation. */
const OfficeTheme=(()=>{
 const logo=new Image();const {project:p,plane,box,depth}=Iso;
 const demo=document.body.dataset.mode==='demo';
 let baseLayer;
 logo.addEventListener('load',()=>{baseLayer=undefined});
 logo.src='./assets/kemenkeu.png';
 const wood=['#dec3a1','#a9825d','#bc9877'],white=['#f9fafb','#c6d0db','#aab9c8'],blue=['#355c92','#203c69','#142b50'],chair=['#778b9e','#47596d','#38495a'];
 const chess={...OfficeLayout.chessTable, height:19, square:6, inset:6};
 const {tvArea,tvStand,tvSeats,prayerArea,prayerMats,singingArea,singingSeat,speakers}=OfficeLayout;
 const chessMoves=[
   [4,6,4,4], [4,1,4,3], [6,7,5,5], [1,0,2,2],
 ];
 const chessPositions=[];
 let chessPieces=[];
 for(const [row,color,pawn] of [[0,'black',false],[1,'black',true],[6,'white',true],[7,'white',false]]){
   for(let col=0;col<8;col++)chessPieces.push({col,row,color,pawn});
 }
 chessPositions.push(chessPieces);
 for(const [col,row,toCol,toRow] of chessMoves){
   chessPieces=chessPieces.map(piece=>piece.col===col&&piece.row===row?{...piece,col:toCol,row:toRow}:piece);
   chessPositions.push(chessPieces);
 }
 function area(c,zone,color,border){
   plane(c,zone.x,zone.y,zone.w,zone.h,0,color,border);
 }
 function drawUpperRooms(c){
   area(c,tvArea,'#d9e7f1','#8da8bc');
   box(c,tvStand.x,tvStand.y,tvStand.w,tvStand.h,0,13,wood);
   box(c,tvStand.x+4,tvStand.y+1,tvStand.w-8,7,15,43,blue);
   for(const seat of tvSeats){
     box(c,seat.x-21,seat.y-13,42,25,0,12,chair);
     box(c,seat.x-21,seat.y+10,42,5,12,11,chair);
   }
   area(c,prayerArea,'#e0eae2','#a2b8a7');
   for(const mat of prayerMats){
     area(c,mat,'#668d79','#355a4b');
     plane(c,mat.x+5,mat.y+5,mat.w-10,mat.h-10,.7,'#759d86','#dfcc92');
     for(const offset of [4,mat.h-7])plane(c,mat.x+4,mat.y+offset,mat.w-8,2,1,'#e9d8a4');
   }
   area(c,singingArea,'#e6deeb','#b8a2c4');
   box(c,singingArea.x+24,singingArea.y+13,singingArea.w-48,singingArea.h-23,0,7,
     ['#b79bc2','#806790','#9a7ba8']);
   for(const speaker of speakers){
     box(c,speaker.x,speaker.y,speaker.w,speaker.h,7,31,blue);
     const center=p(speaker.x+7,speaker.y+speaker.h,24);
     c.fillStyle='#71829e';c.beginPath();c.ellipse(center.x,center.y,4,6,0,0,Math.PI*2);c.fill();
   }
   const base=p(singingSeat.x+15,singingSeat.y-7,7);
   const mic=p(singingSeat.x+15,singingSeat.y-7,46);
   c.strokeStyle='#26354c';c.lineWidth=2.5;
   c.beginPath();c.moveTo(base.x,base.y);c.lineTo(mic.x,mic.y);c.lineTo(mic.x-8,mic.y-4);c.stroke();
   c.fillStyle='#26354c';c.beginPath();c.ellipse(mic.x-9,mic.y-5,5,3,.4,0,Math.PI*2);c.fill();
 }
 function drawTV(c,active,clock){
   const y=tvStand.y+8;
   const corner=(x,z)=>p(x,y,z);
   const left=tvStand.x+9,right=tvStand.x+tvStand.w-9;
   const screen=(x1,x2,bottom,top,color)=>Iso.polygon(c,[
     corner(x1,bottom),corner(x2,bottom),corner(x2,top),corner(x1,top),
   ],color);
   screen(left,right,20,52,active?'#54758c':'#243c54');
   if(!active)return;
   const shift=Math.floor(clock*4)%26;
   screen(left+3,left+21,23,37,'#acd8de');
   screen(left+29+shift,left+46+shift,26,46,'#edcb86');
   screen(left+2,right-2,21,24,'#8dd3ab');
 }
 function drawBase(c){c.fillStyle='#e7eef5';c.fillRect(0,0,Iso.W,Iso.H);for(let y=0;y<570;y+=30)for(let x=0;x<840;x+=30){const fill=y>=410&&x<340?'#d8e3ed':y>=410&&x<760?'#e7e1d7':x>=760?'#d5e2eb':(x/30+y/30)%2?'#f1f4f7':'#e8edf2';plane(c,x,y,30,30,0,fill,'#b6c4d05c');if((x+y)%90===0)plane(c,x+2,y+2,26,2,0,'#ffffff66')}
 // Rear walls, glazing and warm wooden panelling.
 for(let x=0;x<840;x+=60){box(c,x,0,60,7,0,75,x<300?wood:white);if(x>=300){box(c,x+4,1,52,6,18,49,['#c5e2f3','#a5c8dc','#8db0c8']);box(c,x+28,0,3,9,18,49,blue)}}
 for(let y=0;y<570;y+=55){box(c,0,y,7,Math.min(55,570-y),0,65,white);if(y<390)box(c,0,y+4,8,45,16,42,['#c4e0f2','#9abed3','#87aec4'])}
 plane(c,18,410,315,137,0,'#cddceb','#a9bfd3');plane(c,355,410,400,137,0,'#e2ded4','#c8c0b0');
 drawUpperRooms(c);
 box(c,chess.x,chess.y,chess.w,chess.h,0,chess.height,wood);
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
   plane(c,chess.x+chess.inset+col*chess.square,chess.y+chess.inset+row*chess.square,
     chess.square,chess.square,chess.height,(col+row)%2?'#4d685f':'#f8e7bc');
 }
 for(const seat of OfficeLayout.chessSeats)box(c,seat.x-11,seat.y-8,22,16,0,8,chair);
 // Header is fixed UI, not part of projected world.
 c.fillStyle='#102b55';c.fillRect(0,0,Iso.W,66);c.fillStyle='#d8ac45';c.fillRect(0,64,Iso.W,2);
 const hasLogo=logo.complete&&logo.naturalWidth>0;
 if(hasLogo)c.drawImage(logo,20,8,50,47);
 const headingX=hasLogo?84:24;
 c.fillStyle='#fff';c.font='600 22px system-ui';c.textAlign='left';
 c.fillText(demo?'KEMENKEU · KANTOR VIRTUAL':'KEMENTERIAN KEUANGAN',headingX,30);
 c.font='12px system-ui';c.fillStyle='#bacfe8';
 c.fillText(demo?'Demo animasi kantor':'AgentWorks / Kantor Virtual • Prototipe nonresmi',headingX,49);}
 function base(c){
   if(!baseLayer){
     baseLayer=document.createElement('canvas');
     baseLayer.width=Iso.W;baseLayer.height=Iso.H;
     drawBase(baseLayer.getContext('2d'));
   }
   c.drawImage(baseLayer,0,0);
 }
 function objects(c,desk,ply=0,tvActive=false,clock=0){const q=[];const add=(x,y,w,h,z,height,colors)=>q.push({d:depth(x+w,y+h),draw:()=>box(c,x,y,w,h,z,height,colors)});
 q.push({d:depth(tvStand.x+tvStand.w,tvStand.y+tvStand.h),draw:()=>drawTV(c,tvActive,clock)});
 const plant=(x,y)=>{add(x,y,17,17,0,15,white);q.push({d:depth(x+17,y+17)+.1,draw:()=>{const a=p(x+8,y+8,22);c.fillStyle='#315d43';for(let i=0;i<6;i++){c.beginPath();c.ellipse(a.x+Math.sin(i*2)*9,a.y+Math.cos(i*2)*7,6,12,i,0,Math.PI*2);c.fill()}}})};
 for(let i=0;i<OfficeLayout.capacity;i++){
   const d=desk(i),{x,y}=d,seat=OfficeLayout.deskSeat(d);
   add(x+4,y+5,5,27,0,17,white);
   add(x+68,y+5,5,27,0,17,white);
   add(x,y,78,37,17,6,wood);
   add(x+49,y+5,23,6,23,11,blue);
   add(x+49,y+12,20,7,23,2,white);
   add(x+10,y+14,13,10,23,2,white);
   add(seat.x-13,seat.y-8,26,18,0,8,chair);
 }
 add(35,443,56,86,0,14,chair);add(35,443,9,86,14,12,chair);
 add(94,441,91,27,0,14,wood);add(187,441,97,27,0,14,wood);
 const table=OfficeLayout.meetingTable;
 add(table.x+12,table.y+7,6,25,0,12,white);
 add(table.x+table.w-18,table.y+7,6,25,0,12,white);
 add(table.x,table.y,table.w,table.h,12,6,wood);
 for(const seat of OfficeLayout.meetingSeats)add(seat.x-12,seat.y-8,24,16,0,8,chair);
 for(const [index,seat] of OfficeLayout.loungeSeats.entries()){
   if(index%2===0)add(seat.x-9,seat.y-14,18,9,0,9,white);
 }
 const pieces=chessPositions[Math.min(chessMoves.length,ply)];
 q.push({d:depth(chess.x+chess.w,chess.y+chess.h),draw:()=>{
   for(const piece of [...pieces].sort((a,b)=>a.col+a.row-b.col-b.row)){
     const x=chess.x+chess.inset+(piece.col+.5)*chess.square;
     const y=chess.y+chess.inset+(piece.row+.5)*chess.square;
     const base=p(x,y,chess.height),top=p(x,y,chess.height+(piece.pawn?4:7));
     c.fillStyle=piece.color==='white'?'#fffbef':'#142335';
     c.beginPath();c.ellipse(base.x,base.y,2.3,1.3,0,0,Math.PI*2);c.fill();
     c.fillRect(top.x-1,top.y,2,base.y-top.y);
     c.beginPath();c.arc(top.x,top.y,piece.pawn?1.25:1.7,0,Math.PI*2);c.fill();
   }
 }});
 plant(720,80);plant(304,510);return q;}
 function night(c,desk){for(let i=0;i<OfficeLayout.capacity;i++){const d=desk(i),a=p(d.x+37,d.y+12,24);const g=c.createRadialGradient(a.x,a.y,2,a.x,a.y,40);g.addColorStop(0,"#b8dfff55");g.addColorStop(1,"#b8dfff00");c.fillStyle=g;c.fillRect(a.x-40,a.y-40,80,80)}}
 return {base,objects,night};})();
