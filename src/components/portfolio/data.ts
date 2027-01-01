export const asset=(name:string)=>`/assets/${name}`;
export type Evidence={
  title:string;image:string;meta:string;description?:string;original?:string;
  collegeForm?:{recipient:string;service:string;session:string};
};
export type CertificateCategory = 'Awards'|'Recognition'|'Training'|'CTF certificates'|'Internships';
export const l3mon:Evidence={
  title:'L3m0n CTF 2026',meta:'Husnain · Fsociety · 2026',
  image:'ctfs/l3m0n-2026.webp',original:'ctfs/L3m0n-CTF-2026-L3M0N26-PAR-YGWWP.pdf'
};
const kbxac:Evidence={
  title:'KBxAc CTF 2026',meta:'sheriff · 61st place · 10 October 2026',
  image:'ctfs/kbxac-2026.webp',original:'ctfs/kbxac-certificate-sheriff.jpg'
};
const holidays:Evidence={
  title:'Hack the Holidays CTF 2026',meta:'Peshawar Pentesters · 26 December 2026',
  image:'ctfs/hack-the-holidays-2026.webp',original:'ctfs/Hacktheholiday-100position.jpg',
  description:'Certificate of participation in the online CTF hosted by Peshawar Pentesters.'
};
const firstBreach:Evidence={
  title:'Love at First Breach CTF',meta:'TryHackMe · 25 February 2026',
  description:'I participated as HUSNAIN in TryHackMe’s Love at First Breach CTF.',
  image:'ctfs/love-at-first-breach-2026.webp',original:'ctfs/THM-SRQK98CH5M.pdf'
};
export const certificates:(Evidence & {category:CertificateCategory;addedOn?:string})[]=[
{
  category:'Training',title:'Advent of Cyber 2026 SideQuest',meta:'TryHackMe · 1 January 2027',
  addedOn:'2027-01-01',
  description:'I completed the Advent of Cyber 2026 SideQuest as SHERIFF. Certificate ID THM-OUYGIUZSFB.',
  image:'ctfs/advent-of-cyber-2026-sidequest.webp',original:'ctfs/THM-OUYGIUZSFB.pdf'
},
{
  category:'Training',title:'Advent of Cyber 2026',meta:'TryHackMe · 1 January 2027',
  addedOn:'2027-01-01',
  description:'I completed TryHackMe’s Advent of Cyber 2026 challenges as SHERIFF. Certificate ID THM-LXRPLPANC4.',
  image:'ctfs/advent-of-cyber-2026.webp',original:'ctfs/THM-LXRPLPANC4.pdf'
},
{category:'CTF certificates',addedOn:'2026-12-28',...holidays},
{
  category:'Recognition',title:'Computing Society Achievement',meta:'Department of Computer Science · 14 November 2026',
  description:'The Department of Computer Science recognized my contributions to the Computing Society.',
  image:'certificates/computing-society-2026.webp',original:'certificates/Husnain_Fiaz_Computing_Society.png'
},
{
  category:'Training',title:'Ignite Cybersecurity Workshop · Islamabad (Advanced)',
  meta:'Workshop participation · 16–17 October 2026',
  description:'I attended the advanced workshop in Islamabad as part of the 5th Digital Pakistan Cybersecurity Hackathon.',
  image:'certificates/ignite-5dpch-islamabad-advanced.webp',
  original:'certificates/Husnain Fiaz - Ignite 5DPCH - Islamabad (Advanced) - Participant Certificate.jpg'
},
{
  category:'Training',title:'Ignite Cybersecurity Workshop · Haripur',
  meta:'Workshop participation · 10–12 September 2026',
  description:'I attended the Haripur workshop as part of the 5th Digital Pakistan Cybersecurity Hackathon.',
  image:'certificates/ignite-5dpch-haripur.webp?v=f9a28147',
  original:'certificates/Husnain Fiaz - Ignite 5DPCH - Haripur - Participant Certificate.jpg'
},
{
  category:'Recognition',title:'Cybersecurity Workshop Appreciation',
  meta:'Ignite · University of Haripur · 10–12 September 2026',
  description:'Ignite recognized my performance in the hands-on workshop at the 5th Digital Pakistan Cybersecurity Hackathon.',
  image:'certificates/workshop-certificiate-position.webp'
},
{
  category:'Recognition',title:'Certificate of Appreciation',
  meta:'Character Building Society · 2023 · Self-filled preview',
  collegeForm:{recipient:'Mr. Husnain Fiaz',service:'Member',session:'2023'},
  description:'I filled in my name, service and session for this portfolio preview. The original college form is blank.',
  image:'certificates/character-building-society-form.webp',
  original:'certificates/certificate-of-appericiation-from-the-collge-for-representing-good-progess-in-cys.png'
},
{
  category:'Recognition',title:'Haripur Builders Hack Day',meta:'Revnix · Participation · 2026',
  description:'Revnix presented this certificate of appreciation for taking part in Haripur Builders Hack Day, supported by Major League Hacking and Google Gemini.',
  image:'certificates/haripur-builders-hack-day.webp',original:'certificates/Husnain_Fiaz_Hack_Day.png'
},
{
  category:'Recognition',title:'Open Agent Hackathon 2026',meta:'GenAI.Works · Sheriff Offsec · 22–27 October 2026',
  description:'I participated in the GenAI Open Agent Hackathon as Sheriff Offsec, experimenting with AI-assisted coding.',
  image:'certificates/open-agent-hackathon-2026.webp',original:'certificates/CERT-2026-UMGJ2.pdf'
},
{category:'CTF certificates',...kbxac},
{
  category:'Awards',title:'Build for Campus Hackathon 2026',meta:'GDGoC PAF-IAST × Timetablr · 26 November 2026',
  description:'Our team, Fsociety, presented VenueRelay at PAF-IAST’s virtual website and app development competition.',
  image:'certificates/build-for-campus-2026.webp',original:'certificates/2nd - Husnain Fiaz (Fsociety).pdf'
},
{category:'Training',title:'Certified Cybersecurity Foundations',meta:'Hackviser · July 2026',description:'CORE certification, earned through training modules and practical security exercises.',image:'certificates/hackiver-CORE.webp'},
{category:'Training',title:'Introduction to Digital Forensics',meta:'Centri · August 2026',description:'Linux, steganography, archive analysis, and an investigation using a mock disk image.',image:'certificates/introduction-to-forensic.webp'},
{category:'Training',title:'Certified Threat Intelligence & Governance Analyst',meta:'Red Team Leaders · February 2026',image:'ctfs/readteamcertificate.webp'},
{category:'Training',title:'Linux Unhatched',meta:'Cisco Networking Academy · August 2026',image:'certificates/linux-unhatched.webp'},
{category:'Training',title:'Networking Basics',meta:'Cisco Networking Academy · June 2026',image:'certificates/Networking-Basic-From-CISCO.webp'},
{category:'Training',title:'Introduction to Cybersecurity',meta:'Cisco Networking Academy · 21 November 2025',image:'certificates/cisco-intro-to-cys.png',original:'certificates/intro-to-cys.pdf'},
{category:'Training',title:'Certified Incident Responder - Foundation',meta:'National CERT / PKCERT · 22 December 2026',description:'Completed the online Certified Incident Responder - Foundation certification.',image:'certificates/pkcert-certified-incident-responder-foundation.webp',original:'certificates/Certificate_of_Completion.pdf'},
{category:'Training',title:'CSDF IT Battle',meta:'Center for Cyber Security & Digital Forensics · June 2026',image:'certificates/CCSDF_Certificate_CCSDF-2026-IT-CH-190.webp'},
{category:'Training',title:'Cyber Security Fundamentals',meta:'Secure Dev Labs · Webinar participation',image:'certificates/webinar.webp'},
{category:'CTF certificates',...l3mon},
{category:'CTF certificates',title:'HackTheWeb CTF 2026',meta:'Husnain Fiaz · 93rd place · 5 December 2026',image:'ctfs/hacktheweb-ctf.webp',original:'ctfs/hacktheweb-ctf.pdf'},
{category:'CTF certificates',title:'BrunnerCTF 2026',meta:'Fsociety · 212th place',image:'ctfs/ctfs--brunner-ctf--certificate.webp'},
{category:'CTF certificates',title:'boroCTF 2026',meta:'Fsociety · 76th in the Open Division',image:'ctfs/ctfs--boro-ctf--boroCTF-2026-certificate.webp'},
{category:'CTF certificates',title:'Kali Team CTF',meta:'Fsociety · August 2026',image:'ctfs/ctfs--kali-team-ctf--certificate.webp'},
{category:'CTF certificates',title:'SecLeaf Q2 CTF',meta:'Fsociety · May 2026',image:'ctfs/ctfs--secleaf-ctf--certificate-page-1.webp'},
{category:'CTF certificates',...firstBreach},
{category:'CTF certificates',title:'TechJam 2026',meta:'Cyber-Sec Society · PAF-IAST',image:'ctfs/ctfs--techjam-ctf--techjam.webp'},
{category:'CTF certificates',title:'Hack4Bug CTF Player',meta:'Hack4Bug · 2026',image:'ctfs/ctfs--Hack4Bug-ctf--badge-page-1.webp'},
{category:'Internships',title:'Summer Internship',meta:'Secured X Wave LLP · July–August 2026',image:'internships/internships--securedxwave--certificate.webp'},
{category:'Internships',title:'Ethical Hacking Internship',meta:'Secure Dev Labs · Completion',image:'internships/internships--securedevlabs--secure-dev-labs.webp'}];
export const deferredPlacementCertificateTitles=new Set([
  'Build for Campus Hackathon 2026'
]);
export type Ctf=Evidence&{team:string;result:string;solves?:number;gallery?:string[];certificate?:Evidence};
export const ctfs:Ctf[]=[
{...firstBreach,team:'HUSNAIN',result:'Participation',certificate:firstBreach},
{...holidays,team:'Husnain Fiaz',result:'100th place',certificate:holidays,
  description:'I placed 100th in Hack the Holidays, an online CTF covering web, API and server-side security.'},
{
  title:'XSEC Challenge #3',meta:'XSEC Solutions',team:'Husnain',result:'Intermediate badge',
  description:'I earned a participation badge for the third intermediate challenge from XSEC Solutions.',
  image:'ctfs/xsec-challenge-3-badge.webp',original:'ctfs/xsec-challenge3-achievement-badge.png'
},
{...kbxac,meta:'10 October 2026',team:'sheriff',result:'61st place',certificate:kbxac,
  description:'I competed as sheriff and placed 61st in KBxAc CTF 2026.'},
{...l3mon,team:'Fsociety',result:'Participation',certificate:l3mon},
{
  title:'HackTheWeb CTF 2026',meta:'5 December 2026',team:'Husnain Fiaz',result:'93rd place',
  description:'Placed 93rd in the HackTheWeb CTF 2026 web security competition.',
  image:'ctfs/hacktheweb-ctf.webp',original:'ctfs/hacktheweb-ctf.pdf',
  certificate:{title:'HackTheWeb CTF 2026',meta:'Husnain Fiaz · 93rd place',image:'ctfs/hacktheweb-ctf.webp',original:'ctfs/hacktheweb-ctf.pdf'}
},
{
  title:'Pointer Overflow CTF',meta:'27 September – 6 December 2026',team:'Husnain · Solo',result:'7th place',solves:69,
  description:'I competed solo and finished 7th with 8,648 points from 69 solves.',
  image:'ctfs/pointer-overflow-2026-certificate.webp',original:'ctfs/POCTF-2026.pdf',
  certificate:{title:'Pointer Overflow CTF',meta:'Husnain · Solo · 7th place · 69 solves',image:'ctfs/pointer-overflow-2026-certificate.webp',original:'ctfs/POCTF-2026.pdf'}
},
{
  title:'PINK+ CTF',meta:'6–9 November 2026',team:'FsocietyPk',result:'8th place',
  description:'Competed with FsocietyPk. We scored 2,135 points.',
  image:'ctfs/pink-plus-2026-certificate.webp',original:'ctfs/PINK-CTF-2026.pdf',
  certificate:{title:'PINK+ CTF 2026',meta:'FsocietyPk · November 2026',image:'ctfs/pink-plus-2026-certificate.webp',original:'ctfs/PINK-CTF-2026.pdf'}
},
{
  title:'XSEC Challenge #2',meta:'XSEC Solutions',team:'Husnain',result:'Intermediate badge',
  description:'Received the intermediate participation badge for the XSEC web challenge.',
  image:'ctfs/xsec-challenge-2-badge.webp',original:'ctfs/XSEC-002-0019.png'
},
{title:'SecLeaf Q4 CTF',meta:'31 October 2026',team:'fs0c!3ty',result:'60th place',description:'Participated with fs0c!3ty in SecLeaf Q4 Operations CTF. The participation certificate records our rank of 60.',image:'ctfs/secleaf-q4-placement.webp',original:'ctfs/SecLeaf-Q4-2026-rank-60.png',certificate:{title:'SecLeaf Q4 CTF',meta:'fs0c!3ty · 60th place',image:'ctfs/secleaf-q4-placement.webp',original:'ctfs/SecLeaf-Q4-2026-rank-60.png'}},
{title:'Hack4Bug CTF',meta:'2026',team:'Meoww Team',result:'13th place',description:'Finished 13th with Meoww Team; the saved player badge accompanies the result.',image:'ctfs/ctfs--Hack4Bug-ctf--badge-page-1.webp',certificate:{title:'Hack4Bug CTF Player',meta:'Hack4Bug · 2026',image:'ctfs/ctfs--Hack4Bug-ctf--badge-page-1.webp'}},
{title:'boroCTF',meta:'2026',team:'Fsociety',result:'76th · Open Division',description:'A weekend of cryptography, reverse engineering, and OSINT. The certificate records our Open Division result.',image:'ctfs/ctfs--boro-ctf--boroCTF-2026-certificate.webp',gallery:['ctfs/ctfs--boro-ctf--overall-scoreboard.webp','ctfs/ctfs--boro-ctf--hs-divison-scoreboard.webp'],certificate:{title:'boroCTF 2026',meta:'Fsociety · Open Division',image:'ctfs/ctfs--boro-ctf--boroCTF-2026-certificate.webp'}},
{title:'BrunnerCTF',meta:'2026',team:'Fsociety',result:'212th of 1,103 teams',description:'Worked through web challenges with the team, including access control, PHP behavior, and application logic.',image:'ctfs/ctfs--brunner-ctf--certificate.webp',certificate:{title:'BrunnerCTF 2026',meta:'Fsociety · 2026',image:'ctfs/ctfs--brunner-ctf--certificate.webp'}},
{title:'Kali Team CTF',meta:'2026',team:'Fsociety',result:'Participation',description:'Practised with the team, explored unfamiliar challenges, and learned from each attempt.',image:'ctfs/ctfs--kali-team-ctf--certificate.webp',certificate:{title:'Kali Team CTF',meta:'Fsociety · August 2026',image:'ctfs/ctfs--kali-team-ctf--certificate.webp'}},
{title:'UMassCTF',meta:'2026',team:'Fsociety',result:'134th place',description:'Competed as Fsociety. The saved scoreboard documents our result.',image:'ctfs/ctfs--umass-ctf--scoreboard.webp',gallery:['ctfs/ctfs--umass-ctf--team.webp']},
{title:'SecLeaf Q2 CTF',meta:'2026',team:'Fsociety',result:'205th place',description:'Participated in the May competition with Fsociety.',image:'ctfs/ctfs--secleaf-ctf--certificate-page-1.webp',gallery:['ctfs/ctfs--secleaf-ctf--scoreboard.webp'],certificate:{title:'SecLeaf Q2 CTF',meta:'Fsociety · May 2026',image:'ctfs/ctfs--secleaf-ctf--certificate-page-1.webp'}},
{title:'picoCTF',meta:'2026',team:'Cyber Trio',result:'784th place',description:'Solved challenges with the team and recorded our progress along the way.',image:'ctfs/ctfs--pico-ctf--scoreboard.webp',gallery:['ctfs/ctfs--pico-ctf--team.webp','ctfs/ctfs--pico-ctf--my-performance.webp']},
{title:'Ramadan CTF',meta:'2026 · Archived scoreboard',team:'Cyber Trio',result:'22nd place',description:'An earlier competition with Cyber Trio, documented in the team and scoreboard archive.',image:'ctfs/ctfs--ramadan-ctf-2025--scoreboard.webp',gallery:['ctfs/ctfs--ramadan-ctf-2025--team.webp']},
{title:'TechJam CTF',meta:'2026',team:'PAF-IAST',result:'Participation',description:'Took part in the CTF organised by the Cyber-Sec Society at PAF-IAST.',image:'ctfs/ctfs--techjam-ctf--techjam.webp',certificate:{title:'TechJam 2026 certificate',meta:'Cyber-Sec Society · PAF-IAST',image:'ctfs/ctfs--techjam-ctf--techjam.webp'}}];
export const projects=[
{
  title:'WhatsInfo', type:'API client', short:'A command-line client for authorised phone-number checks.',
  description:'WhatsInfo sends queries to the third-party WhatsApp Data API on RapidAPI. The provider handles the submitted numbers under its own privacy policy and terms.',
  stack:['RapidAPI'], github:'https://github.com/thehusnain/WhatsInfo'
},
{
  title:'VenueRelay', type:'Event accessibility', short:'Follow a blocked entrance report from the festival gate to a verified fix.',
  description:'Visitors get a private tracking link, a crew member takes responsibility for the report, and the organiser checks the result. Our team presented VenueRelay at the Build for Campus virtual hackathon.',
  stack:[], github:'https://github.com/thehusnain/venuerelay'
},
{
  title:'CryptOracle', type:'Cryptography', short:'An encoding assistant that recommends a method for each message.',
  description:'Enter a message in the Streamlit app and the assistant analyses its content to suggest an encoding method.',
  stack:['Python','Streamlit'], github:'https://github.com/thehusnain/CryptOracle'
},
{
  title:'WriteupForge', type:'Documentation', short:'Turn working notes into a structured cybersecurity writeup.',
  description:'WriteupForge identifies learning notes, CTF solutions, lab reports and research notes, then organises them with AI. It exports Markdown, PDFs and GitHub-ready README files on Windows, Linux and macOS.',
  stack:[], github:'https://github.com/thehusnain/writeupforge'
},
{
  title:'The Last Evidence: Cyber Forensics Simulator', type:'Mobile game', short:'Investigate digital evidence across 12 cybercrime scenarios.',
  description:'This interactive mobile game teaches cybersecurity and digital forensics through simulated investigations.',
  stack:['React Native','Expo'], github:'https://github.com/thehusnain/TheFinalEvidence'
},
{
  title:'SecureWall (scw)', type:'Firewall management', short:'Manage and monitor a Linux firewall from the command line.',
  description:'SecureWall detects network interfaces, applies predefined firewall rules and analyses logs on Debian-based distributions, including Ubuntu and Kali.',
  stack:['Linux'], github:'https://github.com/thehusnain/SecureWall'
},
{
  title:'E-Commerce Order Processing System', type:'Data structures', short:'Place an order and follow it through a queue.',
  description:'This interactive Streamlit app models pending orders with a queue and keeps recent orders in a stack, making both data structures visible through the order workflow.',
  stack:['Python','Streamlit'], github:'https://github.com/thehusnain/E-Commerce-Processing-System'
},
{title:'WebRekon',type:'Reconnaissance',short:'A clearer starting point for web reconnaissance.',description:'A Linux CLI assistant for CTF web reconnaissance. It collects evidence, explains notable findings, keeps investigation notes, and turns the work into a Markdown report.',stack:['Python','Rich','Nmap','FFUF','WhatWeb'],github:'https://github.com/thehusnain/WebRekon'},
{title:'VulnSpectra',type:'Web security',short:'Website security checks, with findings I can understand.',description:'A web security framework for authorised testing. It runs security tools, keeps the raw evidence, and adds AI explanations and remediation guidance to verified findings.',stack:['React','TypeScript','Express','MongoDB'],github:'https://github.com/thehusnain/vuln-spectra'}];
export const internships=[
{title:'Secured X Wave LLP',role:'Cybersecurity summer intern',date:'6 July – 17 August 2026',description:'Worked through networking, Linux, reconnaissance, SOC monitoring, and digital forensics. Built WebRekon and practised investigating evidence in guided labs.',skills:['Reconnaissance','Wazuh SIEM','Digital forensics','Web security'],image:'internships/internships--securedxwave--certificate.webp',github:'https://github.com/thehusnain/SecuredxWave-internship'},
{title:'Secure Dev Labs',role:'Ethical hacking intern',date:'Completed internship',description:'Completed an ethical hacking internship with Secure Dev Labs. The completion certificate is included here.',skills:['Ethical hacking'],image:'internships/internships--securedevlabs--secure-dev-labs.webp',github:'https://github.com/thehusnain/SDL-Internship'}];
