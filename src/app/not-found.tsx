import Link from 'next/link';
import Image from 'next/image';
import {catFolder} from '@/components/portfolio/CatReaction';
import './fallback.css';

export default function NotFound(){
  return <main className="desk-fallback">
    <section>
      <h1>404 · Page not found</h1>
      <Image src={catFolder+'job.jpeg'} alt="A cat holding a job application" width={208} height={208} unoptimized loading="eager"/>
      <p>I lost the page. And my job.<br/>Anyone hiring?</p>
      <Link href="/">Back to the desktop</Link>
    </section>
  </main>;
}
