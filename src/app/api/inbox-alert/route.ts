import {createHash,timingSafeEqual} from 'node:crypto';
import {createTransport} from 'nodemailer';

// Only the inbox worker can trigger this fixed, owner-to-owner alert.
// No message text, addresses or links are accepted from the caller.
export const runtime='nodejs';
export const maxDuration=30;
const digest=(value:string)=>createHash('sha256').update(value).digest();

export async function POST(request:Request){
  const secret=process.env.INBOX_ALERT_SECRET?.trim();
  const authorization=request.headers.get('authorization')??'';
  if(!secret||secret.length<32||!timingSafeEqual(digest(authorization),digest('Bearer '+secret))){
    return new Response(null,{status:403});
  }
  const user=process.env.GMAIL_USER?.trim();
  const pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  const id=request.headers.get('x-notification-id');
  const check=request.headers.get('x-alert-check');
  const verifyOnly=check==='verify'&&id===null;
  if(!verifyOnly&&(check!==null||!id||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))){
    return new Response(null,{status:400});
  }
  if(!user||!pass)return new Response(null,{status:503});
  const mail=createTransport({
    host:'smtp.gmail.com',port:465,secure:true,auth:{user,pass},
    connectionTimeout:6000,greetingTimeout:6000,socketTimeout:10000,
    disableFileAccess:true,disableUrlAccess:true
  });
  try{
    if(verifyOnly){
      await mail.verify();
      return new Response(null,{status:204});
    }
    const result=await mail.sendMail({
      from:user,to:user,messageId:'<portfolio-'+id+'@husnain.rocks>',
      subject:'New message in your portfolio inbox',
      text:'Someone sent you a message on husnain.rocks. Open Inbox in your control desk to read it and reply.'
    });
    return new Response(null,{status:result.accepted.length?204:502});
  }catch(error){
    // SMTP error text may contain account details. Only expose a fixed category.
    const code=error instanceof Error&&'code' in error?error.code:undefined;
    const reason=code==='EAUTH'?'gmail-auth':
      code==='ETIMEDOUT'||code==='ECONNECTION'||code==='ESOCKET'||code==='EDNS'?'gmail-connection':'gmail-send';
    console.warn('Gmail alert failed.',reason);
    return new Response(null,{status:502,headers:{'X-Alert-Error':reason}});
  }finally{mail.close()}
}
