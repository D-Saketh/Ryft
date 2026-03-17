import { Button } from '@/components/ui/button';
import { useTheme } from '@/hooks/useTheme';
import { FiSun, FiMoon, FiArrowRight } from 'react-icons/fi';
import { FaGithub } from 'react-icons/fa';
import { useSearchParams, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState, useRef } from 'react';
import { Bot, BarChart3, Bell, TriangleAlert, ShieldAlert, Star, CheckCircle2 } from 'lucide-react';

type TerminalLine = {
  type: 'cmd' | 'code' | 'comment' | 'result' | 'blank';
  text: string;
  delay: number;
  icon?: React.ComponentType<{ className?: string }>;
};

const terminalLines: TerminalLine[] = [
  { type: 'cmd', text: '$ ryft review --pr #42', delay: 0 },
  { type: 'blank', text: '', delay: 600 },
  { type: 'result', text: 'Analyzing 3 changed files...', delay: 1000 },
  { type: 'blank', text: '', delay: 1400 },
  { type: 'code', text: '  src/auth.ts', delay: 1800 },
  { type: 'code', text: '  + const token = req.headers["auth"]', delay: 2200 },
  { type: 'comment', text: '  Use "authorization" header instead', delay: 2800, icon: TriangleAlert },
  { type: 'blank', text: '', delay: 3400 },
  { type: 'code', text: '  src/db.ts', delay: 3800 },
  { type: 'code', text: '  + const q = `SELECT * WHERE id=${id}`', delay: 4200 },
  { type: 'comment', text: '  SQL injection risk — use parameterized query', delay: 4800, icon: ShieldAlert },
  { type: 'blank', text: '', delay: 5400 },
  { type: 'code', text: '  src/utils.ts', delay: 5800 },
  { type: 'code', text: '  + function formatDate(d) { ... }', delay: 6200 },
  { type: 'comment', text: '  Clean implementation, well done!', delay: 6800, icon: Star },
  { type: 'blank', text: '', delay: 7400 },
  { type: 'result', text: 'Review complete — Score: 7/10', delay: 7800 },
  { type: 'result', text: '1 critical \u00B7 1 warning \u00B7 1 praise', delay: 8200 },
  { type: 'cmd', text: '$ Posted review to GitHub', delay: 8800, icon: CheckCircle2 },
];

function CodeReviewTerminal() {
  const [visibleCount, setVisibleCount] = useState(0);
  const [cursorVisible, setCursorVisible] = useState(true);
  const [cycle, setCycle] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    function runCycle() {
      setVisibleCount(0);
      terminalLines.forEach((line, i) => {
        timers.push(setTimeout(() => {
          setVisibleCount(i + 1);
          if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
          }
        }, line.delay));
      });

      timers.push(setTimeout(() => {
        setCycle(prev => prev + 1);
        runCycle();
      }, 12000));
    }

    runCycle();

    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setCursorVisible(v => !v), 530);
    return () => clearInterval(interval);
  }, []);

  const getLineColor = (type: string) => {
    switch (type) {
      case 'cmd': return 'text-green-400';
      case 'code': return 'text-slate-300';
      case 'comment': return 'text-amber-400';
      case 'result': return 'text-cyan-400';
      default: return '';
    }
  };

  return (
    <div className="w-135 h-95 rounded-xl overflow-hidden border border-border/50 shadow-2xl flex flex-col shrink-0">
      <div className="flex items-center gap-2 px-4 py-3 bg-[#1a1a2e] shrink-0">
        <div className="w-3 h-3 rounded-full bg-red-500/80" />
        <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
        <div className="w-3 h-3 rounded-full bg-green-500/80" />
        <span className="ml-3 text-[12px] text-white/40 font-mono">ryft — code review</span>
      </div>
      <div
        ref={containerRef}
        className="bg-[#0f0f23] p-5 font-mono text-[13px] leading-[1.8] flex-1 overflow-hidden"
      >
        {terminalLines.slice(0, visibleCount).map((line, i) => (
          <div
            key={`${cycle}-${i}`}
            className={`${getLineColor(line.type)} animate-[fadeSlideIn_0.3s_ease-out] flex items-center`}
          >
            {line.type === 'blank' ? '\u00A0' : (
              <>
                {line.icon && <line.icon className="h-3.5 w-3.5 inline-block mr-1.5 shrink-0" />}
                <span>{line.text}</span>
              </>
            )}
          </div>
        ))}
        {cursorVisible && (
          <span className="inline-block w-2 h-4 bg-green-400/80 animate-pulse" />
        )}
      </div>
    </div>
  );
}

const features = [
  { icon: Bot, title: 'AI Code Review', desc: 'Instant feedback on every pull request' },
  { icon: BarChart3, title: 'Skill Tracking', desc: 'Monitor growth with detailed analytics' },
  { icon: Bell, title: 'Real-time Alerts', desc: 'Get notified the moment reviews are ready' },
];

const LoginPage = () => {
  const { theme, toggleTheme } = useTheme();
  const [searchParams] = useSearchParams();
  const error = searchParams.get('error');
  const { isAuthenticated, currentUser } = useAuth();

  if (isAuthenticated && currentUser?.role) {
    const path = currentUser.role === 'admin' ? '/admin/dashboard' : '/employee/dashboard';
    return <Navigate to={path} replace />;
  }
  if (isAuthenticated && currentUser && !currentUser.role) {
    return <Navigate to="/team-setup" replace />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 lg:px-14 py-5">
        <div className="bg-primary px-3.5 py-1 rounded-md">
          <span className="text-[24px] tracking-wide text-primary-foreground" style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}>Ryft</span>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-muted-foreground"
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <FiMoon className="h-4.5 w-4.5" /> : <FiSun className="h-4.5 w-4.5" />}
          </Button>
          <a href="/auth/github">
            <Button variant="outline" className="h-9 gap-2 text-[13px] font-medium rounded-lg">
              <FaGithub className="h-4 w-4" />
              Sign in
            </Button>
          </a>
        </div>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col lg:flex-row items-center gap-12 lg:gap-20 px-8 lg:px-14 py-10 lg:py-0">
        {/* Left — Text content */}
        <div className="flex-1 max-w-140">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-[13px] font-medium mb-6">
            AI-Powered Code Reviews
          </div>

          <h1 className="text-[42px] lg:text-[52px] font-bold tracking-tight text-foreground leading-[1.1]">
            Ship better code,<br />
            <span className="text-primary">faster together.</span>
          </h1>

          <p className="text-[17px] text-muted-foreground mt-5 leading-relaxed max-w-115">
            Ryft reviews your pull requests with AI, gives instant feedback with inline comments, tracks your team's growth — all from one dashboard.
          </p>

          {error && (
            <div className="mt-5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-[14px] max-w-115">
              Authentication failed. Please try again.
            </div>
          )}

          <div className="flex items-center gap-4 mt-8">
            <a href="/auth/github">
              <Button className="h-12 px-6 text-[15px] font-medium gap-2.5 rounded-lg">
                <FaGithub className="h-5 w-5" />
                Get started with GitHub
                <FiArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </a>
          </div>

          <p className="text-[12px] text-muted-foreground/50 mt-3">
            Free to use. No credit card required.
          </p>

          {/* Feature pills */}
          <div className="flex flex-col sm:flex-row gap-4 mt-10 pt-8 border-t border-border">
            {features.map((f) => (
              <div key={f.title} className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <f.icon className="h-4.5 w-4.5 text-primary" />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-foreground">{f.title}</p>
                  <p className="text-[12px] text-muted-foreground">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right — Terminal animation */}
        <div className="flex-1 flex justify-center items-center relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-87.5 h-87.5 rounded-full bg-primary/10 blur-[120px]" />
          <div className="relative z-10">
            <CodeReviewTerminal />
            <div className="flex gap-10 mt-5 px-1">
              {[
                { value: '12+', label: 'Members' },
                { value: '18', label: 'Tech Stacks' },
                { value: 'AI', label: 'Powered' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-[24px] font-bold text-foreground tabular-nums">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-8 lg:px-14 py-5 text-center">
        <p className="text-[12px] text-muted-foreground/40">
          Submit tasks, get AI-powered code analysis, receive feedback, and track your skill growth — all in one place.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
