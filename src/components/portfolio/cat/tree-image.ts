import cherry from '../../../../public/assets/desktop/mochi/robin-cherry-linked.webp';

export const treeUrl=cherry.src;
let pending:Promise<HTMLImageElement>|undefined;

async function decode(url:string){
  const image=new Image();
  image.fetchPriority='high';
  image.src=url;
  await image.decode();
  return image;
}

// A stalled image request doesn't reject decode(). Give the public copy a
// chance to load before the splash deadline, keeping the first success.
async function loadArtwork(){
  const primary=decode(treeUrl);
  let timer:number|undefined;
  const retry=new Promise<void>(resolve=>{
    timer=window.setTimeout(resolve,5000);
    primary.catch(()=>resolve());
  });
  try{
    return await Promise.any([primary,retry.then(()=>decode('/assets/desktop/mochi/robin-cherry-linked.webp'))]);
  }finally{
    window.clearTimeout(timer);
  }
}

export function loadTreeImage(){
  return pending??=loadArtwork().catch(error=>{pending=undefined;throw error;});
}
