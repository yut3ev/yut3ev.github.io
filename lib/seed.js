import crypto from 'node:crypto';

const id = () => crypto.randomUUID();

export function seed() {
  return {
    settings: {
      siteName: 'yutaev',
      name: 'Muhamed Ashraf',
      title: 'Cyber Security Engineer',
      roles: ['Cyber Security Engineer', 'Bug Hunter', 'Digital Forensics Investigator'],
      tagline: 'I hunt bugs, chase threats and investigate digital crime scenes — one dot at a time.',
      about: `Hey, I'm **Muhamed Ashraf** — a Cyber Security Engineer, Bug Hunter and Digital Forensics Investigator.

I spend my days breaking web applications before the bad guys do, reporting vulnerabilities through bug bounty programs, and digging through disk images, memory dumps and logs to reconstruct what really happened during an incident.

> Every system is a maze. My job is to find every path the ghosts could take.

On this site you'll find my **writeups** (bug bounty, CTF and DFIR), **projects** and **certificates**.

*Edit this text from the admin panel → Profile.*`,
      avatar: '',
      location: 'Egypt',
      email: 'you@example.com',
      resume: '',
      available: true,
      availableText: 'Open for security assessments & bug bounty collaborations',
      seoDescription: 'yutaev — Muhamed Ashraf, Cyber Security Engineer, Bug Hunter & Digital Forensics Investigator. Writeups, projects and certificates.',
      footerText: 'Hack the planet — responsibly.',
      siteUrl: 'https://yut3ev.github.io',
      telemetryUrl: 'https://yutaev-telemetry.yutaev.workers.dev',
      pgpFingerprint: '',
      pgpPublicKey: '',
      securityExpires: '2027-12-30T23:59:59.000Z',
      giscusEnabled: true,
      giscusRepo: 'yut3ev/yut3ev.github.io',
      giscusRepoId: 'R_kgDOWoGy7w',
      giscusCategory: 'General',
      giscusCategoryId: 'DIC_kwDOWoGy784DOxxr',
    },
    socials: [
      { id: id(), platform: 'GitHub', url: 'https://github.com/', icon: 'fa-brands fa-github' },
      { id: id(), platform: 'LinkedIn', url: 'https://linkedin.com/in/', icon: 'fa-brands fa-linkedin-in' },
      { id: id(), platform: 'X / Twitter', url: 'https://x.com/', icon: 'fa-brands fa-x-twitter' },
      { id: id(), platform: 'HackerOne', url: 'https://hackerone.com/', icon: 'fa-solid fa-bug' },
      { id: id(), platform: 'Medium', url: 'https://medium.com/', icon: 'fa-brands fa-medium' },
    ],
    skills: [
      { id: id(), name: 'Web Application Pentesting', category: 'Offensive', level: 90 },
      { id: id(), name: 'Bug Bounty Hunting', category: 'Offensive', level: 88 },
      { id: id(), name: 'API Security', category: 'Offensive', level: 80 },
      { id: id(), name: 'Digital Forensics (Disk / Memory)', category: 'Forensics', level: 85 },
      { id: id(), name: 'Incident Response', category: 'Forensics', level: 78 },
      { id: id(), name: 'Malware Analysis', category: 'Forensics', level: 65 },
      { id: id(), name: 'OSINT', category: 'Forensics', level: 80 },
      { id: id(), name: 'Python & Bash', category: 'Tools', level: 82 },
      { id: id(), name: 'Burp Suite', category: 'Tools', level: 92 },
      { id: id(), name: 'Linux', category: 'Tools', level: 85 },
    ],
    experience: [
      { id: id(), role: 'Cyber Security Engineer', company: 'Your Company', period: '2024 — Present', url: '', description: 'Edit this entry from the admin panel → Experience.' },
      { id: id(), role: 'Bug Bounty Hunter', company: 'HackerOne / Bugcrowd', period: '2022 — Present', url: '', description: 'Hunting vulnerabilities in public and private programs.' },
    ],
    projects: [
      {
        id: id(), title: 'Recon Automation Toolkit', slug: 'recon-automation-toolkit',
        summary: 'Example project — a pipeline that chains subdomain enumeration, probing and screenshotting. Edit or delete it from the admin panel.',
        content: `## Overview\n\nThis is an **example project**. Replace it with your own from the admin panel.\n\n## Features\n\n- Subdomain enumeration (passive + brute force)\n- Live host probing\n- Screenshots & tech fingerprinting\n\n\`\`\`bash\nsubfinder -d target.com -silent | httpx -silent -title -tech-detect\n\`\`\``,
        tags: ['python', 'recon', 'automation'], image: '', github: 'https://github.com/', demo: '',
        date: '2026-01-01', featured: true, published: true,
      },
      {
        id: id(), title: 'DFIR Triage Scripts', slug: 'dfir-triage-scripts',
        summary: 'Example project — collection scripts for fast evidence acquisition on Windows & Linux hosts.',
        content: `## Overview\n\nAnother **example project**. Describe the problem, your approach and the results.`,
        tags: ['dfir', 'powershell', 'forensics'], image: '', github: 'https://github.com/', demo: '',
        date: '2025-10-01', featured: true, published: true,
      },
    ],
    writeups: [
      {
        id: id(), title: 'Bug Bounty Recon Methodology', slug: 'bug-bounty-recon-methodology',
        summary: 'The recon workflow I follow before touching a target: scope, assets, endpoints and the interesting stuff.',
        category: 'Bug Bounty', platform: 'Methodology', difficulty: 'Medium',
        tags: ['recon', 'methodology', 'web'], cover: '', date: '2026-02-10', featured: true, published: true,
        content: `## 1. Read the scope\n\nAlways start with the program policy — what's in scope, what's out, and which vulnerability classes are excluded.\n\n## 2. Asset discovery\n\n\`\`\`bash\nsubfinder -d target.com -all -silent > subs.txt\ncat subs.txt | httpx -silent -status-code -title > live.txt\n\`\`\`\n\n## 3. Endpoint discovery\n\n- Crawl with **katana** / Burp\n- Pull historical URLs (\`waybackurls\`, \`gau\`)\n- Grep JavaScript files for API routes and secrets\n\n## 4. Prioritise\n\n| Signal | Why it matters |\n|---|---|\n| Old / staging hosts | Less hardened |\n| File uploads | RCE / XSS / SSRF |\n| ID parameters | IDOR |\n\n> Recon is not a phase, it's a loop.\n\n*This is a sample writeup — edit or delete it from the admin panel.*`,
      },
      {
        id: id(), title: 'Volatility 3 Cheat Sheet for Memory Forensics', slug: 'volatility-3-cheat-sheet',
        summary: 'The plugins I reach for first when a memory dump lands on my desk.',
        category: 'DFIR', platform: 'Notes', difficulty: 'Easy',
        tags: ['volatility', 'memory', 'forensics'], cover: '', date: '2026-01-20', featured: false, published: true,
        content: `## Identify the image\n\n\`\`\`bash\nvol -f mem.raw windows.info\n\`\`\`\n\n## Processes\n\n\`\`\`bash\nvol -f mem.raw windows.pslist\nvol -f mem.raw windows.pstree\nvol -f mem.raw windows.psscan   # finds hidden / unlinked processes\n\`\`\`\n\n## Network & command lines\n\n\`\`\`bash\nvol -f mem.raw windows.netscan\nvol -f mem.raw windows.cmdline\n\`\`\`\n\n## Injected code\n\n\`\`\`bash\nvol -f mem.raw windows.malfind --dump\n\`\`\`\n\n*Sample writeup — edit it from the admin panel.*`,
      },
      {
        id: id(), title: 'How My CTF Writeups Are Structured', slug: 'how-my-ctf-writeups-are-structured',
        summary: 'Template I use for every CTF challenge: enumeration, foothold, privesc, lessons learned.',
        category: 'CTF', platform: 'HackTheBox', difficulty: 'Easy',
        tags: ['ctf', 'template'], cover: '', date: '2025-12-05', featured: false, published: true,
        content: `## Enumeration\n\n\`\`\`bash\nnmap -sC -sV -oN nmap.txt 10.10.10.10\n\`\`\`\n\n## Foothold\n\nExplain the vulnerability and how you exploited it.\n\n## Privilege escalation\n\nWhat misconfiguration led to root?\n\n## Lessons learned\n\n- ...\n\n*Sample writeup — edit it from the admin panel.*`,
      },
    ],
    certificates: [
      { id: id(), title: 'Your Certificate Here', issuer: 'Edit me in /admin → Certificates', date: '2025-06-01', credentialId: '', url: '', image: '' },
      { id: id(), title: 'Another Certificate', issuer: 'Issuer name', date: '2024-11-01', credentialId: '', url: '', image: '' },
    ],
    hof: [
      { id: id(), company: 'Example Corp', title: 'Stored XSS to Account Takeover', cve: 'CVE-2026-0001', severity: 'High', bounty: 'Hall of Fame', date: '2026-02-01', url: '', logo: '', notes: 'Sample entry — edit or delete from /admin → Hall of Fame.' },
      { id: id(), company: 'Bug Bounty Program', title: 'IDOR in User Export Endpoint', cve: '', severity: 'Medium', bounty: 'Bounty Awarded', date: '2025-11-15', url: '', logo: '', notes: 'Sample entry — edit or delete from /admin → Hall of Fame.' },
    ],
    platforms: [
      { id: id(), name: 'HackerOne', handle: '@yut3ev', rank: 'Bug Hunter', stats: 'Edit your Signal / Impact / Reports in /admin → Platforms', url: 'https://hackerone.com/', color: '#3dff7a', icon: 'fa-solid fa-bug' },
      { id: id(), name: 'TryHackMe', handle: '@yut3ev', rank: 'Top Player', stats: 'Edit your Rank / Rooms / Badges in /admin → Platforms', url: 'https://tryhackme.com/', color: '#ff0000', icon: 'fa-solid fa-flag' },
      { id: id(), name: 'HackTheBox', handle: '@yut3ev', rank: 'Hacker', stats: 'Edit your Rank / Owns in /admin → Platforms', url: 'https://app.hackthebox.com/', color: '#9fef00', icon: 'fa-solid fa-cube' },
    ],
  };
}
