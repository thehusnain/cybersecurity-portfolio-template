import Image from 'next/image';
import type {ReactNode} from 'react';
import {CodeXml,Award,GraduationCap,PawPrint,ShieldCheck,Star,Terminal} from 'lucide-react';

export function ResumeSheet({actions}:{actions?:ReactNode}){
  return <article className="cat-cv" aria-label="Mochi’s résumé">
    <header className="cv-mast">
      <div className="cv-portrait">
        <Image unoptimized src="/assets/desktop/cats/messaging-pfp.jpeg" alt="Mochi, a cat in a cowboy hat, gives a thumbs-up" width={150} height={150}/>
        <Star className="cv-badge" aria-hidden="true"/>
      </div>
      <div>
        <p className="cv-hand">Hi, I’m</p>
        <h1>Mochi</h1>
        <p className="cv-degree">Undergraduate in Computer Naps</p>
        <p className="cv-rank"><PawPrint/> Chief Mouse Inspector</p>
      </div>
      <aside className="cv-note">
        <PawPrint aria-hidden="true"/>
        <p>“A natural leader. We follow him everywhere.”</p>
        <strong>Three balls of yarn</strong>
      </aside>
    </header>
    <div className="cv-columns">
      <div className="cv-left">
        <section>
          <h2><GraduationCap/>Education</h2>
          <h3>Whisker University</h3>
          <p>Year 3 of 9 lives. Minor in desk demolition.</p>
        </section>
        <section>
          <h2><Terminal/>Languages</h2>
          <p>Meow, slow blink and very loud silence.</p>
        </section>
        <section>
          <h2><Award/>Best in Box</h2>
          <p>Won the trophy. Kept the packaging.</p>
        </section>
      </div>
      <section className="cv-work">
        <h2><ShieldCheck/>Experience</h2>
        <h3>Night patrol officer</h3>
        <p>Heard a noise at 3 AM. Woke everyone. It was my bell.</p>
        <h3>Keyboard tester</h3>
        <p>Sat on 46 keys. My report to the class read “gggggggg”.</p>
        <h3>Birdwatching intern</h3>
        <p>Counted two robins. Climbed closer. Counted zero.</p>
      </section>
      <section className="cv-projects">
        <h2><CodeXml/>Side quests</h2>
        <h3>Two-factor breakfast</h3>
        <p>Ate breakfast. Convinced a second human I hadn’t.</p>
        <h3>Incognito mode</h3>
        <p>Hid behind a blossom. My tail is still a known issue.</p>
        <h3>Operation Red Dot</h3>
        <p>Three walls, one ceiling, zero arrests. Case still open.</p>
      </section>
    </div>
    <footer><span><PawPrint/> References available at the shake of a treat bag.</span>{actions}</footer>
  </article>;
}
