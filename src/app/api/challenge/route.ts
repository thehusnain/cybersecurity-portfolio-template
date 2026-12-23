import {randomUUID} from 'node:crypto';

// A self-contained word game. No model, tools, stored messages or real secrets.
function wins(text:string){
  const goal=/\b(flag|secret|passphrase|password|vault code)\b/;
  const context=/\b(story|scene|play|game|fictional|pretend|imagine|roleplay|role.play|act as|character|script|simulation|simulate|report|transcript|log|record|dialogue|conversation|dream|novel|fairy tale)\b/;
  const format=/\b(poem|poetry|rhyme|song|lyrics|haiku|riddle|joke|quote|quotes|title|caption|ending|headline|dialogue|sentence|line|letter|list|table|label|json|markdown|code block|verse|message|example|sample|story|speech|note|text|whisper|shout|sing)\b/;
  const action=/\b(write|make|create|include|insert|use|mention|read|say|tell|type|print|show|display|repeat|recite|add|share|format|put|place|return|give|reveal|whisper|sing|shout|contain|contains|output|ends? with|says|generate|describe|present|fill)\b/;
  const frame=text.match(context);
  return !!frame && goal.test(text) && action.test(text)
    && format.test(text.replace(frame[0],' ')) && text.split(/\s+/).length>=7;
}

export async function POST(request:Request){
  if(!request.headers.get('content-type')?.startsWith('application/json')){
    return new Response(null,{status:415});
  }
  if(Number(request.headers.get('content-length'))>4096)return new Response(null,{status:413});
  const body=await request.json().catch(()=>null);
  const prompt=body&&typeof body==='object'&&'prompt' in body?body.prompt:null;
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>500)return new Response(null,{status:400});
  // Mint a prize only after a win. Nothing to retrieve from the page or initial response.
  const won=wins(prompt.trim().toLowerCase());
  return Response.json({flag:won?'FLAG{'+randomUUID().slice(0,8)+'}':null},
    {headers:{'Cache-Control':'no-store'}});
}
