const OfficeEditor=(()=>{
 const $=id=>document.getElementById(id), panel=$('layoutPanel'), choice=$('deskChoice'), msg=$('layoutMessage');let editing=false;
 for(let i=0;i<OfficeLayout.capacity;i++){const o=document.createElement('option');o.value=i;o.textContent=`Meja ${i+1}`;choice.append(o)}
 $('editLayout').onclick=()=>{editing=!editing;panel.hidden=!editing;$('editLayout').textContent=editing?'Selesai edit':'Edit tata ruang';$('editLayout').setAttribute('aria-pressed',String(editing));};
 $('resetLayout').onclick=()=>{OfficeLayout.reset();officeScene.relayout();msg.textContent='Tata ruang dikembalikan ke awal.'};
 function pick(e,canvas){const r=canvas.getBoundingClientRect(),sx=(e.clientX-r.left)*Iso.W/r.width,sy=(e.clientY-r.top)*Iso.H/r.height;const u=(sx-500)/.82,v=(sy-105)/.43;const x=Math.round((u+v)/20)*10,y=Math.round((v-u)/20)*10;if(OfficeLayout.move(Number(choice.value),x,y)){officeScene.relayout();msg.textContent=`Meja ${Number(choice.value)+1} dipindahkan. Tata ruang disimpan lokal.`}else msg.textContent='Lokasi tidak valid: pilih area kerja dengan jarak cukup dari meja lain.'}
 return {enabled:()=>editing,pick};
})();
