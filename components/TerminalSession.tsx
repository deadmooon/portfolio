'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { profile, profileTr, experience, experienceTr, projects, projectsTr, skills, skillsTr, certifications, certificationsTr, lsOutput, lsOutputAll, helpText, helpTextTr } from '@/lib/content'
// ponytail: certifications used in cat certs.txt command output below

const HANDLE = 'guest@ayberk:~$'

type OutputLine = { id: string; content: React.ReactNode }



// ─── Shared primitives ────────────────────────────────────────

const Sep = () => <div style={{ color: 'var(--text-dim)' }}>{'─'.repeat(48)}</div>

const Dim = ({ children }: { children: React.ReactNode }) => (
  <span style={{ color: 'var(--text-dim)' }}>{children}</span>
)
const Muted = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <span style={{ color: 'var(--text-muted)', ...style }}>{children}</span>
)
const Green = ({ children }: { children: React.ReactNode }) => (
  <span style={{ color: 'var(--prompt)' }}>{children}</span>
)

// ─── Tab completion data ───────────────────────────────────────

const ALL_COMMANDS = [
  'ask','cat','cd','clear','cowsay','curl','date','echo','exit','fortune',
  'hack','help','history','ls','logout','make','man','nano','neofetch',
  'open','ping','poweroff','pwd','reboot','shutdown','sl','ssh','sudo',
  'su','tree','uptime','vim','whoami','emacs',
]

const CAT_COMPLETIONS = [
  'about.txt','skills.txt','certs.txt','contact.txt',
  'experience/README.md','experience/hosting-comtr.txt','experience/zylicon.txt','experience/estu-it.txt','experience/bilisim.txt',
  'projects/careershipai/README.md','projects/bug-bounty/README.md',
  'downloads/README.txt',
]

const LS_COMPLETIONS  = ['experience/','projects/','downloads/','logs/','writeups/']
const OPEN_COMPLETIONS = ['github','linkedin','careershipai','hackerone','cv']

const FORTUNES = [
  'Every system has a bug. Your job is to find it first.',
  'Security is a process, not a product. — Bruce Schneier',
  'The quieter you become, the more you can hear.',
  'Hack the planet. But ethically.',
  'In code we trust. In production we pray.',
  'There are only two hard things in CS: cache invalidation and naming things.',
  'The best time to patch was yesterday. The second best time is now.',
  'nmap -sV --script vuln ayberkayd.in → no open ports. try again.',
]

// ─── Command handler ───────────────────────────────────────────

interface RunCtx {
  history?: string[]
  sessionStart?: number
  rawInput?: string
  lang?: 'en' | 'tr'
}

const MAN_PAGES: Record<string, { synopsis: string; desc: string }> = {
  ls:       { synopsis: 'ls [path]',       desc: 'List files and directories in the given path (default: /home/guest).' },
  cat:      { synopsis: 'cat <path>',      desc: 'Print the contents of a file to the terminal.' },
  whoami:   { synopsis: 'whoami',          desc: 'Show info about the current user and start a guided CV walkthrough.' },
  pwd:      { synopsis: 'pwd',             desc: 'Print the current working directory.' },
  tree:     { synopsis: 'tree',            desc: 'Display the full directory tree rooted at /home/guest.' },
  history:  { synopsis: 'history',         desc: 'List all commands entered in this session, oldest first.' },
  uptime:   { synopsis: 'uptime',          desc: 'Show how long the current terminal session has been running.' },
  date:     { synopsis: 'date',            desc: 'Print the current local date and time.' },
  echo:     { synopsis: 'echo <text>',     desc: 'Write text to the terminal.' },
  open:     { synopsis: 'open <url>',      desc: 'Open a URL in a new browser tab.' },
  clear:    { synopsis: 'clear',           desc: 'Clear all output from the terminal.' },
  help:     { synopsis: 'help',            desc: 'List available commands.' },
  man:      { synopsis: 'man <command>',   desc: 'Display the manual page for a command.' },
  neofetch: { synopsis: 'neofetch',        desc: 'Display system information and an ASCII logo.' },
  ask:      { synopsis: 'ask <question>',  desc: 'Ask a natural-language question about the portfolio owner.' },
  ping:     { synopsis: 'ping <host>',     desc: 'Send ICMP packets to a host and report round-trip time.' },
  hack:     { synopsis: 'hack <target>',   desc: 'Attempt unauthorized access. Results vary.' },
}

function runCommand(raw: string, onGlitch: () => void, ctx: RunCtx = {}): React.ReactNode {
  const parts = raw.trim().split(/\s+/)
  const cmd   = parts[0].toLowerCase()
  const args  = parts.slice(1).map(a => a.toLowerCase())
  const arg   = args.join(' ')
  const rawArg = raw.trim().split(/\s+/).slice(1).join(' ')

  const tr  = ctx.lang === 'tr'
  const p   = tr ? profileTr       : profile
  const exp = tr ? experienceTr    : experience
  const prs = tr ? projectsTr      : projects
  const sk  = tr ? skillsTr        : skills
  const crt = tr ? certificationsTr: certifications

  switch (cmd) {
    case 'lang': {
      if (arg === 'tr' || arg === 'en') {
        return null // handled in component
      }
      return (
        <div className="space-y-0.5">
          <Muted>Usage: lang tr  <Dim>— Türkçe</Dim></Muted>
          <Muted>       lang en  <Dim>— English</Dim></Muted>
        </div>
      )
    }

    case 'whoami':
      return (
        <div className="space-y-1">
          <Sep />
          <div className="pl-2 space-y-0.5">
            <div style={{ fontSize: '1.05em', fontWeight: 700 }}>{p.name}</div>
            <div><Muted>{p.role}</Muted></div>
            <div><Muted>{p.university} · {tr ? 'Mezuniyet 2026' : 'Class of 2026'}</Muted></div>
            <div className="flex gap-6 flex-wrap pt-1">
              <a href={`mailto:${p.email}`} className="hover:underline"><Green>{p.email}</Green></a>
              <a href={`https://${p.linkedin}`} target="_blank" rel="noreferrer" className="hover:underline"><Green>{p.linkedin}</Green></a>
            </div>
          </div>
          <Sep />
        </div>
      )

    case 'ls': {
      const flags   = args.filter(a => a.startsWith('-'))
      const pathArg = args.find(a => !a.startsWith('-')) ?? ''
      const showAll = flags.some(f => f.includes('a'))

      if (!pathArg || pathArg === '.' || pathArg === '~')
        return <div style={{ color: 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>{showAll ? lsOutputAll : lsOutput}</div>
      if (pathArg === 'experience/' || pathArg === 'experience')
        return <Muted>{exp.map(e => e.id + '.txt').join('   ')}</Muted>
      if (pathArg === 'projects/' || pathArg === 'projects')
        return <Muted>{prs.map(p => p.id + '/').join('   ')}</Muted>
      if (pathArg === 'downloads/' || pathArg === 'downloads')
        return <Muted>ayberk_cv.pdf   README.txt</Muted>
      if (pathArg === 'logs/' || pathArg === 'logs')
        return <Muted>access.log   session.log</Muted>
      if (pathArg === 'writeups/' || pathArg === 'writeups')
        return <div style={{ color: 'var(--error)' }}>ls: writeups/: Permission denied</div>
      if (pathArg.startsWith('.'))
        return <div style={{ color: 'var(--error)' }}>ls: {pathArg}: Permission denied</div>
      return <div style={{ color: 'var(--error)' }}>ls: {pathArg}: No such file or directory</div>
    }

    case 'cat': {
      if (!arg) return <Muted>Usage: cat &lt;path&gt;</Muted>

      if (arg === '/etc/passwd')
        return (
          <pre style={{ color: 'var(--text-muted)', fontSize: '0.85em' }}>{`root:x:0:0:root:/root:/bin/bash
ayberk:x:1000:1000:Ayberk Aydin:/home/ayberk:/bin/zsh
guest:x:1001:1001:Guest:/home/guest:/bin/ayberksh`}</pre>
        )

      if (arg.startsWith('/etc/') || arg.startsWith('/proc/') || arg.startsWith('/sys/') || arg.startsWith('/root/') || arg.startsWith('/var/'))
        return <div style={{ color: 'var(--error)' }}>cat: {arg}: Permission denied</div>

      if (/^\.(env|config|git|ssh)|^logs\//.test(arg))
        return <div style={{ color: 'var(--error)' }}>cat: {arg}: Permission denied</div>

      if (arg.startsWith('writeups/'))
        return <div style={{ color: 'var(--error)' }}>cat: {arg}: Permission denied</div>

      if (arg === 'downloads/ayberk_cv.pdf')
        return (
          <div className="space-y-0.5">
            <Muted>Binary file — PDF · cannot display in terminal.</Muted>
            <Muted>Download at: <Green><a href="https://ayberkayd.in/cv" target="_blank" rel="noreferrer" className="hover:underline">ayberkayd.in/cv</a></Green></Muted>
          </div>
        )

      if (arg === 'downloads/readme.txt' || arg === 'downloads/readme')
        return <Muted>CV and assets available at ayberkayd.in.</Muted>

      if (arg === 'about.txt' || arg === 'about')
        return (
          <div className="space-y-1">
            <Sep />
            <div className="pl-2 py-1 space-y-0.5">
              <div style={{ fontWeight: 700 }}>{p.name}</div>
              <div><Muted>{p.role}</Muted></div>
              <div><Muted>{p.university} · {p.degree} · {p.period}</Muted></div>
            </div>
            <Sep />
          </div>
        )

      if (arg === 'experience/readme.md' || arg === 'experience.txt') {
        return (
          <div className="space-y-1">
            <Sep />
            {exp.map((e) => (
              <div key={e.id} className="pl-2 py-2 space-y-0.5">
                <div className="flex justify-between flex-wrap gap-2">
                  <span style={{ fontWeight: 600 }}>{e.company}</span>
                  <Muted>{e.period}</Muted>
                </div>
                <div><Green>{e.role}</Green> <Dim>· {e.location}</Dim></div>
                {e.bullets.map((b, i) => (
                  <div key={i}><Dim>  › </Dim><Muted>{b}</Muted></div>
                ))}
              </div>
            ))}
            <Sep />
          </div>
        )
      }

      if (arg.startsWith('projects/') || arg.startsWith('experience/')) {
        const projId = arg.replace('projects/', '').replace('/readme.md', '').replace('.txt', '')
        const proj = prs.find(p => p.id === projId)
        if (proj) return (
          <div className="space-y-1">
            <Sep />
            <div className="pl-2 py-2 space-y-1">
              <div className="flex justify-between flex-wrap gap-2">
                <span style={{ fontWeight: 700 }}>{proj.name}</span>
                <Muted>{proj.tagline}</Muted>
              </div>
              {proj.url && (
                <a href={`https://${proj.url}`} target="_blank" rel="noreferrer" className="hover:underline">
                  <Green>↗ {proj.url}</Green>
                </a>
              )}
              <div className="flex flex-wrap gap-1.5 py-0.5">
                {proj.stack.map(s => (
                  <span key={s} className="text-xs px-1.5 py-0.5 rounded"
                    style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                    {s}
                  </span>
                ))}
              </div>
              {proj.bullets.map((b, i) => (
                <div key={i}><Dim>  › </Dim><Muted>{b}</Muted></div>
              ))}
            </div>
            <Sep />
          </div>
        )
        const expId = arg.replace('experience/', '').replace('.txt', '')
        const expEntry = exp.find(e => e.id === expId)
        if (expEntry) return (
          <div className="space-y-1">
            <Sep />
            <div className="pl-2 py-2 space-y-0.5">
              <div className="flex justify-between flex-wrap gap-2">
                <span style={{ fontWeight: 600 }}>{expEntry.company}</span>
                <Muted>{expEntry.period}</Muted>
              </div>
              <div><Green>{expEntry.role}</Green> <Dim>· {expEntry.location}</Dim></div>
              {expEntry.bullets.map((b, i) => (
                <div key={i}><Dim>  › </Dim><Muted>{b}</Muted></div>
              ))}
            </div>
            <Sep />
          </div>
        )
        return <div style={{ color: 'var(--error)' }}>cat: {arg}: No such file or directory</div>
      }

      if (arg === 'skills.txt' || arg === 'skills')
        return (
          <div className="space-y-1">
            <Sep />
            <div className="pl-2 py-1 space-y-1">
              {Object.entries(sk).map(([k, v]) => (
                <div key={k} className="flex gap-4 flex-wrap">
                  <span className="w-24 shrink-0 uppercase text-xs"><Dim>{k}</Dim></span>
                  <Muted>{v.join(' · ')}</Muted>
                </div>
              ))}
            </div>
            <Sep />
          </div>
        )

      if (arg === 'certs.txt' || arg === 'certs')
        return (
          <div className="space-y-1">
            <Sep />
            <div className="pl-2 py-1 space-y-0.5">
              {crt.map((c, i) => (
                <div key={i}><Green>{c.name}</Green> <Muted>— {c.detail}</Muted></div>
              ))}
            </div>
            <Sep />
          </div>
        )

      if (arg === 'contact.txt' || arg === 'contact')
        return (
          <div className="space-y-1">
            <Sep />
            <div className="pl-2 py-1 space-y-0.5">
              <div><Dim>email     </Dim><a href={`mailto:${p.email}`} className="hover:underline"><Green>{p.email}</Green></a></div>
              <div><Dim>form      </Dim><a href="https://ayberkaydin.com.tr#contact" target="_blank" rel="noreferrer" className="hover:underline"><Green>ayberkaydin.com.tr</Green></a> <Dim>— drop me a message</Dim></div>
              <div><Dim>linkedin  </Dim><a href={`https://${p.linkedin}`} target="_blank" rel="noreferrer" className="hover:underline"><Green>{p.linkedin}</Green></a></div>
              <div><Dim>domain    </Dim>ayberkayd.in</div>
            </div>
            <Sep />
          </div>
        )

      return <div style={{ color: 'var(--error)' }}>cat: {arg}: No such file or directory</div>
    }

    case 'cd':
      return <Muted>(filesystem is read-only in this shell)</Muted>

    case 'open': {
      const ALIASES: Record<string, string> = {
        github:       'github.com/deadmooon',
        linkedin:     'linkedin.com/in/ayberk-aydin',
        careershipai: 'careershipai.com',
        hackerone:    'hackerone.com/deadmooon',
        cv:           'ayberkayd.in/cv',
      }
      const target = ALIASES[arg] ?? arg
      if (!target) return (
        <div className="space-y-0.5">
          <Muted>Usage: open &lt;url or alias&gt;</Muted>
          <Muted>Aliases: <Green>{Object.keys(ALIASES).join('  ')}</Green></Muted>
        </div>
      )
      const full = target.startsWith('http') ? target : `https://${target}`
      window.open(full, '_blank', 'noreferrer')
      return <Muted>opening <Green>{target}</Green>…</Muted>
    }

    case 'ssh': {
      if (!arg || arg.includes('ayberk') || arg.includes('ayberkayd.in')) {
        return (
          <div className="space-y-0.5">
            <Muted>ssh: already connected as <Green>guest@ayberk</Green></Muted>
            <Muted>no need to tunnel — you&apos;re already in.</Muted>
          </div>
        )
      }
      return <div style={{ color: 'var(--error)' }}>ssh: connect to host {arg} port 22: Connection refused</div>
    }

    case 'curl': {
      if (!arg || arg.includes('ayberkayd.in') || arg === 'localhost') {
        return (
          <pre style={{ color: 'var(--text-muted)', fontSize: '0.82em', lineHeight: 1.5 }}>{`
  ╔══════════════════════════════════════╗
  ║  AYBERK_OS v2026.07.04              ║
  ║  > _                                ║
  ║                                     ║
  ║  Ayberk Aydın                       ║
  ║  Computer Engineer                  ║
  ║  Security Researcher · Builder      ║
  ║                                     ║
  ║  ayberkayd.in          [200 OK]     ║
  ╚══════════════════════════════════════╝`}</pre>
        )
      }
      return (
        <div className="space-y-0.5">
          <Muted>curl: connecting to <Green>{arg}</Green>…</Muted>
          <Muted>HTTP/2 200  time: {18 + Math.floor(Math.random() * 40)}ms</Muted>
        </div>
      )
    }

    case 'sl':
      return (
        <pre style={{ color: 'var(--text-muted)', fontSize: '0.78em', lineHeight: 1.4 }}>{`
      ====        ________                _________
  _D _|  |_______/        \\__I_I_____===__|_______|
   |(_)---  |   H\\________/ |   |        =|___ ___|
   /     |  |   H  |  |     |   |         ||_| |_||
  |      |  |   H  |__--------------------| [___] |
  |_______|___H__/__|_____/[][]~\\_________|       |
  /    |   |-----------I_____I []   []   D|=======|
 /  =| o |=-O=====O=====O=====O\\ ____Y__|_|_______|
/   -|___|=  ||    ||    ||    |___/~\\___/
                                         choo choo 🚂`}</pre>
      )

    case 'fortune':
      return <Muted style={{ fontStyle: 'italic' }}>{FORTUNES[Math.floor(Math.random() * FORTUNES.length)]}</Muted>

    case 'cowsay': {
      const text = rawArg || 'moo'
      const bar = '_'.repeat(text.length + 2)
      return (
        <pre style={{ color: 'var(--text-muted)', fontSize: '0.88em', lineHeight: 1.5 }}>{` ${bar}
< ${text} >
 ${'-'.repeat(text.length + 2)}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||`}</pre>
      )
    }

    case 'sudo': {
      onGlitch()
      if (arg.startsWith('rm')) {
        return (
          <div className="space-y-0.5">
            <div style={{ color: 'var(--error)' }}>Permission denied.</div>
            <Muted>System integrity is protected. Nice try.</Muted>
          </div>
        )
      }
      return (
        <div>
          <div style={{ color: 'var(--error)' }}>sudo: Permission denied</div>
          <Muted>nice try though.</Muted>
        </div>
      )
    }

    case 'su':
    case 'root':
      onGlitch()
      return (
        <div>
          <div style={{ color: 'var(--error)' }}>{cmd}: Permission denied</div>
          <Muted>nice try though.</Muted>
        </div>
      )

    case 'hack': {
      const knownTargets = ['nasa', 'cia', 'nsa', 'pentagon', 'fbi', 'mit', 'google', 'apple', 'microsoft', 'fbi']
      if (knownTargets.some(t => arg.includes(t))) {
        return (
          <div className="space-y-0.5">
            <div style={{ color: 'var(--error)' }}>ACCESS DENIED</div>
            <Muted>Nice try :)</Muted>
          </div>
        )
      }
      return (
        <div>
          <Green>initiating hack sequence...</Green>
          <div><Muted>jk. that&apos;s not how any of this works.</Muted></div>
        </div>
      )
    }

    case 'shutdown':
    case 'reboot':
    case 'poweroff':
    case 'halt':
      return (
        <div className="space-y-0.5">
          <Dim>── Shutdown request received ──</Dim>
          <div style={{ color: 'var(--error)' }}>Blocked: Active visitor session detected.</div>
          <Muted>Cannot shut down while guests are connected.</Muted>
        </div>
      )

    case 'make':
      if (arg === 'coffee') {
        return (
          <div className="space-y-0.5">
            <div style={{ color: 'var(--error)' }}>Error: coffee module not installed</div>
            <Muted>Try: brew install coffee <Dim>(requires a kitchen)</Dim></Muted>
          </div>
        )
      }
      return <div style={{ color: 'var(--error)' }}>make: {arg || '???'}: No rule to make target</div>

    case 'vim':
    case 'nano':
    case 'emacs':
      return <Muted>{cmd}: not found — this terminal runs on vibes, not editors.</Muted>

    case 'exit':
    case 'logout':
      return (
        <div className="space-y-0.5">
          <Muted>Logout blocked: guest sessions cannot be closed from the client.</Muted>
          <Muted>Type <Green>help</Green> to see available commands.</Muted>
        </div>
      )

    case 'ping': {
      if (!arg) return <Muted>Usage: ping &lt;host&gt;</Muted>
      return (
        <div className="space-y-0.5">
          <Muted>PING {arg}: 56 data bytes</Muted>
          <Muted>64 bytes from {arg}: icmp_seq=0 ttl=64 time={18 + Math.floor(Math.random() * 25)}.{Math.floor(Math.random() * 9)} ms</Muted>
          <Muted>64 bytes from {arg}: icmp_seq=1 ttl=64 time={18 + Math.floor(Math.random() * 25)}.{Math.floor(Math.random() * 9)} ms</Muted>
          <Dim>--- {arg} ping statistics ---</Dim>
          <Muted>2 packets transmitted, 2 received, 0% packet loss</Muted>
        </div>
      )
    }

    case 'ask': {
      if (!arg) {
        return (
          <div className="space-y-0.5">
            <Muted>Usage: ask &lt;question&gt;</Muted>
            <Muted>Example: <Green>ask about projects</Green></Muted>
          </div>
        )
      }
      const q = arg.toLowerCase()

      if (/project|built|made|created|ship/.test(q)) {
        return (
          <div className="space-y-2 pl-2">
            <Green>{tr ? 'Projeler' : 'Projects'}</Green>
            {prs.map(pr => (
              <div key={pr.id} className="space-y-0.5">
                <div style={{ fontWeight: 600 }}>{pr.name} <Dim>— {pr.tagline}</Dim></div>
                <Muted>{pr.bullets[0]}</Muted>
                {pr.url && <div><Green>↗ {pr.url}</Green></div>}
              </div>
            ))}
          </div>
        )
      }

      if (/experience|work|job|intern|compan|employ|deneyim|staj|çalış/.test(q)) {
        return (
          <div className="space-y-2 pl-2">
            <Green>{tr ? 'Deneyim' : 'Experience'}</Green>
            {exp.map(e => (
              <div key={e.id} className="space-y-0.5">
                <div style={{ fontWeight: 600 }}>{e.company}</div>
                <Muted>{e.role} · {e.period}</Muted>
              </div>
            ))}
          </div>
        )
      }

      if (/skill|tech|stack|language|tool|use|yetenek|teknoloji/.test(q)) {
        return (
          <div className="pl-2 space-y-1">
            <Green>{tr ? 'Yetenekler' : 'Skills'}</Green>
            {Object.entries(sk).map(([k, v]) => (
              <div key={k} className="flex gap-4 flex-wrap">
                <span className="w-24 shrink-0 uppercase text-xs"><Dim>{k}</Dim></span>
                <Muted>{v.join(' · ')}</Muted>
              </div>
            ))}
          </div>
        )
      }

      if (/contact|email|reach|hire|linkedin|iletişim/.test(q)) {
        return (
          <div className="pl-2 space-y-0.5">
            <Green>{tr ? 'İletişim' : 'Contact'}</Green>
            <div><Dim>email     </Dim><a href={`mailto:${p.email}`} className="hover:underline"><Green>{p.email}</Green></a></div>
            <div><Dim>form      </Dim><a href="https://ayberkaydin.com.tr#contact" target="_blank" rel="noreferrer" className="hover:underline"><Green>ayberkaydin.com.tr</Green></a></div>
            <div><Dim>linkedin  </Dim><a href={`https://${p.linkedin}`} target="_blank" rel="noreferrer" className="hover:underline"><Green>{p.linkedin}</Green></a></div>
          </div>
        )
      }

      if (/who|about|yourself|you are|identity|kimsin|hakkında/.test(q)) {
        return (
          <div className="pl-2 space-y-1">
            <div style={{ fontWeight: 600 }}>{p.name}</div>
            <Muted>{p.role}</Muted>
            <Muted>{p.university} · {tr ? 'Mezuniyet 2026' : 'Class of 2026'}</Muted>
            <div className="pt-1"><Muted>{tr ? 'Rehberli CV turu için ' : 'Type '}<Green>whoami</Green>{tr ? ' yaz.' : ' for a guided CV walkthrough.'}</Muted></div>
          </div>
        )
      }

      return (
        <div className="pl-2 space-y-1">
          <Muted>{tr ? 'Ne demek istediğinden emin değilim. Dene:' : 'Hmm, not sure what you mean. Try:'}</Muted>
          <Muted>{tr
            ? <><Green>ask projeler</Green> · <Green>ask yetenekler</Green> · <Green>ask deneyim</Green> · <Green>ask iletişim</Green></>
            : <><Green>ask about projects</Green> · <Green>ask skills</Green> · <Green>ask experience</Green> · <Green>ask contact</Green></>
          }</Muted>
        </div>
      )
    }

    case 'pwd':
      return <Muted>/home/guest</Muted>

    case 'tree':
      return (
        <pre style={{ color: 'var(--text-muted)', lineHeight: 1.7, fontSize: '0.9em' }}>{`/home/guest
├── about.txt
├── skills.txt
├── certs.txt
├── contact.txt
├── experience/
│   ├── README.md
│   ├── bilisim.txt
│   └── estu-it.txt
├── projects/
│   ├── careershipai/
│   │   └── README.md
│   └── bug-bounty/
│       └── [CLASSIFIED]
├── downloads/
│   └── ayberk_cv.pdf
└── logs/
    ├── access.log [protected]
    └── session.log [protected]`}</pre>
      )

    case 'history': {
      const hist = ctx.history ?? []
      if (hist.length === 0) return <Muted>No commands in history.</Muted>
      const listed = [...hist].reverse()
      return (
        <div className="space-y-0.5">
          {listed.map((h, i) => (
            <div key={i} className="flex gap-4">
              <Dim>{String(i + 1).padStart(3, ' ')}</Dim>
              <Muted>{h}</Muted>
            </div>
          ))}
        </div>
      )
    }

    case 'uptime': {
      const elapsed = ctx.sessionStart ? Math.floor((Date.now() - ctx.sessionStart) / 1000) : 0
      const pad = (n: number) => String(n).padStart(2, '0')
      const hh = Math.floor(elapsed / 3600)
      const mm = Math.floor((elapsed % 3600) / 60)
      const ss = elapsed % 60
      return (
        <div className="space-y-0.5">
          <Muted>Session uptime: <Green>{pad(hh)}:{pad(mm)}:{pad(ss)}</Green></Muted>
          <Muted>Terminal session active at <Green>guest@ayberk</Green></Muted>
        </div>
      )
    }

    case 'date': {
      const now = new Date()
      return (
        <Muted>{now.toLocaleString('en-US', {
          weekday: 'long', year: 'numeric', month: 'long',
          day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
        })}</Muted>
      )
    }

    case 'echo':
      return rawArg ? <Muted>{rawArg}</Muted> : null

    case 'man': {
      if (!arg) return (
        <div className="space-y-0.5">
          <Muted>Usage: man &lt;command&gt;</Muted>
          <Muted>Try: <Green>man ls</Green> · <Green>man cat</Green> · <Green>man whoami</Green></Muted>
        </div>
      )
      const page = MAN_PAGES[arg]
      if (!page) return <div style={{ color: 'var(--error)' }}>man: no entry for {arg}</div>
      return (
        <div className="space-y-2 pl-2">
          <div><Dim>NAME</Dim></div>
          <div className="pl-4"><Green>{arg}</Green> — {page.desc}</div>
          <div><Dim>SYNOPSIS</Dim></div>
          <div className="pl-4"><Muted>{page.synopsis}</Muted></div>
        </div>
      )
    }

    case 'neofetch': {
      const elapsed = ctx.sessionStart ? Math.floor((Date.now() - ctx.sessionStart) / 1000) : 0
      const pad = (n: number) => String(n).padStart(2, '0')
      const hh = Math.floor(elapsed / 3600)
      const mm = Math.floor((elapsed % 3600) / 60)
      const ss = elapsed % 60
      const info: [string, React.ReactNode][] = [
        [tr ? 'İS'        : 'OS',     <><Green key="os">AYBERK_OS</Green> v2026.07.04</>],
        [tr ? 'Host'      : 'Host',   'ayberkayd.in'],
        [tr ? 'Kabuk'     : 'Shell',  'ayberksh 2.0'],
        [tr ? 'Çekirdek'  : 'Kernel', 'next.js 16.2.10'],
        [tr ? 'Süre'      : 'Uptime', `${pad(hh)}:${pad(mm)}:${pad(ss)}`],
        [tr ? 'Teknoloji' : 'Tech',   'Next.js · TypeScript · Tailwind'],
        [tr ? 'Tema'      : 'Theme',  'Hack Green / Terminal Black'],
      ]
      const logo = `  ┌─────────────────┐
  │  > _            │
  │                 │
  │   AYBERK_OS     │
  └─────────────────┘`
      return (
        <div className="flex gap-8">
          <pre style={{ color: 'var(--prompt)', flexShrink: 0, lineHeight: 1.7 }}>{logo}</pre>
          <div className="space-y-0.5 pt-1">
            <div><Green>guest</Green><Dim>@</Dim><Green>ayberk</Green></div>
            <Sep />
            {info.map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <span style={{ color: 'var(--prompt)', fontWeight: 600, width: '4rem', flexShrink: 0 }}>{k}</span>
                <Muted>{v}</Muted>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'clear':
      return null

    case 'help':
      return <div style={{ color: 'var(--text-muted)', whiteSpace: 'pre', fontFamily: 'inherit', fontSize: 'inherit', lineHeight: 'inherit' }}>{tr ? helpTextTr : helpText}</div>

    case '':
      return null

    default:
      return (
        <div>
          <span style={{ color: 'var(--error)' }}>command not found: {cmd}</span>
          <Muted> — try &apos;help&apos;</Muted>
        </div>
      )
  }
}

// ─── Main component ────────────────────────────────────────────

interface Props {
  onGlitch: () => void
  externalCmd?: string | null
  onExternalCmdConsumed?: () => void
  onScroll?: () => void
}

const WHOAMI_SEQUENCE = [
  'cat experience/README.md',
  'cat projects/careershipai/README.md',
  'cat skills.txt',
  'cat certs.txt',
  'cat contact.txt',
]

export default function TerminalSession({ onGlitch, externalCmd, onExternalCmdConsumed, onScroll }: Props) {
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const [outputs, setOutputs] = useState<OutputLine[]>([])
  const [sequencing, setSequencing] = useState(false)
  const [seqTyping, setSeqTyping] = useState('')
  const [lang, setLang] = useState<'en' | 'tr'>('en')
  const inputRef = useRef<HTMLInputElement>(null)
  const sessionStartRef = useRef(Date.now())

  useEffect(() => { inputRef.current?.focus() }, [])

  useEffect(() => {
    if (!externalCmd) return
    fetch(`/cmd?c=${encodeURIComponent(externalCmd.slice(0, 100))}`).catch(() => {})
    const id = `ext-${Date.now()}`
    const output = runCommand(externalCmd, onGlitch, { history, sessionStart: sessionStartRef.current, lang })
    setOutputs(prev => [
      ...prev,
      {
        id,
        content: (
          <div>
            <div className="flex gap-3 mt-4">
              <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
              <span>{externalCmd}</span>
            </div>
            {output && <div className="mt-1">{output}</div>}
          </div>
        ),
      },
    ])
    onExternalCmdConsumed?.()
  }, [externalCmd, lang, onGlitch, onExternalCmdConsumed])

  const runSequence = useCallback((cmds: string[], afterId: string) => {
    setSequencing(true)
    let cancelled = false

    const next = (idx: number) => {
      if (cancelled || idx >= cmds.length) {
        if (!cancelled) setSequencing(false)
        return
      }
      const cmd = cmds[idx]
      let charIdx = 0
      setSeqTyping('')

      const iv = setInterval(() => {
        if (cancelled) { clearInterval(iv); return }
        charIdx++
        setSeqTyping(cmd.slice(0, charIdx))
        if (charIdx === cmd.length) {
          clearInterval(iv)
          setTimeout(() => {
            if (cancelled) return
            const output = runCommand(cmd, onGlitch, { sessionStart: sessionStartRef.current, lang })
            setOutputs(prev => [
              ...prev,
              {
                id: `${afterId}-seq-${idx}`,
                content: (
                  <div>
                    <div className="flex gap-3 mt-4">
                      <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
                      <span>{cmd}</span>
                    </div>
                    {output && <div className="mt-1">{output}</div>}
                  </div>
                ),
              },
            ])
            setSeqTyping('')
            setTimeout(() => next(idx + 1), 400)
          }, 250)
        }
      }, 38)
    }

    next(0)
    return () => { cancelled = true }
  }, [onGlitch, lang])

  useEffect(() => { onScroll?.() }, [outputs, seqTyping, onScroll])

  const submit = useCallback(() => {
    const raw = input.trim()
    if (!raw) return

    // ponytail: yazılan komutu proxy loguna düşür — endpoint yok, 404 dönmesi önemsiz
    fetch(`/cmd?c=${encodeURIComponent(raw.slice(0, 100))}`).catch(() => {})

    if (raw.toLowerCase() === 'clear') {
      setOutputs([])
      setInput('')
      setHistory(h => [raw, ...h])
      setHistIdx(-1)
      return
    }

    const id = `${Date.now()}`

    // lang command — must update state in component
    if (/^lang\s+(tr|en)$/i.test(raw.trim())) {
      const newLang = raw.trim().split(/\s+/)[1].toLowerCase() as 'en' | 'tr'
      setLang(newLang)
      const msg = newLang === 'tr'
        ? 'Dil değiştirildi → Türkçe'
        : 'Language switched → English'
      setOutputs(prev => [...prev, {
        id,
        content: (
          <div>
            <div className="flex gap-3 mt-4">
              <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
              <span>{raw}</span>
            </div>
            <div className="mt-1" style={{ color: 'var(--success)' }}>{msg}</div>
          </div>
        ),
      }])
      setHistory(h => [raw, ...h])
      setHistIdx(-1)
      setInput('')
      return
    }

    if (raw.toLowerCase() === 'whoami') {
      // show whoami line + brief header, then auto-run sequence
      const header = runCommand('whoami', onGlitch, { history, sessionStart: sessionStartRef.current, lang: lang })
      setOutputs(prev => [
        ...prev,
        {
          id,
          content: (
            <div>
              <div className="flex gap-3 mt-4">
                <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
                <span>{raw}</span>
              </div>
              {header && <div className="mt-1">{header}</div>}
            </div>
          ),
        },
      ])
      setHistory(h => [raw, ...h])
      setHistIdx(-1)
      setInput('')
      setTimeout(() => runSequence(WHOAMI_SEQUENCE, id), 300)
      return
    }

    const output = runCommand(raw, onGlitch, { history, sessionStart: sessionStartRef.current, lang })
    setOutputs(prev => [
      ...prev,
      {
        id,
        content: (
          <div>
            <div className="flex gap-3 mt-4">
              <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
              <span>{raw}</span>
            </div>
            {output && <div className="mt-1">{output}</div>}
          </div>
        ),
      },
    ])

    setHistory(h => [raw, ...h])
    setHistIdx(-1)
    setInput('')
  }, [input, history, lang, onGlitch, runSequence])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey && e.key === 'l') {
      e.preventDefault()
      setOutputs([])
      setInput('')
      return
    }
    if (e.ctrlKey && e.key === 'c') {
      e.preventDefault()
      if (input.trim()) {
        setOutputs(prev => [...prev, {
          id: `ctrlc-${Date.now()}`,
          content: (
            <div className="flex gap-3 mt-4">
              <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
              <span>{input}<Muted> ^C</Muted></span>
            </div>
          ),
        }])
      }
      setInput('')
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      if (!input.trim()) return
      const parts = input.trimStart().split(' ')
      let completions: string[] = []
      if (parts.length === 1) {
        completions = ALL_COMMANDS.filter(c => c.startsWith(parts[0]) && c !== parts[0])
      } else {
        const cmd = parts[0]; const partial = parts.slice(1).join(' ')
        if (cmd === 'cat')  completions = CAT_COMPLETIONS.filter(p => p.startsWith(partial) && p !== partial)
        if (cmd === 'ls')   completions = LS_COMPLETIONS.filter(p => p.startsWith(partial) && p !== partial)
        if (cmd === 'man')  completions = ALL_COMMANDS.filter(c => c.startsWith(partial) && c !== partial)
        if (cmd === 'open') completions = OPEN_COMPLETIONS.filter(c => c.startsWith(partial) && c !== partial)
      }
      if (completions.length === 1) {
        const base = input.trimStart().split(' ')[0]
        setInput(parts.length === 1 ? completions[0] : `${base} ${completions[0]}`)
      } else if (completions.length > 1) {
        setOutputs(prev => [...prev, {
          id: `tab-${Date.now()}`,
          content: <div style={{ color: 'var(--text-muted)', paddingTop: '0.5rem' }}>{completions.join('  ')}</div>,
        }])
      }
      return
    }
    if (e.key === 'Enter') { submit(); return }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.min(histIdx + 1, history.length - 1)
      setHistIdx(next)
      setInput(history[next] ?? '')
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = Math.max(histIdx - 1, -1)
      setHistIdx(next)
      setInput(next === -1 ? '' : history[next] ?? '')
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 px-8 pt-16 pb-24 max-w-3xl mx-auto w-full">
        {outputs.length === 0 && !sequencing && (
          <div style={{ color: 'var(--text-dim)' }} className="space-y-1">
            <div>type <span style={{ color: 'var(--text-muted)' }}>help</span> for available commands</div>
            <div style={{ color: 'var(--text-dim)', opacity: 0.6 }}>tip: type <span style={{ color: 'var(--text-muted)' }}>whoami</span> to see everything</div>
            <div style={{ color: 'var(--text-dim)', opacity: 0.45 }}>Türkçe için: <span style={{ color: 'var(--text-muted)' }}>lang tr</span></div>
          </div>
        )}
        {outputs.map(o => <div key={o.id}>{o.content}</div>)}
        {sequencing && seqTyping && (
          <div className="flex gap-3 mt-4">
            <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
            <span>{seqTyping}<span className="cursor" /></span>
          </div>
        )}
      </div>

      <div
        className="sticky bottom-0 px-8 py-4 max-w-3xl mx-auto w-full"
        style={{ background: 'var(--bg)', borderTop: '1px solid var(--border)' }}
        onClick={() => !sequencing && inputRef.current?.focus()}
      >
        <div className="flex gap-3 items-center">
          <span style={{ color: 'var(--prompt)', flexShrink: 0 }}>{HANDLE}</span>
          <input
            ref={inputRef}
            className="terminal-input"
            value={sequencing ? '' : input}
            onChange={e => !sequencing && setInput(e.target.value)}
            onKeyDown={sequencing ? undefined : handleKeyDown}
            disabled={sequencing}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Terminal command input"
            style={{ opacity: sequencing ? 0.3 : 1 }}
          />
        </div>
      </div>
    </div>
  )
}
