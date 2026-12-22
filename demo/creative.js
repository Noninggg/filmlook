import {movieType,record} from './record.js';
import {frame} from './darkroom.js';

const $=id=>document.getElementById(id);
const F=globalThis.Filmlook;
function element(tag,parent,text=''){
  const el=document.createElement(tag);
  el.textContent=text;
  parent?.append(el);
  return el;
}
function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}
function fit(ctx,img,x,y,w,h,crop=false){
  const factor=(crop?Math.max:Math.min)(w/img.width,h/img.height);
  const width=img.width*factor,height=img.height*factor;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.drawImage(img,x+(w-width)/2,y+(h-height)/2,width,height);
  ctx.restore();
}
function jpeg(c){
  return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('JPEG')),'image/jpeg',.94));
}
function stop(stream){stream?.getTracks().forEach(track=>track.stop());}

export function creative({state,source,processor,paint,scale,recipe,options,info,select,filter,keys,label,t,toast}) {
  const modal=$('studio20'),surface=$('surface'),inputs=$('toolInputs'),output=$('toolOutput'),status=$('toolStatus');
  // A worker has a single message handler. Serialize even across cancelled dialogs.
  let work=Promise.resolve(),worker,session;
  function process(image,look,opts) {
    worker??=processor();
    const task=work.then(()=>worker(image,look,opts));
    work=task.catch(()=>{});
    return task;
  }
  for(const button of document.querySelectorAll('[data-tool]')) button.onclick=()=>open(button.dataset.tool);
  $('exitTool').onclick=()=>modal.close();
  modal.onclose=()=>{if(!modal.open)session?.abort();};
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && modal.open && modal.dataset.busy==='true'){
      modal.close();session?.abort();toast('interrupt');
    }
  });
  window.addEventListener('pagehide',()=>{session?.abort();if(modal.open)modal.close();});
  function open(mode) {
    if(!source() && mode!=='booth'){toast('readyPhoto');return;}
    session?.abort();
    session=new AbortController();
    const {signal}=session;
    const active=()=>!signal.aborted && modal.open;
    let url,stream,animation;
    function clear(){
      if(url) URL.revokeObjectURL(url);
      url=null;output.replaceChildren();
    }
    signal.addEventListener('abort',()=>{
      stop(stream);clear();cancelAnimationFrame(animation);
      surface.replaceChildren();inputs.replaceChildren();
    },{once:true});
    busy(false);modal.dataset.mode=mode;
    $('toolHeading').textContent=t(mode);
    status.textContent='';
    modal.showModal();modal.scrollTop=0;
    function run(task) {
      return async()=>{
        try{await task();}
        catch {
          if(active()){status.textContent=t('failed');busy(false);}
          stop(stream);
        }
      };
    }
    function button(parent,text,task,primary=false){
      const b=element('button',parent,text);
      if(primary)b.className='primary';
      b.onclick=run(task);
      return b;
    }
    function busy(value){
      inputs.inert=value;
      inputs.classList.toggle('pending',value);
      modal.dataset.busy=String(value);
    }
    function offer(blob,name){
      if(!active())return;
      clear();
      const file=new File([blob],name,{type:blob.type});
      const a=element('a',output,t(blob.type.startsWith('video')?'downloadClip':'saveImage'));
      a.download=name;a.href=url=URL.createObjectURL(blob);
      a.scrollIntoView({block:'nearest'});
      if(navigator.canShare?.({files:[file]}))button(output,t('shareResult'),async()=>{
        try{await navigator.share({files:[file]});}catch(e){if(e.name!=='AbortError')throw e;}
      });
    }
    function apply(key){
      filter('all');select(key);modal.close();
    }
    async function render(image,key,custom=false){
      const img=await process(image,custom?recipe(key):key,custom?options():{seed:7,dateStamp:false});
      const out=canvas(1,1);paint(out,img);
      return out;
    }
    async function timeline(isMovie){
      const stops=F.cameraTimeline;
      const base=source(),images=new Map();
      const c=canvas(720,900),ctx=c.getContext('2d');
      surface.append(c);
      const raw=canvas(1,1);paint(raw,base);
      const data=scale(raw,760);
      // Pre-render a soft surround once for photos outside the video aspect ratio.
      const matte=canvas(720,660),m=matte.getContext('2d');
      m.fillStyle='#1d201f';m.fillRect(0,0,720,660);
      if('filter' in m){
        m.globalAlpha=.66;m.filter='blur(26px)';
        fit(m,raw,-64,-64,848,788,true);
      }
      const range=element('input',inputs);
      range.type='range';range.min=0;range.max=isMovie?1000:(stops.length-1)*100;
      range.value=isMovie?500:0;
      range.setAttribute('aria-label',t(isMovie?'compare':'year'));
      const ticks=element('div',inputs);
      ticks.className='ticks';
      let position=0,chosen=stops[0].look;
      const ink='#20241f';
      function draw(value){
        position=value;
        const x=isMovie?0:value/100, i=Math.floor(x),u=x-i;
        const left=stops[i],right=stops[i+1]||left;
        const year=left.year+(right.year-left.year)*u;
        const mix=F.timelineAt(year).mix;
        const focus=u<.5?left:right;
        chosen=isMovie?state.look:focus.look;
        ctx.fillStyle='#faf8ef';ctx.fillRect(0,0,720,900);
        ctx.fillStyle=ink;ctx.font='bold 38px Studio, sans-serif';ctx.fillText('filmlook',32,59);
        ctx.font='600 21px monospace';ctx.textAlign='right';
        ctx.fillText(isMovie?'BEFORE  /  AFTER':'TIME MACHINE    '+String(stops.indexOf(focus)+1).padStart(2,'0')+' / 07',688,56);
        ctx.textAlign='left';ctx.drawImage(matte,0,88);
        if(isMovie){
          const cut=720*(1-value/1000);
          fit(ctx,raw,0,88,720,660);
          ctx.save();ctx.beginPath();ctx.rect(cut,88,720,660);ctx.clip();
          ctx.drawImage(matte,0,88);fit(ctx,images.get(state.look),0,88,720,660);
          ctx.restore();
          ctx.fillStyle='white';ctx.fillRect(cut-1,88,2,660);
        }else{
          fit(ctx,images.get(left.look),0,88,720,660);
          if(mix){ctx.globalAlpha=mix;fit(ctx,images.get(right.look),0,88,720,660);ctx.globalAlpha=1;}
        }
        ctx.fillStyle=ink;ctx.font='bold 48px Studio, sans-serif';
        ctx.fillText(isMovie?label(state.look):String(focus.year),32,821,655);
        ctx.font='500 26px Studio, sans-serif';
        ctx.fillText(isMovie?t('original')+'   /   '+t('strength')+' '+state.strength+'%':label(focus.look),33,865,655);
        range.value=value;range.style.setProperty('--fill',100*value/range.max+'%');
        range.setAttribute('aria-valuetext',isMovie?Math.round(value/10)+'%':String(Math.round(year)));
        for(const [n,b] of [...ticks.children].entries())b.setAttribute('aria-pressed',n===stops.indexOf(focus));
      }
      const stopPlay=()=>{cancelAnimationFrame(animation);play.textContent=t('playClip');animation=0;};
      function moveTo(target){
        stopPlay();
        const from=position,start=performance.now();
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){draw(target);return;}
        function step(){
          const u=Math.min(1,(performance.now()-start)/300);
          draw(from+(target-from)*(u*(2-u)));
          animation=u===1?0:requestAnimationFrame(step);
        }
        step();
      }
      range.oninput=()=>{stopPlay();draw(+range.value);};
      range.onchange=()=>{if(!isMovie)moveTo(Math.round(+range.value/100)*100);};
      if(!isMovie)stops.forEach(({year},i)=>button(ticks,year,()=>{moveTo(i*100);}));
      else ticks.hidden=true;
      const duration=isMovie?5:10.5;
      function travel(p) {
        if(isMovie)return 500-500*Math.cos(Math.PI*2*p);
        const pos=p*7;
        return Math.min(600,100*(Math.floor(pos)+Math.max(0,(pos%1-.55)/.45)));
      }
      const play=button(inputs,t('playClip'),()=>{
        if(animation){stopPlay();return;}
        play.textContent=t('stopClip');
        const start=performance.now();
        function tick(){
          const p=Math.min(1,(performance.now()-start)/(duration*1000));
          draw(travel(p));
          if(p===1)stopPlay();else animation=requestAnimationFrame(tick);
        }
        tick();
      });
      if(!isMovie)button(inputs,t('useLook'),()=>apply(chosen));
      if(movieType()){
        const sound=element('label',inputs,t('soundOn'));
        const check=element('input',sound);check.type='checkbox';check.checked=true;
        button(inputs,t('recordClip'),async()=>{
          stopPlay();clear();busy(true);
          const blob=await record(c,duration,p=>{
            draw(travel(p));
            status.textContent=t('processing')+' '+Math.round(p*100)+'%';
          },check.checked,signal);
          if(!active())return;
          busy(false);status.textContent='';
          offer(blob,'filmlook-'+mode+(blob.type==='video/mp4'?'.mp4':'.webm'));
        },true);
      }
      button(inputs,t('saveImage'),async()=>{stopPlay();offer(await jpeg(c),'filmlook-'+mode+'.jpg');});
      const list=isMovie?[state.look]:stops.map(x=>x.look);
      busy(true);
      for(const key of list){
        status.textContent=t('processing')+' '+(images.size+1)+' / '+list.length;
        const img=await render(data,key,isMovie);
        if(!active())return;
        if(isMovie)frame(img,state.edge,info());
        images.set(key,img);
        if(images.size===1)draw(+range.value);
      }
      status.textContent=movieType()?'':t('noMovie');busy(false);
    }

    function booth(){
      const photos=[];
      const paper=element('select',inputs);
      paper.setAttribute('aria-label',t('border'));
      for(const k of ['ivory','ink','rose'])paper.add(new Option(t(k),k));
      const file=element('input',inputs);
      file.type='file';file.multiple=true;file.accept='image/*';file.hidden=true;
      const c=canvas(1440,1660),ctx=c.getContext('2d');
      function compose(){
        surface.replaceChildren(c);
        const dark=paper.value==='ink';
        ctx.fillStyle={ivory:'#fff9ec',ink:'#191918',rose:'#ffdfdc'}[paper.value];
        ctx.fillRect(0,0,c.width,c.height);
        for(let i=0;i<4;i++){
          const x=48+i%2*684,y=48+Math.floor(i/2)*742;
          ctx.fillStyle=dark?'#30302f':'#0001';
          ctx.fillRect(x,y,660,718);
          if(photos[i])fit(ctx,photos[i],x,y,660,718,true);
          else{
            ctx.fillStyle=dark?'#aaa':'#0004';ctx.font='bold 65px monospace';
            ctx.fillText('0'+(i+1),x+288,y+376);
          }
        }
        ctx.fillStyle=dark?'white':'#262523';
        ctx.font='bold 66px Studio, sans-serif';ctx.fillText('filmlook',48,1600);
        ctx.textAlign='right';ctx.font='500 38px Studio, sans-serif';
        ctx.fillText(label(state.look),1392,1596,900);ctx.textAlign='left';
      }
      paper.onchange=run(async()=>{compose();if(photos.length===4)offer(await jpeg(c),'filmlook-four.jpg');});
      const stage=async(files)=>{
        clear();busy(true);photos.length=0;compose();
        const video=element('video');
        try{
          if(!files){
            video.muted=true;video.playsInline=true;
            stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
            if(!active())return;
            video.srcObject=stream;surface.replaceChildren(video);
            await video.play();
          }
          const start=performance.now();
          for(let i=0;i<4;i++){
            if(!active())return;
            if(!files) {
              for(let n=3;n>0;n--){
                if(!active())return;
                status.textContent=(i+1)+' / 4    ·    '+n;
                const next=start+(3*i+4-n)*1000;
                await new Promise(resolve=>setTimeout(resolve,Math.max(150,next-performance.now())));
              }
              if(!active())return;
              video.animate?.([{opacity:.15},{opacity:1}],{duration:240});
            }
            status.textContent=t('processing')+' '+(i+1)+' / 4';
            const image=files?await createImageBitmap(files[i],{imageOrientation:'from-image'}):video;
            let pixels;
            try{pixels=scale(image,1280);}finally{image.close?.();}
            if(!active())return;
            photos.push(await render(pixels,state.look,true));
            if(!active())return;
            if(files)compose();
          }
          compose();offer(await jpeg(c),'filmlook-four.jpg');
          if(active())status.textContent='';
        }catch{
          if(active()){compose();status.textContent=t(files?'failed':'cameraError');}
        }finally{
          stop(stream);video.srcObject=null;
          if(active())busy(false);
        }
      };
      button(inputs,t('choose4'),()=>file.click());
      button(inputs,t('shoot4'),()=>stage(null),true);
      file.onchange=run(()=>{
        const files=Array.from(file.files);file.value='';
        if(files.length!==4){status.textContent=t('choose4');return;}
        return stage(files);
      });
      compose();status.textContent=t('boothHint');
    }
    async function sheet(){
      const c=canvas(1800,1850),ctx=c.getContext('2d');
      ctx.fillStyle='#191a18';ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle='#fffbeb';ctx.font='bold 44px Studio,sans-serif';
      ctx.fillText('filmlook    /    20',36,66);
      surface.append(c);
      const photo=canvas(1,1);paint(photo,source());
      const data=scale(photo,560);
      for(const [i,key] of keys.entries()){
        status.textContent=t('processing')+' '+(i+1)+' / '+keys.length;
        const img=await render(data,key);
        if(!active())return;
        const x=36+(i%4)*436,y=104+Math.floor(i/4)*346;
        fit(ctx,img,x,y,420,286);
        ctx.font='500 23px Studio,sans-serif';ctx.fillText(label(key),x,y+320,418);
      }
      status.textContent='';offer(await jpeg(c),'filmlook-sheet.jpg');
    }
    async function blind(){
      inputs.replaceChildren();surface.replaceChildren();
      const pool=[...keys];
      status.textContent=t('chooseAB');
      for(const letter of ['A','B']){
        const key=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
        const choice=button(surface,letter,()=>{
          for(const item of surface.children){
            item.firstChild.textContent=label(item.dataset.look);
            item.setAttribute('aria-pressed',item===choice);
          }
          status.textContent=label(key);
          inputs.replaceChildren();
          button(inputs,t('again'),blind);
          button(inputs,t('useLook'),()=>apply(key),true);
        });
        choice.dataset.look=key;choice.disabled=true;
        const base=canvas(1,1);paint(base,source());
        const img=await render(scale(base,680),key);
        if(!active())return;
        choice.append(img);
      }
      for(const item of surface.children)item.disabled=false;
    }
    run(()=>({booth,sheet,blind,movie:()=>timeline(true),machine:()=>timeline(false)})[mode]())();
  }
}
