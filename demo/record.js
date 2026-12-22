// Negotiate a native format. No remote encoder or microphone access.
export function movieType(sound=true) {
  if (!globalThis.MediaRecorder?.isTypeSupported || !HTMLCanvasElement.prototype.captureStream) return '';
  const mp4=sound?['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1.42E01F,opus']:['video/mp4;codecs=avc1.42E01F'];
  return [...mp4,'video/mp4','video/webm;codecs=vp8,opus','video/webm']
    .find(type=>MediaRecorder.isTypeSupported(type)) || '';
}

export async function record(canvas, duration, draw, sound, signal) {
  const mimeType=movieType(sound), stream=canvas.captureStream(30);
  let context, recorder, request;
  try {
    if(sound && globalThis.AudioContext) {
      context=new AudioContext();
      const dest=context.createMediaStreamDestination();
      stream.addTrack(dest.stream.getAudioTracks()[0]);
      await context.resume();
      for(let i=0;i<duration/0.5;i++) {
        const osc=context.createOscillator(), volume=context.createGain();
        const time=context.currentTime+i*.5;
        osc.frequency.value=[440,659,554,494,370,554,494,330][i%8];
        volume.gain.setValueAtTime(0,time);
        volume.gain.linearRampToValueAtTime(i%2?.052:.105,time+.012);
        volume.gain.exponentialRampToValueAtTime(.0001,time+.48);
        osc.connect(volume).connect(dest);
        osc.start(time);osc.stop(time+.49);
      }
    }
    if(signal.aborted) throw Error('Cancelled');
    recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4500000});
    const chunks=[];
    return await new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=reject;
      recorder.onstop=()=>chunks.length
        ?resolve(new Blob(chunks,{type:mimeType.split(';')[0]})):reject(Error('Empty video'));
      signal.addEventListener('abort',()=>reject(Error('Cancelled')),{once:true});
      const start=performance.now();
      function tick(){
        const progress=Math.min(1,(performance.now()-start)/(duration*1000));
        draw(progress);
        if(progress>=1) recorder.stop();
        else request=requestAnimationFrame(tick);
      }
      recorder.start();
      tick();
    });
  } finally {
    cancelAnimationFrame(request);
    if(recorder?.state==='recording') recorder.stop();
    stream.getTracks().forEach(track=>track.stop());
    context?.close();
  }
}
