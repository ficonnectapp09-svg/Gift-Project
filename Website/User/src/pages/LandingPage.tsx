import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Baby,
  Bell,
  Cake,
  CalendarHeart,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Gem,
  Gift,
  Heart,
  History,
  Home,
  Link2,
  MailOpen,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { parseInvitationInput } from '../utils/invitationInput';
import { UserDashboardPage } from './UserDashboardPage';

export function LandingPage() {
  const { isAuthenticated, demoLogin } = useAuth();
  const { t } = useTheme();
  const navigate = useNavigate();
  const invitationInputRef = useRef<HTMLInputElement>(null);
  const [slugInput, setSlugInput] = useState('');
  const [slugError, setSlugError] = useState('');
  const [demoBusy, setDemoBusy] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);

  if (isAuthenticated) {
    return <UserDashboardPage />;
  }

  const handleOpen = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInvitationInput(slugInput);
    if (!parsed.valid || !parsed.targetPath) {
      setSlugError(parsed.error || 'Invalid invitation code or link.');
      return;
    }
    setSlugError('');
    navigate(parsed.targetPath);
  };

  const handleDemo = async () => {
    setDemoBusy(true);
    try {
      await demoLogin();
    } finally {
      setDemoBusy(false);
    }
  };

  const focusInvitationInput = () => {
    invitationInputRef.current?.focus();
    invitationInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const benefits = [
    {
      icon: History,
      title: 'Lifetime gift history',
      desc: 'Track every contribution permanently under your account.',
      to: '/login',
    },
    {
      icon: Users,
      title: 'Family-wise tracking',
      desc: 'View your contributions grouped by each recipient family across events and years.',
      to: '/login',
    },
    {
      icon: Bell,
      title: 'Event reminders',
      desc: "Get timely reminders for today's and upcoming celebrations.",
      to: '/login',
    },
    {
      icon: ShieldCheck,
      title: 'Verified payments',
      desc: 'Backend-verified payment orders and instant digital receipts.',
      to: '/scan',
    },
  ];

  const categories = [
    { label: 'Weddings', image: '/images/cat-weddings.jpg', icon: Heart },
    { label: 'Engagements', image: '/images/cat-engagements.jpg', icon: Gem },
    { label: 'Housewarming', image: '/images/cat-housewarming.jpg', icon: Home },
    { label: 'Naming ceremony', image: '/images/cat-naming.jpg', icon: Baby },
    { label: 'Birthdays & Anniversaries', image: '/images/cat-birthdays.jpg', icon: Cake },
  ];

  const steps = [
    {
      icon: QrCode,
      title: 'Open invitation',
      desc: 'Use the shared link or scan the event QR.',
    },
    {
      icon: FileText,
      title: 'View event',
      desc: 'See the personalized greeting, venue directions, and gift plans.',
    },
    {
      icon: Gift,
      title: 'Send a gift',
      desc: 'Choose Moi or a Gift Plan and pay securely.',
    },
    {
      icon: History,
      title: 'Keep your history',
      desc: 'Receive an instant receipt and track your family-wise history.',
    },
  ];

  const faqs = [
    {
      q: 'Do I need an account to view an invitation?',
      a: 'No. Public event invitations and family greetings open immediately from any shared link or QR scan.',
    },
    {
      q: 'How is my lifetime gift history saved?',
      a: 'When you sign in, all your Moi and gift contributions are linked permanently to your Gift Project User ID and verified mobile/email.',
    },
    {
      q: 'Are payments safe?',
      a: 'Yes. Every payment order is created and cryptographically verified by the centralized Gift Project backend.',
    },
  ];

  return (
    <div className="pb-16">
      {/* Full-Width Maroon Hero Banner */}
      <section className="relative w-full overflow-hidden bg-[#4A0619] text-white">
        <div className="absolute inset-0 flex justify-end">
          <div className="relative w-full md:w-[62%] lg:w-[56%] h-full">
            <img
              src="/images/hero-couple.jpg"
              alt="Celebration couple"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#4A0619] via-[#4A0619]/70 md:via-[#4A0619]/35 to-transparent" />
          </div>
        </div>

        <div className="relative w-full max-w-none min-w-0 px-4 sm:px-6 lg:px-10 2xl:px-14 pt-12 pb-20 sm:pt-16 sm:pb-24 lg:py-24">
          <div className="max-w-xl space-y-5">
            <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.08] text-white">
              Every celebration.
              <br />
              A gift of love.
            </h1>

            <div className="w-32 h-[2px] bg-gradient-to-r from-[#E3B456] to-transparent" />

            <p className="text-sm sm:text-base text-white/90 max-w-md leading-relaxed">
              Open invitations, send gifts and keep your precious memories together.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={focusInvitationInput}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#E3B456] to-[#C9952A] hover:from-[#ECC26C] hover:to-[#D4A13E] text-[#2A0510] text-sm font-bold shadow-md transition"
              >
                <ExternalLink className="w-4 h-4" />
                Open invitation
              </button>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/50 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold backdrop-blur-sm transition"
              >
                <CalendarHeart className="w-4 h-4" />
                Become an event owner
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping "Received an invitation?" Search Bar */}
      <section className="relative z-10 -mt-9 w-full max-w-none min-w-0 px-4 sm:px-6 lg:px-10 2xl:px-14">
        <div className="rounded-2xl bg-[#FFFDF9] dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 shadow-[0_12px_32px_rgba(74,6,25,0.10)] px-4 sm:px-6 py-4">
          <form onSubmit={handleOpen} className="flex flex-col lg:flex-row lg:items-center gap-3.5">
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-xl bg-[#FAF1DC] dark:bg-slate-800 flex items-center justify-center text-[#6E0A26] dark:text-amber-300">
                <MailOpen className="w-5 h-5" />
              </div>
              <div className="font-serif-display text-lg sm:text-xl font-bold leading-tight text-[#6E0A26] dark:text-rose-300">
                Received an
                <br className="hidden sm:block" /> invitation?
              </div>
            </div>

            <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Link2 className="w-4 h-4 text-[#8C7A70] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={invitationInputRef}
                  type="text"
                  value={slugInput}
                  onChange={(e) => {
                    setSlugInput(e.target.value);
                    if (slugError) setSlugError('');
                  }}
                  placeholder="Paste invitation link or referral code"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#DDD3C7] dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-[#17171C] dark:text-slate-100 placeholder:text-[#8C7A70] focus:outline-none focus:ring-2 focus:ring-[#6E0A26]/30"
                  required
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#6E0A26] hover:bg-[#58081E] text-white text-sm font-semibold shadow-sm transition"
                >
                  <ArrowRight className="w-4 h-4" />
                  {t('openInvitation')}
                </button>
                <Link
                  to="/scan"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D9CFC3] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#FAF4EC] dark:hover:bg-slate-700 text-[#2A0510] dark:text-slate-100 text-sm font-semibold transition"
                >
                  <QrCode className="w-4 h-4 text-[#6E0A26] dark:text-amber-300" />
                  {t('scanQr')}
                </Link>
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={demoBusy}
                  className="px-2 py-2 text-sm font-semibold text-[#6E0A26] dark:text-amber-300 underline underline-offset-4 hover:text-[#4A0619] disabled:opacity-60"
                >
                  {demoBusy ? 'Opening...' : t('demoLogin')}
                </button>
              </div>
            </div>
          </form>
          {slugError && <p className="text-xs text-red-600 mt-2">{slugError}</p>}
        </div>
      </section>

      {/* Main Content Container */}
      <div className="w-full max-w-none min-w-0 px-4 sm:px-6 lg:px-10 2xl:px-14 space-y-12 mt-10">
        {/* Two Large Feature Image Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="relative rounded-2xl overflow-hidden min-h-[260px] sm:min-h-[290px] bg-[#4A0619] text-white shadow-md group">
            <img
              src="/images/feature-invitation.jpg"
              alt="Digital invitations"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#4A0619]/95 via-[#4A0619]/75 to-transparent" />
            <div className="relative h-full p-6 sm:p-8 flex flex-col justify-between max-w-xs space-y-6">
              <div className="space-y-2.5">
                <CalendarHeart className="w-8 h-8 text-[#E3B456]" />
                <h2 className="font-serif-display text-2xl sm:text-3xl font-bold leading-tight">
                  Digital invitations
                </h2>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  Open digital invitations with all event details and greetings.
                </p>
              </div>
              <button
                type="button"
                onClick={focusInvitationInput}
                aria-label="Open digital invitations"
                className="w-9 h-9 rounded-full bg-[#E3B456] hover:bg-[#ECC26C] text-[#2A0510] flex items-center justify-center shadow transition"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden min-h-[260px] sm:min-h-[290px] bg-[#4A0619] text-white shadow-md group">
            <img
              src="/images/feature-gift.jpg"
              alt="Send Moi and gifts"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#4A0619]/95 via-[#4A0619]/75 to-transparent" />
            <div className="relative h-full p-6 sm:p-8 flex flex-col justify-between max-w-xs space-y-6">
              <div className="space-y-2.5">
                <Gift className="w-8 h-8 text-[#E3B456]" />
                <h2 className="font-serif-display text-2xl sm:text-3xl font-bold leading-tight">
                  Send Moi &amp; gifts
                </h2>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  Pay digital Moi or sponsor product, gold, silver, and travel gifts securely.
                </p>
              </div>
              <Link
                to="/scan"
                aria-label="Send Moi and gifts"
                className="w-9 h-9 rounded-full bg-[#E3B456] hover:bg-[#ECC26C] text-[#2A0510] flex items-center justify-center shadow transition"
              >
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Four Benefit Mini-Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {benefits.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-[#FFFDF9] dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 p-5 flex flex-col justify-between space-y-4 shadow-[0_2px_10px_rgba(74,6,25,0.04)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Icon className="w-7 h-7 text-[#6E0A26] dark:text-rose-400 shrink-0 mt-0.5" />
                    <h3 className="font-serif-display text-lg font-bold leading-snug text-[#2A0510] dark:text-white">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-[#5A4A4F] dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <Link
                  to={item.to}
                  aria-label={item.title}
                  className="w-8 h-8 rounded-full bg-[#FAF1DC] hover:bg-[#E3B456] text-[#6E0A26] hover:text-[#2A0510] flex items-center justify-center transition"
                >
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            );
          })}
        </section>

        {/* Explore Event Categories */}
        <section className="space-y-6">
          <div className="flex items-center justify-center gap-4">
            <span className="hidden sm:block h-px w-20 bg-gradient-to-r from-transparent to-[#C9952A]" />
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#6E0A26] dark:text-rose-300 text-center">
              Explore event categories
            </h2>
            <span className="hidden sm:block h-px w-20 bg-gradient-to-l from-transparent to-[#C9952A]" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.label}
                  to="/scan"
                  className="relative rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-square bg-[#4A0619] group shadow-sm"
                >
                  <img
                    src={cat.image}
                    alt={cat.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 flex items-center gap-2.5 text-white">
                    <span className="w-7 h-7 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5 text-[#E3B456]" />
                    </span>
                    <span className="text-xs sm:text-sm font-semibold leading-tight">{cat.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section className="rounded-2xl bg-[#FFFDF9] dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 p-6 sm:p-8 shadow-[0_4px_16px_rgba(74,6,25,0.04)] space-y-6">
          <div className="flex items-center justify-center gap-4">
            <span className="hidden sm:block h-px w-20 bg-gradient-to-r from-transparent to-[#C9952A]" />
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#6E0A26] dark:text-rose-300 text-center">
              How it works
            </h2>
            <span className="hidden sm:block h-px w-20 bg-gradient-to-l from-transparent to-[#C9952A]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#FAF1DC] dark:bg-slate-800 border border-[#E8DFD3] dark:border-slate-700 flex items-center justify-center text-[#6E0A26] dark:text-amber-300 shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 pr-2">
                    <h3 className="text-sm sm:text-base font-bold text-[#2A0510] dark:text-white">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[#5A4A4F] dark:text-slate-400 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                  {idx < steps.length - 1 && (
                    <ChevronRight className="hidden lg:block w-4 h-4 text-[#C9952A] absolute -right-4 top-3" />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQs Section with Brass Lamp */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex items-center gap-5">
            <div className="w-28 sm:w-36 aspect-[3/4] rounded-2xl overflow-hidden border border-[#E8DFD3] dark:border-slate-800 shadow-sm shrink-0">
              <img
                src="/images/faq-lamp.jpg"
                alt="Traditional lamp"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#C9952A]">FAQs</p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#6E0A26] dark:text-rose-300">
                Frequently
                <br />
                asked
                <br />
                questions
              </h2>
              <div className="w-16 h-[2px] bg-[#C9952A]" />
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#FFFDF9] dark:bg-slate-900 border border-[#E8DFD3] dark:border-slate-800 divide-y divide-[#E8DFD3] dark:divide-slate-800 shadow-[0_4px_16px_rgba(74,6,25,0.04)]">
            {faqs.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.q} className="p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="w-full flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm sm:text-base font-bold text-[#6E0A26] dark:text-rose-300">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6E0A26] dark:text-rose-300 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-xs sm:text-sm text-[#3D2E33] dark:text-slate-300 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
