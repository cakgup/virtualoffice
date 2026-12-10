/* Grid A*: deterministic routes around solid furniture. */
const OfficeNavigation=(()=>{
 const cell=10, cols=84,rows=57;
 const walkingClearance=36;
 const screenClearance={x:45,y:69};

 function blocksSegment(start,end,position,radius){
  const x=(start.x-position.x)/radius.x,y=(start.y-position.y)/radius.y;
  const dx=(end.x-start.x)/radius.x,dy=(end.y-start.y)/radius.y;
  const length=dx*dx+dy*dy;
  const dot=x*dx+y*dy;
  if(x*x+y*y<1&&dot>=0&&length>0)return false;
  const closest=length?Math.max(0,Math.min(1,-dot/length)):0;
  return (x+dx*closest)**2+(y+dy*closest)**2<1;
 }

 function canTravel(start,end,nearby,project){
  const worldRadius={x:walkingClearance,y:walkingClearance};
  const from=project?.(start.x,start.y),to=project?.(end.x,end.y);
  return nearby.every(person=>!blocksSegment(start,end,person,worldRadius)&&
    (!project||!blocksSegment(from,to,project(person.x,person.y),screenClearance)));
 }

 function route(start,end,obstacles,nearby=[],project){
  const snap=p=>({x:Math.max(1,Math.min(cols-2,Math.round(p.x/cell))),y:Math.max(5,Math.min(rows-2,Math.round(p.y/cell)))});
  const s=snap(start), t=snap(end), key=p=>p.y*cols+p.x;
  const point=p=>({x:p.x*cell,y:p.y*cell});
  const blocked=p=>obstacles.some(r=>p.x*cell>=r.x&&p.x*cell<=r.x+r.w&&p.y*cell>=r.y&&p.y*cell<=r.y+r.h);
  if(!canTravel(end,end,nearby,project))return [];
  const sk=key(s),tk=key(t),open=[s],cost=new Map([[sk,0]]),prev=new Map(),closed=new Set();
  const h=p=>Math.abs(p.x-t.x)+Math.abs(p.y-t.y);
  while(open.length){open.sort((a,b)=>cost.get(key(b))+h(b)-cost.get(key(a))-h(a));const p=open.pop(),k=key(p);if(closed.has(k))continue;closed.add(k);
   if(k===tk){const path=[end];let q=prev.get(k);while(q&&key(q)!==sk){path.push(point(q));q=prev.get(key(q));}return path.reverse();}
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy},nk=key(n);if(n.x<1||n.x>=cols-1||n.y<5||n.y>=rows-1||closed.has(nk)||(nk!==tk&&blocked(n)))continue;
    if(nearby.length&&!canTravel(k===sk?start:point(p),nk===tk?end:point(n),nearby,project))continue;
    const g=cost.get(k)+1;if(g<(cost.get(nk)??Infinity)){cost.set(nk,g);prev.set(nk,p);open.push(n)}}
  }return [];
 }
 return {route,canTravel};
})();
if(typeof module!=='undefined')module.exports=OfficeNavigation;
