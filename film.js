/* The player requests the film only on a guest's click. */
(() => {
  const el = s => document.querySelector(s);
  const film = el('#movie'), panel = el('#cinema'), loading = el('.loading');
  const problem = el('.problem'), end = el('.movie-end');
  const base = 'journey/';
  const mime = 'video/mp4; codecs="avc1.64001f, mp4a.40.2"';
  const part = n => 'part-' + String(n).padStart(2,'0') + '.m4s';
  let mode = '', objectUrl = '', cancel = null, stopPump = null, continueFrom = 0;
  const visible = () => panel.open;
  function destroy() {
    stopPump?.(); stopPump = null;
    cancel?.abort(); cancel = null;
    film.onerror = null; film.pause(); film.removeAttribute('src'); film.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = ''; mode = '';
  }
  function play() {
    if (!visible()) return;
    end.hidden = true;
    film.play().catch(error => {
      if (error.name === 'NotAllowedError') loading.hidden = true;
    });
  }
  async function read(name, signal) {
    for (let tries=0; ; tries++) {
      try {
        const res = await fetch(base+name, {signal});
        if (!res.ok) throw Error('stream unavailable');
        const buf = await res.arrayBuffer();
        if (!buf.byteLength || (new Uint8Array(buf))[0] === 60) throw Error('unexpected data');
        return buf;
      } catch(err) {
        if (signal.aborted || tries>1) throw err;
        await new Promise(resolve => setTimeout(resolve, (tries+1)*350));
      }
    }
  }
  function fail() {
    if (!visible()) return;
    film.pause(); loading.hidden = true; problem.hidden = false;
  }
  /* A local object URL keeps playback possible on browsers without MediaSource or native HLS. */
  async function fallback() {
    if (!visible() || mode==='blob') return;
    const at = film.currentTime || continueFrom;
    destroy();
    mode = 'blob'; cancel = new AbortController();
    const signal = cancel.signal;
    loading.hidden = false;
    try {
      const chunks = [await read('start.mp4',signal)];
      for (let i=0; i<62; i+=4) {
        const list = Array.from({length:Math.min(4,62-i)},(_,j)=>read(part(i+j),signal));
        chunks.push(...await Promise.all(list));
      }
      if (signal.aborted) return;
      objectUrl = URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}));
      film.onerror = fail;
      film.src = objectUrl;
      if (at) film.currentTime = at;
      play();
    } catch (_) { if(!signal.aborted) fail(); }
  }
  function stream(signal) {
    const src = new MediaSource();
    mode = 'mse';
    let sb, busy=false, current=-2, init=false, cache=new Set();
    const pump = async () => {
      if (!sb || busy || sb.updating || signal.aborted || !visible() || src.readyState === 'closed') return;
      if (film.paused && init && !film.seeking && film.readyState>=3) return;
      const now = film.currentTime;
      const first = Math.max(0,Math.floor((now-.06)/5));
      let n=first;
      while (cache.has(n)) n++;
      if (n>=62 || n-first>=6) {
        if(n>=62 && cache.has(61) && src.readyState==='open' && now>=302) {
          try { src.endOfStream(); } catch (_) {}
        }
        return;
      }
      busy = true;
      try {
        current = init ? n : -1;
        const buf = await read(init ? part(n) : 'start.mp4',signal);
        if (signal.aborted) return;
        sb.appendBuffer(buf);
      } catch(e) {
        if (signal.aborted) return;
        if (e.name === 'QuotaExceededError' && now>35 && !sb.updating) {
          for (const value of cache) if (value*5<now-20) cache.delete(value);
          current = -2; sb.remove(0,now-20);
        } else if (e.name==='Error' || e.name==='TypeError') fail();
        else fallback();
      } finally {busy = false;}
    };
    src.addEventListener('sourceopen',()=>{
      if (signal.aborted || sb) return;
      try {
        src.duration = 307.083;
        sb = src.addSourceBuffer(mime);
        sb.addEventListener('updateend',()=>{
          if (signal.aborted) return;
          if(current===-1) init=true;
          if(current>=0) cache.add(current);
          pump();
        });
        sb.addEventListener('error',()=>{ if (!signal.aborted) fallback(); });
        pump();
      } catch (_) {fallback();}
    },{once:true});
    const events = ['timeupdate','seeking','play','waiting'];
    events.forEach(e => film.addEventListener(e,pump));
    stopPump = ()=>events.forEach(e=>film.removeEventListener(e,pump));
    objectUrl=URL.createObjectURL(src);film.src=objectUrl;
    play();
  }
  function start() {
    loading.hidden = false; problem.hidden = true; end.hidden = true;
    if (mode && mode!=='pending' && !film.error) {
      if (film.ended || film.currentTime>306.95) film.currentTime=0;
      if (film.readyState>=2) loading.hidden = true;
      play();return;
    }
    destroy();cancel = new AbortController();
    const signal = cancel.signal;
    film.onerror = () => { if(!signal.aborted && visible()) fallback(); };
    const canStream = window.MediaSource && MediaSource.isTypeSupported(mime);
    const native = film.canPlayType('application/vnd.apple.mpegurl');
    if (native && (!canStream || /iPad|iPhone|iPod|AppleWebKit.*Version\/.+Safari/.test(navigator.userAgent))) {
      mode='native'; film.src=base+'story.m3u8';play();
    } else if(canStream) stream(signal);
    else fallback();
  }
  film.addEventListener('waiting',()=>{if(!film.ended && visible() && problem.hidden)loading.hidden=false;});
  ['canplay','loadeddata','playing','seeked'].forEach(n=>film.addEventListener(n,()=>{loading.hidden=true;}));
  film.addEventListener('ended',()=>{
    loading.hidden=true;end.hidden=false;el('#watchagain').focus({preventScroll:true});
  });
  film.addEventListener('timeupdate',()=>{
    if (!film.ended && film.duration && film.currentTime >= 306.96 && film.readyState<3 && !film.seeking) {
      film.pause();loading.hidden=true;end.hidden=false;
    }
  });
  el('#watchagain').onclick = ()=>{film.currentTime=0;play();};
  el('#retry').onclick=()=>{destroy();start();};
  panel.addEventListener('close',()=>{
    film.pause();end.hidden=true;
    if(!problem.hidden || (mode==='blob' && !objectUrl)) destroy();
    if(film.currentTime)continueFrom=film.currentTime;
  });
  window.journey={start};
})();
