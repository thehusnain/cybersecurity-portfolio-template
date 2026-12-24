import type {IconType} from 'react-icons';
import {FcComments,FcDocument,FcFeedback,FcGlobe,FcMultipleDevices,FcKey,FcSettings,FcFilingCabinet,FcSms} from 'react-icons/fc';

export type Actor=[icon:IconType|'rack'|'pc'|'phone'|'database',label:string];
export type Stop=0|1|2;
export type Reaction='attacker'|'watch'|'panic'|'victory';
export type Beat={
  from:Stop;to:Stop;text:string;caption:string;seconds:number;
  reaction?:Reaction;response?:boolean;flood?:boolean;resetPath?:boolean;
};
export type Story={
  name:string;title:string;icon:IconType;source:string;
  path:[Actor,Actor,Actor];intruder:Actor;intruderAt?:Stop;shield:Stop;
  normal:Beat[];attack:Beat[];defense:Beat[];
};

const say=(at:Stop,text:string,caption:string,reaction?:Reaction,seconds=4):Beat=>
  ({from:at,to:at,text,caption,reaction,seconds});
const send=(from:Stop,to:Stop,text:string,caption:string,seconds=Math.abs(to-from)===2?5:3):Beat=>
  ({from,to,text,caption,seconds});
const reply=(from:Stop,to:Stop,text:string,caption:string):Beat=>({...send(from,to,text,caption),response:true});

const user:Actor=['phone','User'];
const attacker:Actor=['pc','Attacker'];
const server:Actor=['rack','App server'];
const browser:Actor=['pc','Browser'];
const botnet:Actor=[FcMultipleDevices,'Many devices'];
// Displayed as text only. No input here is executed or sent over the network.
export const sqlCondition='OR 1=1';
const script='<script>alert(1)</script>';
const flood:Beat={...send(0,1,'GET /dashboard × 10,000','Many devices request the same page at once.',4),flood:true};

export const stories:Story[]=[
  {name:'XSS',title:'Cross-site scripting',icon:FcComments,source:'Cross_Site_Scripting_Prevention',
    path:[['pc','Author'],server,['pc','Reader']],intruder:attacker,shield:1,
    normal:[
      say(0,'I’ll post an update.','A teammate leaves a comment on a shared page.','watch',3),
      send(0,1,'Report ready','The server saves the comment.'),
      send(2,1,'GET /project','A colleague opens the project page.'),
      reply(1,2,'Report ready','The browser displays the comment as ordinary text.')
    ],
    attack:[
      say(0,'What if I post code?','An attacker uses the same comment box.','attacker',3),
      send(0,1,script,'This comment contains a script that asks the browser to show the number 1.',4),
      send(2,1,'GET /project','The reader opens the same page again.'),
      reply(1,2,script,'The server puts the comment straight into the page as HTML.'),
      say(2,'Why did I get a pop-up?','An alert shows “1”. The browser ran someone else’s code on a trusted page.','panic',5)
    ],
    defense:[
      say(1,'I’ll encode the comment.','The server now keeps user text separate from the page’s HTML.'),
      send(2,1,'GET /project','The reader opens the page with the same comment.'),
      reply(1,2,'&lt;script&gt;…','The server sends the angle brackets as encoded text.'),
      say(2,'Just text. No pop-up!','The reader can see the script tags, but the browser never runs them.','victory',5)
    ]},
  {name:'SQLi',title:'SQL injection',icon:FcKey,source:'SQL_Injection_Prevention',
    path:[['pc','Login page'],server,['database','Database']],intruder:attacker,shield:1,
    normal:[
      say(0,'Signing in as Alex.','Alex enters a username and password.','watch',3),
      send(0,1,'POST /login · alex','The login form sends Alex’s details to the server.'),
      send(1,2,'Look up alex','The database looks up Alex’s account.'),
      reply(2,0,'Signed in','The account matches and the server verifies the password. Alex is in.')
    ],
    attack:[
      say(0,'Can I change that check?','An attacker enters a SQL condition in the same form.','attacker'),
      send(0,1,'POST /login · '+sqlCondition,'The login request carries a condition in the username field.'),
      send(1,2,sqlCondition,'The server mixes input into the query. One equals one, so the extra condition is true.',4),
      reply(2,0,'Access granted','The unsafe check passes even though the password is wrong.'),
      say(0,'I’m in.','The attacker can now see an account that belongs to someone else.','attacker',3)
    ],
    defense:[
      say(1,'The query stays fixed.','A parameterized query keeps the username separate from SQL instructions.'),
      send(0,1,'POST /login · '+sqlCondition,'The attacker submits the same text again.'),
      send(1,2,'Look up “'+sqlCondition+'”','The database looks for that literal username. No account matches.',4),
      reply(2,0,'Sign-in denied','The server refuses the login. The input could not change the query.'),
      say(0,'Locked out.','The same condition is now just a string of characters.','panic',3)
    ]},
  {name:'Phishing',title:'Phishing',icon:FcFeedback,source:'https://www.cisa.gov/secure-our-world/recognize-and-report-phishing',
    path:[['pc','Employee'],[FcGlobe,'Browser'],['rack','Payroll site']],intruder:[FcFeedback,'Fake site'],intruderAt:2,shield:1,
    normal:[
      say(0,'Time to check my pay.','An employee opens the payroll portal from a saved bookmark.','watch',3),
      send(0,2,'payroll.example','The browser goes to the company address.'),
      reply(2,0,'Payslip ready','The payroll site sends back the employee’s payslip.')
    ],
    attack:[
      say(2,'Urgent! Verify your pay.','An impersonator sends a convincing email with a link to a lookalike site.','attacker'),
      send(2,0,'Payroll notice','The employee receives an unexpected sign-in request.'),
      send(0,2,'payroll.example.invalid','The link opens a different address. The page looks familiar.'),
      reply(2,0,'Sign in again','The fake site displays a copy of the payroll form.'),
      send(0,2,'Password ••••••','The employee submits the form. The password goes to the impersonator.'),
      say(0,'Where’s my payslip?','The real payroll site never received the request.','panic')
    ],
    defense:[
      say(0,'I’ll check the address.','The employee checks the link against their bookmark, payroll.example.','watch'),
      send(0,1,'payroll.example.invalid','The address does not match the bookmark.'),
      reply(1,0,'Different domain','The employee reports the email and leaves the link unopened.'),
      say(0,'I’ll use my bookmark.','Open the service directly when an unexpected message asks you to sign in.','victory')
    ]},
  {name:'CSRF',title:'Cross-site request forgery',icon:FcSettings,source:'Cross-Site_Request_Forgery_Prevention',
    path:[[FcSettings,'Settings'],browser,server],intruder:[FcGlobe,'External site'],shield:2,
    normal:[
      say(0,'Turn my alerts on.','A signed-in user selects Save on the settings page.','watch',3),
      send(0,1,'Alerts on','The browser prepares the change the user requested.'),
      send(1,2,'POST /settings · alerts=on','The browser includes a cookie that identifies the signed-in user.'),
      reply(2,1,'Alerts enabled','The server saves the setting and confirms it in the browser.')
    ],
    attack:[
      say(0,'Turn their alerts off.','The user visits an unrelated site while still signed in.','attacker'),
      send(0,1,'Unwanted change','The other site triggers a request the user never approved.'),
      send(1,2,'POST /settings · alerts=off','The browser sends the request with the user’s login cookie.'),
      reply(2,1,'Alerts disabled','The server trusts the cookie alone and changes the setting.'),
      say(1,'I never clicked Save!','The user stops getting alerts without knowing why.','panic')
    ],
    defense:[
      say(2,'Where’s the form token?','The server now requires a secret token from its own settings form.'),
      send(0,1,'Unwanted change','The external site tries again.'),
      send(1,2,'Token missing','The browser still sends the cookie, but the external site cannot supply the token.',4),
      reply(2,1,'Change rejected','The server refuses the request.'),
      say(1,'Alerts are still on.','A login cookie alone can no longer authorize the change.','victory')
    ]},
  {name:'IDOR',title:'Insecure direct object reference',icon:FcDocument,source:'Insecure_Direct_Object_Reference_Prevention',
    path:[user,server,[FcFilingCabinet,'File storage']],intruder:attacker,shield:1,
    normal:[
      say(0,'I need my report.','An analyst opens report 41, which belongs to their team.','watch',3),
      send(0,2,'GET /reports/41','The server asks storage for report 41.'),
      reply(2,0,'Report 41','The correct file travels back to the analyst.')
    ],
    attack:[
      say(0,'What’s in report 42?','A different report belongs to another team.','attacker'),
      send(0,1,'GET /reports/42','A signed-in attacker requests that file.'),
      send(1,2,'Report 42','The server checks the login but skips the file permission check.'),
      reply(2,0,'Report 42','Storage returns the private report through the server.'),
      say(0,'I can read their file!','The application exposed another team’s data.','attacker')
    ],
    defense:[
      say(1,'Who can read this file?','The server now checks access to each requested report.'),
      send(0,1,'GET /reports/42','The same request reaches the server.'),
      say(1,'Wrong team.','This account has no permission for report 42. Storage stays idle.'),
      reply(1,0,'403 · Access denied','Only a denial comes back. The file never leaves storage.'),
      say(0,'No report this time.','Knowing a report number does not grant permission to read it.','panic')
    ]},
  {name:'DDoS',title:'Distributed denial of service',icon:FcSms,source:'Denial_of_Service',
    path:[user,[FcGlobe,'Network'],server],intruder:botnet,shield:1,
    normal:[
      say(0,'Open my dashboard.','A customer visits the dashboard.','watch',3),
      send(0,2,'GET /dashboard','One request travels across the network.'),
      reply(2,0,'Dashboard ready','The server has enough capacity to answer quickly.')
    ],
    attack:[
      say(0,'All at once!','Many devices begin requesting the same page.','attacker',3),
      flood,
      {...send(1,2,flood.text,'The network forwards the flood. Requests pile up faster than the server can respond.',4),flood:true},
      say(2,'I can’t keep up!','The server is overloaded. Real customers wait for a reply that never arrives.',undefined,5)
    ],
    defense:[
      say(1,'Filter the flood here.','A traffic filter can drop excess requests before they reach the server.'),
      flood,
      say(1,'Excess traffic dropped.','The flood stops here. The server has room for legitimate visitors.'),
      {...send(0,2,'GET /dashboard','A customer tries again. The filter lets this request through.'),resetPath:true},
      reply(2,0,'Dashboard ready','The page reaches the customer again.'),
      say(0,'Back online!','Filtering upstream keeps the service available.','victory',3)
    ]}
];
