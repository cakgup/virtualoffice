/* Local visual layout, independent of task database. */
const OfficeLayout=(()=>{
 const capacity=4;
 const storageKey='agentworks-layout-open-office';
 const defaults=()=>Array.from({length:capacity},(_,i)=>({x:105+i*165,y:315-i*50}));
 const meetingTable={x:455,y:447,w:285,h:39};
 const meetingSeats=Array.from({length:capacity},(_,i)=>({x:420+i*108,y:520}));
 const loungeSeats=Array.from({length:capacity},(_,i)=>({x:100+i*70,y:494}));
 const tvArea={x:55,y:60,w:195,h:155};
 const tvStand={x:102,y:76,w:101,h:17};
 const tvSeats=[{x:106,y:175},{x:203,y:175}];
 const prayerArea={x:286,y:42,w:190,h:128};
 const prayerMats=[{x:317,y:73,w:43,h:67},{x:386,y:73,w:43,h:67}];
 const prayerSeat={x:337,y:126};
 const singingArea={x:515,y:35,w:196,h:97};
 const singingSeat={x:603,y:107};
 const speakers=[{x:531,y:57,w:17,h:16},{x:675,y:57,w:17,h:16}];
 const chessTable={x:754,y:395,w:60,h:60};
 const chessSeats=[{x:799,y:367},{x:782,y:476}];
 const chessApproach=(position,seat)=>seat===chessSeats[1]?[
   {x:position.x<690?375:830,y:550},
   {x:seat.x,y:550},
 ]:[];
 const meetingApproach=(position,seat)=>[
   {x:position.x<600?375:790,y:550},
   {x:seat.x,y:550},
 ];
 const fixed=[
   {x:35,y:443,w:56,h:86},{x:94,y:441,w:91,h:27},
   {x:187,y:441,w:97,h:27},meetingTable,chessTable,tvStand,...speakers,
 ];
 const reserved=[tvArea,prayerArea,singingArea];
 const bounds=d=>({x:d.x,y:d.y,w:78,h:37});
 const deskSeat=d=>({x:d.x+39,y:d.y+80});
 const overlap=(a,b)=>a.x<b.x+b.w+15&&a.x+a.w+15>b.x&&a.y<b.y+b.h+15&&a.y+a.h+15>b.y;
 function valid(list){return Array.isArray(list)&&list.length===capacity&&list.every((d,i)=>d&&Number.isInteger(d.x)&&Number.isInteger(d.y)&&d.x>=35&&d.x<=700&&d.y>=90&&d.y<=340&&!reserved.some(zone=>overlap(bounds(d),zone))&&list.every((e,j)=>i===j||!overlap(bounds(d),bounds(e))));}
 let desks=defaults();try{const saved=JSON.parse(localStorage.getItem(storageKey));if(valid(saved))desks=saved}catch{}
 function save(list){if(!valid(list))return false;desks=list.map(d=>({...d}));try{localStorage.setItem(storageKey,JSON.stringify(desks))}catch{}return true;}
 function move(i,x,y){const next=desks.map(d=>({...d}));if(!next[i])return false;next[i]={x,y};return save(next)}
 return {capacity,defaults,valid,move,reset:()=>save(defaults()),desk:i=>({...desks[i]}),
   deskSeat,meetingTable,meetingSeats,meetingApproach,loungeSeats,chessTable,chessSeats,chessApproach,
   tvArea,tvStand,tvSeats,prayerArea,prayerMats,prayerSeat,singingArea,singingSeat,speakers,
   obstacles:()=>desks.map(bounds).concat(fixed)};
})();
if(typeof module!=='undefined')module.exports=OfficeLayout;
