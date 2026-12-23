import {createTransport} from 'nodemailer';

export const notificationId=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function gmailConfigured(){
  return !!(process.env.GMAIL_USER?.trim()&&process.env.GMAIL_APP_PASSWORD?.trim());
}

// Server-only. The caller can supply only the saved message ID, never the recipient or body.
export async function gmailAlert(id:string|null){
  const user=process.env.GMAIL_USER?.trim();
  const pass=process.env.GMAIL_APP_PASSWORD?.replace(/\s/g,'');
  if(!user||!pass)return new Response(null,{status:503});
  const mail=createTransport({
    host:'smtp.gmail.com',port:465,secure:true,auth:{user,pass},
    connectionTimeout:6000,greetingTimeout:6000,socketTimeout:10000,
    disableFileAccess:true,disableUrlAccess:true
  });
  try{
    if(id===null){
      await mail.verify();
      return new Response(null,{status:204});
    }
    const result=await mail.sendMail({
      from:user,to:process.env.CONTACT_TO_EMAIL?.trim()||user,messageId:'<portfolio-'+id+'@husnain.rocks>',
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

// Run after the visitor receives the save confirmation. Failures leave the Render retry intact.
export async function deliverSavedMessage(base:string,id:string,receipt:string){
  if(!notificationId.test(id)||!notificationId.test(receipt))return;
  const sent=await gmailAlert(id);
  if(sent.status!==204){
    console.warn('Gmail delivery pending. The inbox worker will retry.',sent.status);
    return;
  }
  console.log('Gmail accepted the new portfolio message alert.');
  for(let attempt=0;attempt<2;attempt++){
    try{
      const ack=await fetch(new URL('/api/inbox-receipt',base),{
        method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000),
        headers:{'X-Notification-Id':id,'X-Inbox-Receipt':receipt}
      });
      if(ack.status===204)return;
      if(ack.status<500)break;
    }catch{/* Retry the receipt only. */}
  }
  console.warn('Gmail accepted the alert but Render did not confirm the receipt.');
}
