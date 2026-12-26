import {THEMES,wallpaperSources} from './themes';

// Share import sites with the app launchers so the bundler emits one chunk per app.
export const loadApp={
  attacks:()=>import('./Attacks').then(m=>m.Attacks),
  model:()=>import('./PromptChallenge').then(m=>m.PromptChallenge),
  browser:()=>import('./TraceBrowser').then(m=>m.TraceBrowser),
  settings:()=>import('./SystemSettings').then(m=>m.SystemSettings),
  cipher:()=>import('./MessageCipher').then(m=>m.MessageCipher),
  map:()=>import('./ThreatMap').then(m=>m.ThreatMap),
  winter:()=>import('./WinterSnowWorkerLayer').then(m=>m.WinterSnowWorkerLayer),
  seasons:()=>import('./ThreeSeasonalFXLayer').then(m=>m.ThreeSeasonalFXLayer)
};

function warmImage(url:string,srcset?:string){
  return new Promise<void>(resolve=>{
    const image=new Image();
    image.fetchPriority='low';
    image.onload=image.onerror=()=>resolve();
    if(srcset){image.sizes='100vw';image.srcset=srcset}
    image.src=url;
  });
}

async function warmQueue(urls:string[],signal:AbortSignal){
  const pending=urls.values();
  async function next(){
    for(const url of pending){
      if(signal.aborted)return;
      if(/\.(mp4|webm|mov)$/i.test(url)){
        try{
          const response=await fetch(url,{signal,priority:'low'});
          await response.blob();
        }catch{/* Continue with the other files. */}
      }else await warmImage(url);
    }
  }
  await Promise.all(Array.from({length:4},next));
}

// Keep the first click independent of slow downloads and remote services.
export async function preloadMedia(urls:string[],signal:AbortSignal){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const images=urls.filter(url=>reduced?!/(-loop|dancing-cat)\.webp$/.test(url):!url.endsWith('-still.webp'));
  const first=(url:string)=>/\/desktop\/mochi\/|\/cursors\/|\/spider\/|\/(messaging-pfp|user-message-pfp|linuxlab|handshake)\.jpeg$|\/watch-frames\.webp$/.test(url);
  await Promise.allSettled([
    document.fonts.ready,warmQueue(images.filter(first),signal),
    import('./web-spider-engine'),loadApp.attacks(),loadApp.model(),
    loadApp.browser(),loadApp.settings(),loadApp.cipher()
  ]);
  if(signal.aborted)return;
  const rest=images.filter(url=>!first(url));
  const priority=(url:string)=>url.includes('/cats/')?0:url.includes('/desktop/')?1:2;
  void warmQueue(rest.sort((a,b)=>priority(a)-priority(b)),signal);
  void Promise.allSettled([
    loadApp.map(),import('./browser-gravity'),loadApp.winter(),loadApp.seasons(),
    ...Object.values(THEMES).map(({background})=>warmImage(background,wallpaperSources(background)))
  ]);
}
