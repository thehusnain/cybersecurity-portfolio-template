import type {IconType} from 'react-icons';
import {FcComments,FcDocument,FcFeedback,FcGlobe,FcMultipleDevices,FcSearch,FcSettings,FcFilingCabinet,FcKey,FcHighPriority,FcAlarmClock,FcDataSheet,FcSms} from 'react-icons/fc';

export type Actor=[icon:IconType|'rack'|'pc'|'phone'|'database',label:string];
type Journey={
  path:[Actor,Actor,Actor];
  result:string;
  captions:[string,string];
};
export type Story={
  name:string;title:string;icon:IconType;source:string;
  normal:Journey & {action:string;input:string;command:string};
  attack:Journey & {payload:string};
  harm:{icon:IconType;actor:Actor;headline:string;caption:string};
  fix:{command:string;result:string;captions:[string,string];stopAt?:1|2};
};

const user:Actor=['phone','User'];
const attacker:Actor=['pc','Attacker'];
const server:Actor=['rack','App server'];
const database:Actor=['database','Database'];
const inbox:Actor=[FcFeedback,'Inbox'];
const internet:Actor=[FcGlobe,'Internet'];
const files:Actor=[FcFilingCabinet,'File storage'];
const browser:Actor=['pc','User’s browser'];

// Display-only examples. Bracketed text describes the effect of an instruction.
export const stories:Story[]=[
  {name:'XSS',title:'Cross-site scripting',icon:FcComments,source:'Cross_Site_Scripting_Prevention',
    normal:{
      path:[['pc','Author'],server,browser],
      action:'Post a project update',input:'“Report ready”',command:'POST comment = “Report ready”',result:'Report ready',
      captions:[
        'An employee posts a comment on a shared project page.',
        'The server saves the comment. When a colleague opens the page, the browser displays the text.'
      ]
    },
    attack:{
      path:[attacker,server,browser],
      payload:'[script showing a fake alert]',result:'Fake alert displayed',
      captions:[
        'The attacker submits a comment containing a script. The script is the payload.',
        'The site inserts the comment into the page as code. The next visitor’s browser runs the script.'
      ]
    },
    harm:{icon:FcHighPriority,actor:browser,headline:'The alert appears on a trusted page',
      caption:'A visitor could mistake the attacker’s warning for a genuine message from the application.'},
    fix:{command:'Render comment as text',result:'Script stays inactive',captions:[
      'The application encodes the comment so the browser treats it as text.',
      'The visitor can read the comment. The browser runs no script from it.'
    ]}
  },
  {name:'SQLi',title:'SQL injection',icon:FcSearch,source:'SQL_Injection_Prevention',
    normal:{
      path:[user,server,database],
      action:'Look up quote Q104',input:'Q104',command:"SELECT total FROM quotes WHERE ref = 'Q104'",result:'Q104 · $850',
      captions:[
        'A customer enters reference Q104 to check the price on a quote.',
        'The server sends a SQL command to the database. It asks for one value, the total for Q104.'
      ]
    },
    attack:{
      path:[attacker,server,database],
      payload:'Q104 + [match every quote]',result:'All totals returned',
      captions:[
        'The attacker adds an instruction to the reference. Its goal is to make every quote match.',
        'The server joins the input directly to the SQL command. The database treats the added text as an instruction.'
      ]
    },
    harm:{icon:FcDataSheet,actor:attacker,headline:'Confidential prices exposed',
      caption:'The attacker receives totals for other customers’ quotes. The search should have returned one price.'},
    fix:{command:'SELECT total FROM quotes WHERE ref = ?',result:'No matching quote',captions:[
      'The server uses a parameterized query. The ? marks where the database accepts a value, keeping the command fixed.',
      'The database looks for the whole input as one reference. It finds no match and returns no prices.'
    ]}
  },
  {name:'Phishing',title:'Phishing',icon:FcFeedback,source:'https://www.cisa.gov/secure-our-world/recognize-and-report-phishing',
    normal:{
      path:[['rack','Payroll'],inbox,user],
      action:'Review a payslip',input:'Company payroll portal',command:'Open saved payroll portal',result:'Payslip available',
      captions:[
        'Payroll emails an employee when a new payslip is available.',
        'The employee opens the company portal from a saved bookmark and views the payslip.'
      ]
    },
    attack:{
      path:[attacker,inbox,user],
      payload:'Link to a fake sign-in page',result:'Password exposed',
      captions:[
        'An attacker copies the payroll email and replaces the link. The new link leads to a fake portal.',
        'The employee follows the link and enters a password. The fake page sends it to the attacker.'
      ]
    },
    harm:{icon:FcKey,actor:attacker,headline:'Account access at risk',
      caption:'The attacker now knows the employee’s password and may try to access the real account.'},
    fix:{command:'Verify through saved portal',result:'Suspicious email reported',stopAt:2,captions:[
      'The employee checks the saved payroll portal directly and reports the suspicious email to IT.',
      'The employee avoids the fake page. The attacker receives no password.'
    ]}
  },
  {name:'CSRF',title:'Cross-site request forgery',icon:FcSettings,source:'Cross-Site_Request_Forgery_Prevention',
    normal:{
      path:[[FcSettings,'Settings'],browser,server],
      action:'Enable email alerts',input:'Alerts on · user approved',command:'POST alerts = on',result:'Alerts enabled',
      captions:[
        'A signed-in user turns on email alerts and selects Save.',
        'The browser sends the setting and a login cookie. The cookie tells the server which account is signed in.'
      ]
    },
    attack:{
      path:[[FcGlobe,'External site'],browser,server],
      payload:'Alerts off · forged request',result:'Alerts disabled',
      captions:[
        'The user opens an external page. It triggers a request to turn off alerts without the user’s approval.',
        'Here the browser includes the login cookie. The server accepts the request without checking its origin.'
      ]
    },
    harm:{icon:FcAlarmClock,actor:user,headline:'Account settings changed',
      caption:'The user stops receiving email alerts even though they never changed the setting.'},
    fix:{command:'Check CSRF token → missing',result:'Request rejected',stopAt:2,captions:[
      'The server now requires a CSRF token, a secret value supplied by the application’s own form.',
      'The external page cannot supply the token. The server rejects the change and keeps alerts enabled.'
    ]}
  },
  {name:'IDOR',title:'Insecure direct object reference',icon:FcDocument,source:'Insecure_Direct_Object_Reference_Prevention',
    normal:{
      path:[user,server,files],
      action:'Open an assigned report',input:'Report 41 · assigned',command:'GET report 41',result:'Report 41 opened',
      captions:[
        'An analyst opens report 41, a file assigned to their account.',
        'The server retrieves the file and sends it to the analyst.'
      ]
    },
    attack:{
      path:[attacker,server,files],
      payload:'Report 42 · unassigned',result:'Report 42 disclosed',
      captions:[
        'The attacker requests a different report. The payload is a valid file number that belongs to another team.',
        'The server confirms the attacker is signed in but never checks permission to read report 42.'
      ]
    },
    harm:{icon:FcDocument,actor:attacker,headline:'Unauthorized file access',
      caption:'The attacker reads another team’s private report. Knowing a file number should never grant access.'},
    fix:{command:'Check permission for report 42',result:'Access denied',stopAt:1,captions:[
      'The server checks the account’s permission for each file before retrieving it.',
      'The attacker cannot open report 42. The assigned team can still read it.'
    ]}
  },
  {name:'DDoS',title:'Distributed denial of service',icon:FcSms,source:'Denial_of_Service',
    normal:{
      path:[user,internet,server],
      action:'Open a service dashboard',input:'One page request',command:'GET /dashboard',result:'Dashboard loaded',
      captions:[
        'A customer opens a dashboard to check service availability.',
        'The server receives the request and returns the dashboard.'
      ]
    },
    attack:{
      path:[[FcMultipleDevices,'Many devices'],internet,server],
      payload:'Thousands of requests at once',result:'Request timed out',
      captions:[
        'The payload is an ordinary page request. The attacker makes many devices send it at the same time.',
        'Each request can look ordinary. Together they use up the server’s capacity and delay real customers.'
      ]
    },
    harm:{icon:FcAlarmClock,actor:user,headline:'Service unavailable',
      caption:'Customers wait until their browsers give up. The dashboard is unavailable even though the server is running.'},
    fix:{command:'Filter excess traffic upstream',result:'Dashboard available',stopAt:1,captions:[
      'A filtering service handles the flood before it reaches the application server.',
      'The server has capacity for legitimate requests again. Customers can open the dashboard.'
    ]}
  }
];
