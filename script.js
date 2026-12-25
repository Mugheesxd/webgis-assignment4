const $ = id => document.getElementById(id);
const layers = [
  ['2025','NDVI 2025','October – November'],
  ['2026','NDVI 2026','October – November'],
  ['change','NDVI change','2026 minus 2025'],
  ['mangroves','Mangrove extent','2021 reference'],
  ['rgb','True colour','Sentinel-2 · 2026']
];
const v=$('viewport'),sheet=$('sheet'),split=$('split'),grip=$('grip');
let active=1,compare=true,fraction=.5,z=1,x=0,y=0,w,h,drag;
const src=i=>maps[layers[i][0]];
layers.forEach(([id,name,desc],i)=>{
  const btn=document.createElement('button');
  btn.innerHTML='<img alt="" src="'+src(i)+'"><div>'+name+'<small>'+desc+'</small></div>';
  btn.onclick=()=>{active=i;compare=false;render()};
  $('layers').append(btn);
});
function render(){ document.getElementById("left").src=src(0);
  const [id,name,desc]=layers[active];
  $('title').textContent=compare?'NDVI comparison':name;
  $('subtitle').textContent=compare?'Drag the divider to compare 2025 and 2026':desc+' · Indus Delta';
  $('compare').setAttribute('aria-pressed',compare);
  $('left').hidden=split.hidden=!compare;
  $('base').src=src(active);
  $('base').alt=name;
  [...$('layers').children].forEach((btn,i)=>{
    const on=compare?i<2:i===active;
    btn.classList.toggle('active',on);
    btn.setAttribute('aria-pressed',on);
  });
  $('download').href=src(active);
  $('download').download='IndusDelta_'+id+'.png';
  const label=compare?'Download comparison PNG':'Download '+name+' PNG';
  $('download').title=label;
  $('download').setAttribute('aria-label',label);
  const legend=[
    ['2166ac','Water ≤ −0.2'],['d9c39a','Bare 0.0'],['ffff99','Sparse 0.2'],
    ['a6d96a','Moderate 0.4'],['1a9850','Dense 0.6'],['00441b','Very dense ≥ 0.8']
  ];
  const entries=active<2?legend:active===2?[['d73027','Decrease −0.3'],['ffffff','No change 0'],['1a9850','Increase +0.3']]:active===3?[['00ff99','Mangroves mapped in 2021 · ESA WorldCover']]:[];
  $('legend').innerHTML=entries.length?entries.map(([color,t])=>'<span><i style="background:#'+color+'"></i>'+t+'</span>').join(''):'Sentinel-2 natural colour · Red B4 / Green B3 / Blue B2';
  layout();
}
function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
function layout(){
  const W=v.clientWidth,H=v.clientHeight;
  w=Math.min(W-24,(H-32)*436/479)*z;h=w*479/436;
  const dx=Math.max(0,(w-W)/2+12),dy=Math.max(0,(h-H)/2+16);
  x=clamp(x,-dx,dx);y=clamp(y,-dy,dy);
  Object.assign(sheet.style,{width:w+'px',height:h+'px',transform:'translate('+ (x-w/2)+'px,'+(y-h/2)+'px)'});
  $('zoom').textContent=+z.toFixed(2)+'×';
  divide(fraction);
}
function divide(n){
  fraction=clamp(n,0,1);
  $('left').style.clipPath='inset(0 '+(100-fraction*100)+'% 0 0)';
  split.style.left=fraction*100+'%';
  grip.setAttribute('aria-valuenow',Math.round(fraction*100));
  grip.style.top=(h/2-y)+'px';
  for(const tag of split.querySelectorAll('span'))tag.style.top=Math.max(12,(h-v.clientHeight)/2-y+14)+'px';
}
function reset(){z=1;x=y=0;fraction=.5;layout()}
function zoom(f,px=0,py=0){
  const next=clamp(z*f,1,5);
  x=px-(px-x)*next/z;y=py-(py-y)*next/z;z=next;layout();
}
$('compare').onclick=()=>{compare=!compare;active=1;reset();render()};
$('plus').onclick=()=>zoom(1.35);
$('minus').onclick=()=>zoom(1/1.35);
$('reset').onclick=reset;
v.onwheel=e=>{
  if(e.ctrlKey)return;
  e.preventDefault();
  const r=v.getBoundingClientRect();
  zoom(e.deltaY>0?1/1.15:1.15,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
};
v.onpointerdown=e=>{
  if(e.target.closest('button')||!e.isPrimary)return;
  drag={slide:split.contains(e.target),a:e.clientX,b:e.clientY,x,y};
  v.setPointerCapture(e.pointerId);
};
v.onpointermove=e=>{
  if(!e.isPrimary)return;
  const r=sheet.getBoundingClientRect();
  if(drag){
    if(drag.slide)divide((e.clientX-r.left)/w);
    else{x=drag.x+e.clientX-drag.a;y=drag.y+e.clientY-drag.b;layout()}
  }
  const a=(e.clientX-r.left)/r.width,b=(e.clientY-r.top)/r.height;
  const lat=180/Math.PI*Math.atan(Math.sinh((1-b)*Math.asinh(Math.tan(24.85*Math.PI/180))+b*Math.asinh(Math.tan(23.65*Math.PI/180))));
  $('coords').textContent=a>=0&&a<=1&&b>=0&&b<=1?'≈ '+lat.toFixed(3)+'° N   '+(67.15+1.2*a).toFixed(3)+'° E':'Indus Delta · Sindh, Pakistan';
};
v.onlostpointercapture=v.onpointercancel=v.onpointerup=()=>drag=null;
v.onpointerleave=()=>$('coords').textContent='Indus Delta · Sindh, Pakistan';
v.onkeydown=e=>{
  if(e.target.closest('button'))return;
  const k=e.key;
  if(k==='+'||k==='=')zoom(1.35);
  else if(k==='-')zoom(1/1.35);
  else if(k==='Home')reset();
  else if(k.startsWith('Arrow')){
    const dx=(k==='ArrowRight')-(k==='ArrowLeft');
    if(e.target===grip)divide(fraction+.05*dx);
    else{x-=dx*35;y+=35*((k==='ArrowUp')-(k==='ArrowDown'));layout()}
  }else return;
  e.preventDefault();
};
$('download').onclick=async e=>{
  if(!compare)return;
  e.preventDefault();
  const canvas=document.createElement('canvas');canvas.width=436;canvas.height=519;
  const c=canvas.getContext('2d'),cut=Math.round(436*fraction);
  await Promise.all([$('base').decode(),$('left').decode()]);
  c.fillStyle='#103c34';c.fillRect(0,0,436,40);
  c.fillStyle='white';c.font='bold 15px Arial';c.fillText('2025     |     Indus Delta NDVI     |     2026',64,25);
  c.drawImage($('base'),0,40);
  if(cut)c.drawImage($('left'),0,0,cut,479,0,40,cut,479);
  c.fillRect(cut,40,2,479);
  const a=document.createElement('a');a.href=canvas.toDataURL();a.download='IndusDelta_comparison.png';a.click();
};
function show(html){$('content').innerHTML=html;$('info').showModal()}
$('analysis').onclick=()=>show('<h2>Mangrove results</h2><p>Mean NDVI fell from <b>0.4472 to 0.4176</b> between October–November 2025 and the same months in 2026. That is a decrease of 0.0296 NDVI units, or 6.6% of the 2025 mean.</p><img src="'+maps.console+'" alt="Earth Engine mean NDVI results"><p>The averages cover only areas mapped as mangroves in 2021. The change map covers the whole study area, including water and inland vegetation.</p><p>Lower greenness alone does not establish forest loss. Tidal conditions can also change the signal along creeks.</p>');
$('about').onclick=()=>show('<h2>Indus Delta, Pakistan</h2><p>Mangrove Forest Mapping and Monitoring<br>Web GIS (MET418) · Assignment 4</p><p>Sentinel-2 red and near-infrared bands were used to calculate NDVI in Google Earth Engine. The mean was calculated at 30 m within ESA WorldCover class 95.</p><p>These are cropped map screenshots. Coordinates are approximate, based on the study bounds. Zoom enlarges the images. Downloads are PNGs without georeferencing.</p><p>Imagery: Copernicus Sentinel-2, ESA WorldCover and Google satellite basemap (NASA imagery).</p><p>Mughees Ur Rehman · FA23-BRG-039<br>Dr. Farooq Iqbal · COMSATS University Islamabad</p>');
document.querySelector('.close').onclick=()=>$('info').close();
new ResizeObserver(layout).observe(v);
render();


