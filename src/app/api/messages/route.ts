import {forwardInbox} from '@/lib/inbox-proxy';

export const maxDuration=90;
export function POST(request:Request){return forwardInbox(request,'/api/messages')}
