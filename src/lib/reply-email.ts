// The web app and inbox deploy separately. Keep the same rules at both entry points.
export function isReplyEmail(email:string){
  if(email.length>254)return false;
  const [local,domain,...extra]=email.split('@');
  if(!local||local.length>64||!domain||extra.length)return false;
  if(!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)||local.startsWith('.')||local.endsWith('.')||local.includes('..'))return false;
  if(/(?:^|\.)(?:example\.(?:com|net|org)|test|example|localhost|invalid|local)$/i.test(domain))return false;
  const labels=domain.split('.');
  return labels.length>1&&/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i.test(labels.at(-1)!)&&
    labels.every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}
