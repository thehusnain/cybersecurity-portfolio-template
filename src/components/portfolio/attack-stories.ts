import type {IconType} from 'react-icons';
import {FcComments,FcDocument,FcFeedback,FcGlobe,FcMultipleDevices,FcKey,FcSettings,FcFilingCabinet,FcSms} from 'react-icons/fc';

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
  harm:{headline:string;caption:string};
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

// Code fragments are display text. The animation never evaluates input.
export const sqlCondition='OR 1=1';
export const stories:Story[]=[
  {name:'XSS',title:'Cross-site scripting',icon:FcComments,source:'Cross_Site_Scripting_Prevention',
    normal:{
      path:[['pc','Author'],server,browser],
      action:'Post a project update',input:'“Report ready”',command:'POST /comments · text=Report ready',result:'Report ready',
      captions:[
        'An employee posts a comment on a shared project page.',
        'The server saves the comment. When a colleague opens the page, the browser displays the text.'
      ]
    },
    attack:{
      path:[attacker,server,browser],
      payload:'<script>alert(1)</script>',result:'Browser alert: 1',
      captions:[
        'The attacker posts a script as a comment. The alert function asks the browser to display the number 1.',
        'The site inserts the comment into the page as code. The next visitor’s browser runs the script.'
      ]
    },
    harm:{headline:'The browser shows an unexpected alert',
      caption:'The number 1 is harmless. The alert shows that someone else’s code ran on a page the visitor trusts.'},
    fix:{command:'Render comment as text',result:'Script stays inactive',captions:[
      'The application encodes the comment so the browser treats it as text.',
      'The visitor can read the comment. The browser runs no script from it.'
    ]}
  },
  {name:'SQLi',title:'SQL injection',icon:FcKey,source:'SQL_Injection_Prevention',
    normal:{
      path:[['pc','Login page'],server,database],
      action:'Enter a username and password',input:'alex',command:'POST /login · username=alex · password=••••',result:'Signed in as Alex',
      captions:[
        'Alex types a username and password, then selects Sign in.',
        'The server looks up Alex’s account and checks the password. Both match, so Alex signs in.'
      ]
    },
    attack:{
      path:[attacker,server,database],
      payload:'POST /login · SQL fragment: '+sqlCondition,result:'Access granted by mistake',
      captions:[
        'The attacker sends a login request containing a SQL condition. One always equals one, so this comparison is always true.',
        'The server mixes input into its query. In this example, the extra OR condition makes the check pass with the wrong password.'
      ]
    },
    harm:{headline:'An account opens without the right password',
      caption:'The attacker can now see private information in someone else’s account.'},
    fix:{command:'POST /login · username sent as text',result:'Sign-in denied',captions:[
      'The server now uses a parameterized query. It keeps the database command separate from the text in the form.',
      'The database treats the entire username as text. No account matches, so the attacker stays signed out.'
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
      payload:'https://payroll.example.invalid/login',result:'Password exposed',
      captions:[
        'An attacker copies the payroll email and replaces the link. The new link leads to a fake portal.',
        'The employee follows the link and enters a password. The fake page sends it to the attacker.'
      ]
    },
    harm:{headline:'Account access at risk',
      caption:'The attacker now knows the employee’s password and may try to access the real account.'},
    fix:{command:'Verify through saved portal',result:'Suspicious email reported',stopAt:2,captions:[
      'The employee checks the saved payroll portal directly and reports the suspicious email to IT.',
      'The employee avoids the fake page. The attacker receives no password.'
    ]}
  },
  {name:'CSRF',title:'Cross-site request forgery',icon:FcSettings,source:'Cross-Site_Request_Forgery_Prevention',
    normal:{
      path:[[FcSettings,'Settings'],browser,server],
      action:'Enable email alerts',input:'Alerts on · user approved',command:'POST /settings · alerts=on',result:'Alerts enabled',
      captions:[
        'A signed-in user turns on email alerts and selects Save.',
        'The browser sends the setting and a login cookie. The cookie tells the server which account is signed in.'
      ]
    },
    attack:{
      path:[[FcGlobe,'External site'],browser,server],
      payload:'POST /settings · alerts=off',result:'Alerts disabled',
      captions:[
        'The user opens an external page. It triggers a request to turn off alerts without the user’s approval.',
        'Here the browser includes the login cookie. The server accepts the request without checking its origin.'
      ]
    },
    harm:{headline:'Account settings changed',
      caption:'The user stops receiving email alerts even though they never changed the setting.'},
    fix:{command:'Check CSRF token → missing',result:'Request rejected',stopAt:2,captions:[
      'The server now requires a CSRF token, a secret value supplied by the application’s own form.',
      'The external page cannot supply the token. The server rejects the change and keeps alerts enabled.'
    ]}
  },
  {name:'IDOR',title:'Insecure direct object reference',icon:FcDocument,source:'Insecure_Direct_Object_Reference_Prevention',
    normal:{
      path:[user,server,files],
      action:'Open an assigned report',input:'Report 41 · assigned',command:'GET /reports/41',result:'Report 41 opened',
      captions:[
        'An analyst opens report 41, a file assigned to their account.',
        'The server retrieves the file and sends it to the analyst.'
      ]
    },
    attack:{
      path:[attacker,server,files],
      payload:'GET /reports/42',result:'Report 42 disclosed',
      captions:[
        'The attacker requests a different report. The payload is a valid file number that belongs to another team.',
        'The server confirms the attacker is signed in but never checks permission to read report 42.'
      ]
    },
    harm:{headline:'Unauthorized file access',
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
      payload:'GET /dashboard × 10,000',result:'Request timed out',
      captions:[
        'The payload is an ordinary page request. The attacker makes many devices send it at the same time.',
        'Each request can look ordinary. Together they use up the server’s capacity and delay real customers.'
      ]
    },
    harm:{headline:'Service unavailable',
      caption:'Customers wait until their browsers give up. The dashboard is unavailable even though the server is running.'},
    fix:{command:'Filter excess traffic upstream',result:'Dashboard available',stopAt:1,captions:[
      'A filtering service handles the flood before it reaches the application server.',
      'The server has capacity for legitimate requests again. Customers can open the dashboard.'
    ]}
  }
];
