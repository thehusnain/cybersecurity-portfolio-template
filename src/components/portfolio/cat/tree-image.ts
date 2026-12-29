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

// The splash and the canvases need the same decoded image. If the versioned
// asset fails, the original is also served directly from public/.
export function loadTreeImage(){
  return pending??=decode(treeUrl)
    .catch(()=>decode('/assets/desktop/mochi/robin-cherry-linked.webp'))
    .catch(error=>{pending=undefined;throw error;});
}
