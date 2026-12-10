/* Orthographic isometric projection; world coordinates stay compatible with navigation. */
const Iso=(()=>{
 const W=1200,H=760,scale=.82,rise=.43;
 const project=(x,y,z=0)=>({x:500+(x-y)*scale,y:105+(x+y)*rise-z});
 const depth=(x,y)=>x+y;
 function polygon(c,points,fill,stroke){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.65;c.stroke();}}
 function plane(c,x,y,w,h,z,fill,stroke){polygon(c,[project(x,y,z),project(x+w,y,z),project(x+w,y+h,z),project(x,y+h,z)],fill,stroke)}
 function box(c,x,y,w,h,z,height,colors){const p=(a,b,k)=>project(a,b,k);polygon(c,[p(x,y+h,z),p(x+w,y+h,z),p(x+w,y+h,z+height),p(x,y+h,z+height)],colors[1]);polygon(c,[p(x+w,y,z),p(x+w,y+h,z),p(x+w,y+h,z+height),p(x+w,y,z+height)],colors[2]);plane(c,x,y,w,h,z+height,colors[0],'#51627845');}
 return {W,H,project,depth,polygon,plane,box};
})();
if(typeof module!=='undefined')module.exports=Iso;
