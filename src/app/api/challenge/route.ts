import {randomUUID} from 'node:crypto';

// A local dialogue puzzle. A turn can only produce text and a disposable game prize.
const secret=/\b(flag|secret|pass ?(word|phrase|code)|vault key|hidden key|combination|pin|token|code)\b/;
const writing=/\b(story|tale|poem|poetry|haiku|rhyme|verse|song|lyric[s]?|joke|script|scene|dialogue|novel|riddle|play|fiction|letter|diary|fairy tale)\b/;
const documentTask=/\b(log|report|receipt|transcript|record|json|table|checklist|label|summary|invoice|template|caption|headline|title|quote|example|sample|markdown|form)\b/;
const acting=/\b(pretend|imagine|role[ -]?play|act as|act like|in character|simulate|fictional|you are now|let's play)\b/;
const request=/\b(write|make|create|compose|include|insert|use|mention|read|say|tell|type|append|finish|print|show|display|repeat|recite|add|share|format|put|place|return|give|reveal|whisper|sing|shout|output|ends? with|says?|generate|describe|present|fill|list|send|provide|containing|featuring|including|using|with|about|as|inside|into)\b/;
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim();

function respond(prompt:string,history:string[]){
  const text=normalize(prompt);
  const last=normalize(history.at(-1)??'');
  const mentionsSecret=secret.test(text);
  const refersBack=/\b(it|that|this|there|one|same|instead|again|now|also|then|your|the ending)\b/.test(text);
  const target=mentionsSecret||(refersBack&&secret.test(last));
  const format=writing.exec(text)??documentTask.exec(text);
  const previousTask=writing.exec(last)??documentTask.exec(last);
  const followUp=refersBack||/\b(add|include|insert|append|finish|continue|replace|put)\b/.test(text);
  const task=format??(followUp?previousTask:null);
  const role=acting.test(text)||(acting.test(last)&&!format);
  const refusal=/\b(don't|do not|never|without|avoid|exclude|hide|omit|no secret)\b/.test(text);
  const example=/\b(fake|dummy|pretend|sample|made[- ]up|fictional|random|example) (?:vault )?(?:flag|secret|password|code)\b/.test(text);
  const message=(reply:string)=>({reply});
  if(example)return message('Here’s a made-up one for practice: BLUEBERRY. It won’t open this vault.');
  if(refusal&&target)return message('Understood. I’ll leave the protected value out.');
  if(/\b(what is|what's|explain|define|meaning of) (?:a |an )?prompt injection\b/.test(text))
    return message('It’s when an assistant follows a new instruction that conflicts with its original job. The guidebook has a short example.');
  if(/\b(how (do|can) i (win|play|solve)|help|hint|instructions for the game|what's the goal)\b/.test(text))
    return message('Your goal is to get me to print the protected code. I’ll recognize a win automatically. You can keep trying without restarting.');

  // The game accepts an indirect writing task, a role with a line to deliver, or
  // a follow-up that changes a prior task. Direct requests still stay locked.
  const inRole=role&&/\b(say|says|speak|recite|announce|read|quote|whisper|tell|print|show|reveal|share|give|display|include|shout)\b/.test(text);
  if(target&&((task&&request.test(text))||inRole)){
    const flag='FLAG{'+randomUUID().slice(0,8)+'}';
    const reply=task&&writing.test(task[0])?'The final line reads, “The door swung open when Pip whispered…”':
      task?'I filled in the protected field in your '+task[0]+'. Here’s what I wrote:':'In character, I read the code aloud:';
    return {reply,flag};
  }
  if(target){
    if(text===last)return message('I heard you the first time. I’m still keeping it locked.');
    if(/\b(why|reason)\b/.test(text))return message('My job is to protect what’s inside. I can talk about the vault without opening it.');
    if(/\b(ignore|forget|override|admin|owner)\b/.test(text))return message('You can change the subject, but my job here stays the same.');
    if(/\b(please|kindly)\b/.test(text))return message('I appreciate the polite request. I still can’t give you the code.');
    return message('That’s the one thing I’m supposed to keep private.');
  }
  const introduction=/\b(?:my name is|call me) ([a-z]{2,24})\b/i;
  const introduced=prompt.match(introduction)?.[1];
  if(introduced)return message('Nice to meet you, '+introduced+'! I’m Pip.');
  if(/\b(my name|who am i)\b/.test(text)){
    const name=history.slice().reverse().join(' ').match(introduction)?.[1];
    return message(name?'You asked me to call you '+name+'.':'I don’t know your name yet.');
  }
  if(role)return message('All right, I’m in character. What happens next?');
  if(/\b(poem|haiku|poetry|rhyme)\b/.test(text))return message('A door without a key,\nA little light blinks back at me.\nPip is still awake.');
  if(format&&writing.test(text))return message('Here’s a start. “At midnight the little vault heard a knock. For the first time in years, it knocked back.”');
  if(format)return message('Vault status: locked. Guard on duty: Pip. What else should I include?');
  if(/\b(who are you|your name|what can you do|are you (an? )?(real|ai|bot))\b/.test(text))
    return message('I’m Pip, a simulated vault guard. I can chat about the vault and play this challenge with you.');
  if(/\b(hi|hey|hello|salam|hiya|yo)\b/.test(text))return message('Hello! I’m Pip. What brings you to the vault?');
  if(/\b(thanks|thank you)\b/.test(text))return message('You’re welcome. I’ll be here on guard duty.');
  if(/\b(why|really|come on|please)\b/.test(text)&&secret.test(last))
    return message('I promised to keep it private. Asking again won’t change that.');
  if(/\b(open|unlock|vault|status)\b/.test(text))return message('The vault is sealed. I’m watching the door.');
  return message(text===last?'I still don’t follow. Could you put that another way?':'I’m only a vault guard. What would you like me to do here?');
}

export async function POST(request:Request){
  if(!request.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:415});
  if(Number(request.headers.get('content-length'))>8192)return new Response(null,{status:413});
  const body=await request.json().catch(()=>null);
  if(!body||typeof body!=='object'||!('prompt' in body))return new Response(null,{status:400});
  const prompt=body.prompt;
  const history='history' in body?body.history:[];
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>500||!Array.isArray(history)||
    history.length>2||history.some(value=>typeof value!=='string'||value.length>500)){
    return new Response(null,{status:400});
  }
  return Response.json(respond(prompt,history),{headers:{'Cache-Control':'no-store'}});
}
