const $ = id => document.getElementById(id);
const F = globalThis.Filmlook;
export const defaults = {exp:0,warm:0,noise:-1,leak:-1,edge:'plain',day:''};
const ranges = {exp:[-200,200],warm:[-100,100],noise:[-1,100],leak:[-1,100]};
export function settings(params) {
  const parsed = {...defaults};
  for (const [key,[min,max]] of Object.entries(ranges)) {
    const n=Number(params.get(key));
    if (params.has(key) && Number.isInteger(n) && n>=min && n<=max) parsed[key]=n;
  }
  if (['plain','print','filmEdge','exif'].includes(params.get('edge'))) parsed.edge=params.get('edge');
  const day=params.get('day');
  if (/^[1-9]\d{3}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().startsWith(day)) parsed.day=day;
  return parsed;
}
export function develop(s) {
  return {
    exposure:s.exp/100, temperature:s.warm/100,
    grain:s.noise<0?undefined:s.noise/100, leak:s.leak<0?undefined:s.leak/100,
    stamp:s.stamp ? s.day || undefined : false
  };
}
export async function metadata(file) {
  if (!file) return '';
  try { return F.readCameraInfo(new Uint8Array(await file.slice(0,524288).arrayBuffer())); }
  catch { return ''; }
}
export function frame(canvas,edge,info) {
  if(edge==='plain' || (edge==='exif' && !info)) return;
  const copy=document.createElement('canvas');
  const w=copy.width=canvas.width, h=copy.height=canvas.height;
  copy.getContext('2d').drawImage(canvas,0,0);
  const film=edge==='filmEdge';
  const pad=Math.max(1,Math.round(Math.min(w,h)*.055));
  canvas.width=w+2*pad;
  canvas.height=h+pad+(edge==='print'?4:edge==='exif'?3:1)*pad;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=film?'#171715':'#fffdf5';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(copy,pad,pad);
  ctx.fillStyle=film?'#faf6e9':'#222';
  if(film) {
    const count=Math.max(1,Math.floor(w/pad));
    for(let i=0;i<count;i++) for(const y of [.25*pad,h+pad*1.25])
      ctx.fillRect(pad+(i+.25)*w/count,y,pad*.5,pad*.5);
  }
  if(edge==='exif') {
    ctx.font='600 '+Math.max(1,Math.round(.68*pad))+'px monospace';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(info,canvas.width/2,h+2.4*pad,w);
  }
}
export function bindRoom({state,render,controls,select,filter,populate,t,toast,label,info}) {
  function mode(edit) {
    const reset=$('reset');
    if(edit) $('dark').prepend(reset);
    else $('random').after(reset);
    reset.dataset.tip=edit?'resetDefaults':'reset';
    reset.title=t(reset.dataset.tip);
    reset.setAttribute('aria-label',reset.title);
    $('dark').hidden=!edit;
    $('lookMode').setAttribute('aria-pressed',!edit);
    $('editMode').setAttribute('aria-pressed',edit);
  }
  $('lookMode').onclick=()=>mode(false);
  $('editMode').onclick=()=>mode(true);
  const today=new Date();
  const localDay=new Date(+today-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  function update() {
    const steps=F.presets[state.look].steps;
    for(const key of Object.keys(ranges)) {
      const slider=$(key);
      const effect=key==='noise'?'grain':'lightLeak';
      const value=state[key]===-1 && +slider.min===0
        ? Math.round((steps.find(s=>s.effect===effect)?.amount||0)*100):state[key];
      slider.value=value;
      slider.style.setProperty('--fill',(value-slider.min)/(slider.max-slider.min)*100+'%');
      $(key+'Out').textContent=key==='exp'?(value/100).toFixed(2)+' EV':value+'%';
    }
    $('edge').value=state.edge;
    $('infoLine').textContent=state.edge==='exif'?info()||t('missing'):'';
    $('day').value=state.day||localDay;
    $('dated').checked=state.stamp && (!!state.day || steps.some(s=>s.effect==='dateStamp'));
    $('day').disabled=!$('dated').checked;
    $('removeLook').disabled=!$('savedLooks').value;
  }
  for(const key of Object.keys(ranges)) $(key).oninput=()=>{state[key]=+$(key).value;controls();render();};
  $('edge').onchange=()=>{state.edge=$('edge').value;update();render();};
  $('day').onchange=$('dated').onchange=()=>{
    state.stamp=$('dated').checked;
    state.day=state.stamp?settings(new URLSearchParams({day:$('day').value})).day||localDay:'';
    controls();render();populate();
  };
  $('roll').onclick=()=>{
    const random=max=>Math.floor(Math.random()*max);
    Object.assign(state,{seed:random(9999)+1,noise:15+random(56),leak:random(46),warm:random(61)-30,exp:random(61)-30});
    $('random').click();populate();
  };
  const menu=$('savedLooks');
  let saved=[];
  try {
    const entries=JSON.parse(localStorage.filmRecipes||'[]');
    saved=entries.filter(x=>typeof x?.name==='string' && Object.keys(F.presets).includes(x.value?.look));
  } catch {}
  function list() {
    menu.replaceChildren(new Option(t('savedLooks'),''));
    saved.forEach(({name},i)=>menu.add(new Option(name,String(i))));
    update();
  }
  function store(next) {
    try {localStorage.filmRecipes=JSON.stringify(next);saved=next;list();}
    catch {toast('failed');}
  }
  $('remember').onclick=()=>{
    const name=prompt(t('recipeName'),label(state.look)+' '+(saved.length+1))?.trim().slice(0,60);
    if(!name)return;
    store([{name,value:{...state}},...saved]);
    if(saved[0]?.name===name) {menu.value='0';update();}
  };
  $('removeLook').onclick=()=>{if(menu.value)store(saved.filter((_,i)=>i!==+menu.value));};
  menu.onchange=()=>{
    if(!menu.value){update();return;}
    const v=saved[+menu.value].value;
    const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
    Object.assign(state,settings(new URLSearchParams(v)),{
      strength:valid(v.strength,0,100)?v.strength:100,seed:valid(v.seed,1,9999)?v.seed:7,stamp:v.stamp!==false
    });
    filter('all');select(v.look);render();populate();
  };
  return {update,list};
}
