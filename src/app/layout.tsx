import {existsSync} from 'node:fs';
import {join} from 'node:path';
import Script from 'next/script';
import type { Metadata } from 'next';
import './globals.css';
import './fonts.css';
export const metadata:Metadata={title:'Husnain | Cybersecurity Portfolio',description:'BS Computer Science student. Cybersecurity, red teaming, and learning through CTFs. Explore my projects, certificates, and internships.',icons:{icon:{url:'/portfolio-icon.png',type:'image/png',sizes:'32x32'}}};

// A licensed webfont can be supplied in either web format from the publisher.
const extension = ['woff2', 'woff'].find(ext =>
  existsSync(join(process.cwd(), 'public', 'fonts', 'westfalia', 'Westfalia.' + ext))
);
const fontUrl = extension && '/fonts/westfalia/Westfalia.' + extension;
const fontSource = fontUrl
  ? "url('" + fontUrl + "') format('" + extension + "'), local('Westfalia-Regular')"
  : "local('Westfalia-Regular')";

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><head>
    <style>{`@font-face{font-family:'Westfalia Web';src:${fontSource};font-style:normal;font-weight:100 900;font-display:swap}`}</style>
    <link rel="preload" href={fontUrl ?? '/fonts/caveat-brush/caveat-brush.woff2'} as="font" type={'font/'+(extension ?? 'woff2')} crossOrigin="anonymous"/>
    <link rel="preload" as="image" href="/assets/desktop/splash-shield.png"/>
    <link rel="preload" as="image" href="/assets/desktop/wallpapers/luminous-cyber-security-pixel-wall.webp" fetchPriority="high"/>
  </head><body>{children}<Script src="/assets/desktop/firefly-pointer.js" strategy="afterInteractive"/></body></html>;
}
