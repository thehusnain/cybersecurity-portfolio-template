// Keep the queue running after early entry without delaying interactive requests.
export function preloadMedia(urls:string[],signal:AbortSignal){
  const pending=urls.values();
  async function loadNext(){
    for(const url of pending){
      if(signal.aborted)return;
      if(/\.(mp4|webm|mov)$/i.test(url)){
        try{
          const response=await fetch(url,{signal,priority:'low'});
          await response.blob();
        }catch{/* A missing clip should not stop the queue. */}
      }else{
        await new Promise<void>(resolve=>{
          const image=new Image();
          image.fetchPriority='low';
          image.onload=image.onerror=()=>resolve();
          image.src=url;
        });
      }
    }
  }
  for(let i=0;i<4;i++)void loadNext();
}
