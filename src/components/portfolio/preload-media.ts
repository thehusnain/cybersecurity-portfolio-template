import {loadTreeImage,treeUrl} from './cat/tree-image';

// Share import sites with the app launchers so the bundler emits one chunk per app.
export const loadApp={
  about:()=>import('./AboutJournal').then(m=>m.AboutJournal),
  attacks:()=>import('./Attacks').then(m=>m.Attacks),
  model:()=>import('./PromptChallenge').then(m=>m.PromptChallenge),
  browser:()=>import('./TraceBrowser').then(m=>m.TraceBrowser),
  settings:()=>import('./SystemSettings').then(m=>m.SystemSettings),
  cipher:()=>import('./MessageCipher').then(m=>m.MessageCipher),
  map:()=>import('./ThreatMap').then(m=>m.ThreatMap),
};

async function warmAsset(url:string,signal:AbortSignal){
  try{
    if(url===treeUrl){
      await loadTreeImage();
    }else if(/\.(mp4|webm|mov|wav)$/i.test(url)){
      const response=await fetch(url,{signal,priority:'low'});
      await response.blob();
    }else{
      const image=new Image();
      if(priority(url)===0){
        image.src=url;
        await image.decode();
      }else{
        // Download app previews now. Decoding every full sheet at once
        // evicts the already-painted desktop on memory-limited devices.
        await new Promise<void>(resolve=>{
          image.onload=image.onerror=()=>resolve();
          image.src=url;
        });
      }
    }
  }catch{
    // One unavailable file must not skip the rest of the queue.
  }
}

async function warmQueue(urls:string[],signal:AbortSignal){
  const pending=urls.values();
  async function next(){
    for(const url of pending){
      if(signal.aborted)return;
      await warmAsset(url,signal);
    }
  }
  await Promise.all(Array.from({length:8},next));
}

function priority(url:string){
  if(/robin-cherry|\/mochi\/|\/cursors\/|messaging-pfp|user-message-pfp/.test(url))return 0;
  return url.includes('/desktop/')?1:2;
}

export async function preloadMedia(urls:string[],signal:AbortSignal){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const images=urls.filter(url=>!url.endsWith(reduced?'-loop.webp':'-still.webp'));
  images.sort((a,b)=>priority(a)-priority(b));
  // UI sounds and the companion already start loading when the desk mounts.
  await Promise.allSettled([
    document.fonts.ready,document.fonts.load('16px FieldNotes'),
    warmQueue([...images,'/sounds/relay-drop.wav'],signal),
    ...Object.values(loadApp).map(load=>load()),import('./browser-gravity'),
  ]);
}
