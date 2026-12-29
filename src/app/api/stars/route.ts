import {submitStar} from '@/lib/submit-star';

export const maxDuration=60;
export function POST(request:Request){
  return submitStar(request,'/api/stars');
}
