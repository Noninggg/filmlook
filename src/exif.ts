/** Only read camera model and exposure settings. Never return GPS or owner fields. */
export function readCameraInfo(jpeg: Uint8Array): string {
  const bytes = new DataView(jpeg.buffer, jpeg.byteOffset, jpeg.byteLength);
  const word = (p: number) => bytes.getUint16(p);
  if (jpeg.length < 4 || word(0) !== 0xffd8) return '';
  for (let p = 2; p + 4 <= jpeg.length && jpeg[p] === 255;) {
    const marker = jpeg[p+1];
    if (marker === 0xda || marker === 0xd9) break;
    const size = word(p+2), start = p+4;
    p += size+2;
    if (size < 2 || p > jpeg.length) break;
    if (marker !== 225 || size < 16 || bytes.getUint32(start) !== 0x45786966 || word(start+4)) continue;
    const t = new DataView(jpeg.buffer, jpeg.byteOffset+start+6, size-8);
    const le = t.getUint16(0) === 0x4949;
    const u16 = (i:number) => t.getUint16(i, le);
    const u32 = (i:number) => t.getUint32(i, le);
    if ((!le && u16(0)!==0x4d4d) || u16(2)!==42) continue;
    let model='', lens='', aperture='', speed='', iso='', sub=0;
    function directory(offset:number, primary:boolean) {
      if (!offset || offset+2 > t.byteLength) return;
      const end = offset+2+12*u16(offset);
      if (end > t.byteLength) return;
      for (let i=offset+2; i<end; i+=12) {
        const tag=u16(i), type=u16(i+2), count=u32(i+4), value=u32(i+8);
        if (primary) {
          if (tag===0x8769 && type===4 && count===1) sub=value;
          if (tag===0x110 && type===2 && count>0 && count<=128) {
            const at=count<=4 ? i+8 : value;
            if (at+count<=t.byteLength) {
              model=String.fromCharCode(...new Uint8Array(t.buffer,t.byteOffset+at,count))
                .split('\0')[0].replace(/[^ -~]/g,'').trim().slice(0,36);
            }
          }
        } else if (tag===0x8827 && type===3 && count===1) {
          iso='ISO '+u16(i+8);
        } else if (type===5 && count===1 && value+8<=t.byteLength) {
          const n=u32(value)/u32(value+4);
          if (!Number.isFinite(n) || !n) continue;
          if (tag===0x920a) lens=Math.round(n*10)/10+'mm';
          if (tag===0x829d) aperture='f/'+Math.round(n*10)/10;
          if (tag===0x829a) speed=(n<0.5?'1/'+Math.round(1/n):Math.round(n*100)/100)+'s';
        }
      }
    }
    directory(u32(4),true);
    directory(sub,false);
    return [model,lens,aperture,speed,iso].filter(Boolean).join('  ·  ');
  }
  return '';
}
