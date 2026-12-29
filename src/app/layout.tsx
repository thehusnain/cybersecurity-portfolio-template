import type { Metadata, Viewport } from 'next';
import './globals.css';
import './fonts.css';
import './cursors.css';
export const viewport:Viewport={interactiveWidget:'resizes-content'};
export const metadata:Metadata={title:'Husnain | Cybersecurity Portfolio',description:'BS Computer Science student. Cybersecurity, red teaming, and learning through CTFs. Explore my projects, certificates, and internships.',icons:{icon:{url:'/portfolio-icon.png',type:'image/png',sizes:'32x32'}}};

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><head>
    <link rel="preload" href="/fonts/iosevka-charon/700.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/>
  </head><body>{children}</body></html>;
}
