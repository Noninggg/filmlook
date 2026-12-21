import {metadata, frame} from './darkroom.js';

const $=id=>document.getElementById(id);
function jpeg(canvas) {
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('JPEG failed')),'image/jpeg',.93));
}

// Store JPEG files as-is in a ZIP. Filenames are generated ASCII strings.
export async function archive(files) {
  const parts=[],index=[];
  let offset=0,listing=0;
  function record(...fields) {
    const buf=new DataView(new ArrayBuffer(fields.length*2));
    fields.forEach((v,i)=>buf.setUint16(i*2,v,true));
    return buf;
  }
  const wide=n=>[n,n>>>16];
  const table=Uint32Array.from({length:256},(_,n)=>{
    for(let j=0;j<8;j++) n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  for(const file of files) {
    let crc=-1;
    for(const byte of new Uint8Array(await file.arrayBuffer())) crc=table[(crc^byte)&255]^(crc>>>8);
    const common=[20,0,0,0,33,...wide(~crc),...wide(file.size),...wide(file.size),file.name.length,0];
    parts.push(record(0x4b50,0x0403,...common),file.name,file);
    index.push(record(0x4b50,0x0201,20,...common,0,0,0,0,0,...wide(offset)),file.name);
    offset+=30+file.name.length+file.size;
    listing+=46+file.name.length;
  }
  return new Blob([...parts,...index,record(0x4b50,0x0605,0,0,files.length,files.length,...wide(listing),...wide(offset),0)],{type:'application/zip'});
}
function stripCanvas(count) {
  const canvas=document.createElement('canvas');
  canvas.width=1000;canvas.height=640*count+40;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#191916';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#f9edd1';
  for(let y=24;y<canvas.height-24;y+=48) for(const x of [15,955])ctx.fillRect(x,y,30,27);
  ctx.font='bold 18px monospace';ctx.fillStyle='#ef9953';
  return {canvas,add(image,i){
    const k=Math.min(870/image.width,600/image.height);
    const w=image.width*k,h=image.height*k;
    ctx.drawImage(image,(1000-w)/2,640*i+40+(600-h)/2,w,h);
    ctx.fillText('FILMLOOK   /   '+String(i+1).padStart(2,'0'),65,640*i+28);
  }};
}

export function bindStudio({state,recipe,options,processor,scale,paint,load,select,filter,t,toast,keys,label}) {
  const dialog=$('labDialog'),video=$('stream'),urls=[];
  let session=0, stream, mode, busy=false;
  let process;
  function stop() {
    session++;
    stream?.getTracks().forEach(track=>track.stop());
    stream=null;video.srcObject=null;
    urls.splice(0).forEach(url=>URL.revokeObjectURL(url));
    $('results').replaceChildren();
    $('shareFiles').onclick=null;
    $('zip').removeAttribute('href');
    $('view').width=1;
  }
  function url(blob) {
    const href=URL.createObjectURL(blob);
    urls.push(href);
    return href;
  }
  dialog.onclose=stop;
  $('labClose').onclick=()=>dialog.close();
  window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close();stop();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && mode==='live' && dialog.open){dialog.close();stop();}
  });
  function open(key) {
    mode=key;
    $('capture').hidden=mode!=='live';
    $('multi').hidden=mode==='live';
    $('labTitle').textContent=t(mode);
    $('progress').textContent='';
    $('shareFiles').hidden=$('zip').hidden=true;
    $('manyHint').textContent=t(mode==='batch'?'manyHint':'stripHint');
    $('pickMany').disabled=busy;
    dialog.showModal();
  }
  const camera=processor();
  let cameraQueue=Promise.resolve();
  $('live').onclick=async()=>{
    open('live');
    const id=++session;
    const live=$('liveLook');
    live.replaceChildren(...keys.map(key=>new Option(label(key),key)));
    live.value=state.look;
    $('snap').disabled=true;
    const active=()=>dialog.open && session===id;
    try {
      const source=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false});
      if(!active()){source.getTracks().forEach(track=>track.stop());return;}
      video.srcObject=stream=source;
      await video.play();
      if(!active())return;
      cameraQueue=cameraQueue.then(async()=>{
        while(active()) {
          const key=live.value;
          const pixels=await camera(scale(video,480),recipe(key),options());
          if(!active())break;
          paint($('view'),pixels);frame($('view'),state.edge,'');
          $('snap').disabled=false;
          await new Promise(resolve=>setTimeout(resolve,45));
        }
      }).catch(()=>{if(active()){dialog.close();toast('failed');}});
    } catch {if(active()){dialog.close();toast('cameraError');}}
  };
  $('snap').onclick=async()=>{
    const shot=document.createElement('canvas');
    shot.width=video.videoWidth;shot.height=video.videoHeight;
    if(!shot.width||!shot.height)return;
    shot.getContext('2d').drawImage(video,0,0);
    const id=session;
    $('snap').disabled=true;
    try {
      const image=await jpeg(shot);
      if(id!==session || !dialog.open)return;
      filter('all');select($('liveLook').value);
      dialog.close();load(image);
    } catch {dialog.close();toast('failed');}
  };
  for(const key of ['batch','strip']) $(key).onclick=()=>open(key);
  $('pickMany').onclick=()=>$('many').click();
  $('many').onchange=async e=>{
    const files=Array.from(e.target.files);
    e.target.value='';
    if(!files.length||busy)return;
    const strip=mode==='strip';
    if(strip?(files.length<2||files.length>6):files.length>12){
      $('progress').textContent=t('limit');return;
    }
    stop();
    const id=session;
    const current=()=>session===id && dialog.open;
    busy=$('pickMany').disabled=true;
    $('shareFiles').hidden=$('zip').hidden=true;
    const out=[], steps=recipe(), opts=options(), edge=state.edge;
    function add(blob,name) {
      const file=new File([blob],name,{type:'image/jpeg'});
      out.push(file);
      const a=document.createElement('a'),img=new Image();
      a.download=name;img.src=a.href=url(file);
      a.append(img,'↓ '+name);$('results').append(a);
    }
    try {
      process??=processor();
      const sheet=strip?stripCanvas(files.length):null;
      for(const [i,file] of files.entries()) {
        if(!current())return;
        $('progress').textContent=(i+1)+' / '+files.length;
        const img=await createImageBitmap(file,{imageOrientation:'from-image'});
        let pixels;
        try {pixels=scale(img,strip?1100:2400);} finally {img.close();}
        const canvas=document.createElement('canvas');
        paint(canvas,await process(pixels,steps,opts));
        frame(canvas,edge,await metadata(file));
        const blob=strip?null:await jpeg(canvas);
        if(!current())return;
        if(strip)sheet.add(canvas,i);
        else add(blob,'filmlook-'+(i+1)+'.jpg');
        canvas.width=1;
      }
      if(strip) {
        const blob=await jpeg(sheet.canvas);
        if(!current())return;
        add(blob,'filmlook-strip.jpg');
      } else {
        const zip=await archive(out);
        if(!current())return;
        $('zip').href=url(zip);$('zip').download='filmlook.zip';$('zip').hidden=false;
      }
      $('progress').textContent='';
      if(navigator.canShare?.({files:out})) {
        $('shareFiles').hidden=false;
        $('shareFiles').onclick=()=>navigator.share({files:out}).catch(err=>{
          if(err.name!=='AbortError' && current())$('progress').textContent=t('failed');
        });
      }
    } catch {if(current())$('progress').textContent=t('failed');}
    finally {busy=$('pickMany').disabled=false;}
  };
}
