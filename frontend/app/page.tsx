import Link from 'next/link';
import { ArrowRight, Code2, Lock, MessageSquare, Video } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

const features = [
  {
    icon: Video,
    title: '1-on-1 Live Video',
    desc: 'Peer-to-peer WebRTC audio & video with instant mic/camera controls and connection recovery.',
  },
  {
    icon: Code2,
    title: 'Shared Monaco Editor',
    desc: 'Real-time synchronized code editing with syntax highlighting across 10 languages.',
  },
  {
    icon: MessageSquare,
    title: 'Persistent Chat',
    desc: 'Session-scoped messaging with system events, timestamps, and full transcript history.',
  },
  {
    icon: Lock,
    title: 'Private & Secure',
    desc: 'Unguessable invite links, strict 2-participant rooms, and row-level database security.',
  },
];

const steps = [
  {
    num: '01',
    title: 'Mentor creates a session',
    desc: 'Pick a topic and default language, then copy the private invite link.',
  },
  {
    num: '02',
    title: 'Student joins via link',
    desc: 'One click binds the student to the private 1-on-1 room.',
  },
  {
    num: '03',
    title: 'Code, chat, and talk live',
    desc: 'Debug together in Monaco while talking face-to-face over WebRTC.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F19]">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                1-on-1 Live Coding Mentorship
              </span>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
                Learn to code, live — 1-on-1.
              </h1>
              <p className="mt-4 max-w-xl text-base text-gray-400 sm:text-lg">
                MentorLink brings real-time WebRTC video, a collaborative Monaco code editor, and
                persistent chat into one focused room built for pair programming.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center rounded-lg border border-gray-700 bg-gray-900 px-5 py-3 text-sm font-semibold text-gray-200 hover:bg-gray-800"
                >
                  Sign in
                </Link>
              </div>
            </div>

            {/* Mock Room Visual */}
            <div className="rounded-xl border border-gray-800 bg-[#111827] p-3 shadow-2xl">
              <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-xs text-gray-400">React Hooks Deep-Dive • TypeScript</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <div className="col-span-2 rounded-lg border border-gray-800 bg-[#0B0F19] p-3 font-mono text-xs leading-relaxed text-gray-300">
                  <div className="text-indigo-400">function useDebounce&lt;T&gt;(value: T, ms = 150) {'{'}</div>
                  <div className="pl-4 text-gray-300">const [debounced, setDebounced] = useState(value);</div>
                  <div className="pl-4 text-emerald-400">useEffect(() =&gt; {'{'}</div>
                  <div className="pl-8 text-gray-400">const id = setTimeout(() =&gt; setDebounced(value), ms);</div>
                  <div className="pl-8 text-gray-400">return () =&gt; clearTimeout(id);</div>
                  <div className="pl-4 text-emerald-400">{'}'}, [value, ms]);</div>
                  <div className="pl-4 text-gray-300">return debounced;</div>
                  <div className="text-indigo-400">{'}'}</div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex aspect-video items-center justify-center rounded-lg border border-gray-800 bg-gray-900 text-xs text-gray-400">
                    Mentor Video
                  </div>
                  <div className="flex-1 rounded-lg border border-gray-800 bg-[#0B0F19] p-2 text-[11px] text-gray-400">
                    <div className="text-indigo-300">Asha: Try adding cleanup!</div>
                    <div className="mt-1 text-emerald-300">Rohan: Got it, updating now.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-gray-800/80 bg-[#111827]/40 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
              Everything you need for focused 1-on-1 sessions
            </h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((f) => (
                <div
                  key={f.title}
                  className="rounded-xl border border-gray-800 bg-[#111827] p-6 transition hover:border-indigo-500/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{f.title}</h3>
                  <p className="mt-2 text-sm text-gray-400">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">How it works</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.num} className="rounded-xl border border-gray-800 bg-[#111827] p-6">
                  <span className="font-mono text-sm font-bold text-indigo-400">{s.num}</span>
                  <h3 className="mt-3 text-base font-semibold text-white">{s.title}</h3>
                  <p className="mt-2 text-sm text-gray-400">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
