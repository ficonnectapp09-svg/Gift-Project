import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarHeart,
  Gift,
  HelpCircle,
  History,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { HeroInvitationArtwork } from '../components/HeroInvitationArtwork';
import { parseInvitationInput } from '../utils/invitationInput';
import { UserDashboardPage } from './UserDashboardPage';

export function LandingPage() {
  const { isAuthenticated, demoLogin } = useAuth();
  const { t } = useTheme();
  const navigate = useNavigate();
  const [slugInput, setSlugInput] = useState('');
  const [slugError, setSlugError] = useState('');
  const [demoBusy, setDemoBusy] = useState(false);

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

  const features = [
    { icon: CalendarHeart, title: 'Digital Invitations', desc: 'Open WhatsApp & SMS invitations with dynamic Bride, Groom, or Host Family greetings.' },
    { icon: QrCode, title: 'Event QR Scanning', desc: 'Scan verified event Collection QR codes in seconds from your camera or gallery.' },
    { icon: Gift, title: 'Money Moi & Gift Sponsorship', desc: 'Pay digital Moi or sponsor product, gold, silver, and travel gifts securely.' },
    { icon: History, title: 'Lifetime Gift History', desc: 'Track every contribution permanently under your account—even years after the event.' },
    { icon: Users, title: 'Family-Wise Tracking', desc: 'View your contributions grouped by each recipient family across events and years.' },
    { icon: Bell, title: 'Upcoming Event Reminders', desc: 'Get timely reminders for today’s and upcoming celebrations without missing a date.' },
    { icon: ShieldCheck, title: 'Secure Verified Payments', desc: 'Backend-verified payment orders and instant digital receipts.' },
  ];

  const categories = [
    'Weddings & Receptions',
    'Engagement & Betrothal',
    'Housewarming (Grihapravesam)',
    'Naming & Cradle Ceremonies',
    'Ear Piercing (Kaadhu Kuthu)',
    '60th / 80th Birthday & Anniversaries',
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
    <div className="space-y-14 pb-16">
      {/* Two-Column Hero Section matching reference */}
      <section className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#17171C] dark:text-white leading-tight">
              Welcome to <span className="text-[#780B2C]">Gift Project</span>
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 max-w-xl leading-relaxed">
              Celebrate life&apos;s special moments with beautiful digital invitations, seamless gift contributions and joyful memories.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/scan" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-sm font-semibold shadow-sm">
                <QrCode className="w-4 h-4" /> Scan QR
              </Link>
              <Link to="/register" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#075A46] hover:bg-[#054435] text-white text-sm font-semibold shadow-sm">
                <CalendarHeart className="w-4 h-4" /> Become an event owner
              </Link>
            </div>

            <form onSubmit={handleOpen} className="max-w-lg space-y-1.5 pt-1">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={slugInput}
                  onChange={(e) => {
                    setSlugInput(e.target.value);
                    if (slugError) setSlugError('');
                  }}
                  placeholder={t('enterCodePlaceholder')}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  required
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl border border-[#780B2C] text-[#780B2C] hover:bg-[#F6E4E8]/50 text-sm font-semibold"
                >
                  {t('openInvitation')}
                </button>
              </div>
              {slugError && <p className="text-xs text-red-600">{slugError}</p>}
            </form>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link to="/login" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#17171C] text-white text-xs font-semibold">
                {t('login')}
              </Link>
              <Link to="/register" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E8E7E4] bg-white text-[#17171C] text-xs font-semibold">
                {t('register')}
              </Link>
              <button
                type="button"
                onClick={handleDemo}
                disabled={demoBusy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FAF1DC] border border-[#E8E7E4] text-[#780B2C] text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5" /> {demoBusy ? 'Opening Demo...' : t('demoLogin')}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroInvitationArtwork />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 space-y-6">
        <h2 className="text-2xl font-bold text-center">Platform Benefits &amp; Features</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 space-y-2">
                <Icon className="w-7 h-7 text-rose-700" />
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Categories & How It Works */}
      <section className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-lg font-bold">Supported Event Categories</h2>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {categories.map((cat) => (
              <div key={cat} className="px-3.5 py-2.5 rounded-xl bg-amber-50/70 dark:bg-slate-800 text-xs font-semibold">
                {cat}
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-lg font-bold">How Gift Project Works</h2>
          <ol className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <li><span className="font-bold text-rose-700">1.</span> Open the family’s shared WhatsApp link or scan their Event QR.</li>
            <li><span className="font-bold text-rose-700">2.</span> View the personalized greeting, venue directions, and active gift plans.</li>
            <li><span className="font-bold text-rose-700">3.</span> Choose Money Moi or a Gift Plan and pay securely via the payment gateway.</li>
            <li><span className="font-bold text-rose-700">4.</span> Receive an instant digital receipt and track your family-wise history forever.</li>
          </ol>
        </div>
      </section>

      {/* FAQ & Help */}
      <section className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 space-y-5">
        <h2 className="text-2xl font-bold text-center">Frequently Asked Questions</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {faqs.map((item) => (
            <div key={item.q} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-sm font-semibold flex items-start gap-2">
                <Lock className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" /> {item.q}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
        <div className="text-center pt-2">
          <Link to="/help" className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline">
            <HelpCircle className="w-4 h-4" /> Visit Help &amp; Support Center
          </Link>
        </div>
      </section>
    </div>
  );
}
