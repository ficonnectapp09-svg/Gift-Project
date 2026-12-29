import React, { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MapPin,
  Minimize2,
  RotateCcw,
  Sparkles,
  FlipHorizontal,
} from 'lucide-react';

interface Invitation3DCardProps {
  data: any;
  isAuthenticated: boolean;
  onSelectGiftTab?: () => void;
}

export function Invitation3DCard({ data, isAuthenticated, onSelectGiftTab }: Invitation3DCardProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const [rotY, setRotY] = useState(0);
  const [rotX, setRotX] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; rY: number; rX: number } | null>(null);

  const event = data?.event;
  const qr = data?.qr;
  const isDual = event?.eventStructure === 'dual';
  const primaryTitle = isDual
    ? `${event?.brideName || 'Bride'} & ${event?.groomName || 'Groom'}`
    : event?.honoreeName || event?.eventName || 'Celebration';

  const pages = useMemo(() => {
    const list = [
      {
        key: 'cover',
        label: 'Front Cover',
        title: primaryTitle,
        subtitle: `${data?.eventType?.name || event?.eventName || 'Celebration'} • ${
          qr?.familySide === 'host' ? 'Host Family' : `${(qr?.familySide || 'bride').toUpperCase()} Family`
        }`,
        body: event?.greetingConfig?.headline || 'Cordially Inviting You & Your Family',
      },
      {
        key: 'greeting',
        label: 'Family Greetings',
        title: data?.invitingFamily?.familyHeadName
          ? `From ${data.invitingFamily.familyHeadName}`
          : 'With Warm Family Blessings',
        subtitle: data?.invitingFamily?.city ? `${data.invitingFamily.city}, ${data.invitingFamily.state || ''}` : '',
        body:
          event?.greetingConfig?.message ||
          data?.eventType?.greetingTemplate ||
          'Your presence and blessings are the greatest gift for our family.',
      },
      {
        key: 'details',
        label: 'Event Details',
        title: 'Date, Time & Venue',
        subtitle: event?.weddingDate
          ? `${new Date(event.weddingDate).toLocaleDateString('en-IN', { dateStyle: 'long' })} • ${event?.weddingTime || ''}`
          : '',
        body: `${event?.venue || ''}${event?.address ? `, ${event.address}` : ''}${event?.district ? `, ${event.district}` : ''}`,
      },
      {
        key: 'schedule',
        label: 'Event Schedule',
        title: 'Ceremony & Schedule',
        subtitle: event?.weddingTime || 'Main Ceremony',
        body:
          event?.dynamicProfile?.schedule ||
          `Ceremony begins at ${event?.weddingTime || '10:00 AM'} at ${event?.venue || 'the venue'}.`,
      },
      {
        key: 'gifts',
        label: 'Gift Options',
        title: 'Blessings, Moi & Gift Plans',
        subtitle: `${(data?.giftPlans || []).length} Gift Plans • ${(data?.travelPlans || []).length} Travel Plans`,
        body: 'Choose Money Moi, Product Gift, Gold/Silver, or Travel Sponsorship in the checkout below.',
      },
    ];

    if (isAuthenticated && data?.previousGiftRelationship) {
      list.push({
        key: 'relationship',
        label: 'Previous Gift Relationship',
        title: 'Private Gift Relationship',
        subtitle: `${data.previousGiftRelationship.previousContributorName}`,
        body: `Previously contributed ₹${Number(
          data.previousGiftRelationship.totalConfirmedMonetary || 0
        ).toLocaleString('en-IN')} across ${data.previousGiftRelationship.contributionCount} gift(s) to your event(s).`,
      });
    }

    list.push({
      key: 'qr',
      label: 'Collection QR',
      title: 'Authorized Collection QR',
      subtitle: `QR ID: ${qr?.qrCodeId || ''}`,
      body: 'Scan this verified family QR or proceed below to send your gift securely.',
    });

    return list;
  }, [data, event, isAuthenticated, primaryTitle, qr]);

  const currentPage = pages[pageIdx] || pages[0];

  const handlePointerDown = (e: React.PointerEvent) => {
    if (staticMode) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, rY: rotY, rX: rotX };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (staticMode || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setRotY(Math.max(-45, Math.min(45, dragStartRef.current.rY + dx * 0.35)));
    setRotX(Math.max(-20, Math.min(20, dragStartRef.current.rX - dy * 0.25)));
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const resetView = () => {
    setRotY(0);
    setRotX(0);
    setFlipped(false);
  };

  const gradientClass =
    qr?.familySide === 'groom'
      ? 'from-emerald-900 via-teal-800 to-amber-700'
      : qr?.familySide === 'host'
        ? 'from-indigo-900 via-purple-800 to-amber-700'
        : 'from-rose-900 via-rose-800 to-amber-700';

  const cardBody = (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Interactive 3D Invitation ({pageIdx + 1}/{pages.length})</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStaticMode((v) => !v)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {staticMode ? 'Enable 3D' : 'Static Mode'}
          </button>
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FlipHorizontal className="w-3.5 h-3.5" /> Flip
          </button>
          <button
            type="button"
            onClick={resetView}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* 3D Perspective Stage */}
      <div
        className="perspective-3d select-none cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className="preserve-3d transition-transform duration-500 ease-out relative min-h-[290px]"
          style={{
            transform: staticMode
              ? 'none'
              : `rotateX(${rotX}deg) rotateY(${rotY + (flipped ? 180 : 0)}deg)`,
          }}
        >
          {/* Front Face */}
          <div
            className={`backface-hidden rounded-3xl bg-gradient-to-br ${gradientClass} text-white p-7 sm:p-10 shadow-xl border border-amber-300/40 min-h-[290px] flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between text-xs uppercase tracking-widest text-amber-200 font-semibold">
              <span>{currentPage.label}</span>
              <span>Drag to rotate • Flip for QR</span>
            </div>

            <div className="my-4 space-y-2">
              <h2 className="text-2xl sm:text-4xl font-extrabold">{currentPage.title}</h2>
              {currentPage.subtitle && <p className="text-xs sm:text-sm text-amber-100 font-semibold">{currentPage.subtitle}</p>}
              <p className="text-sm text-rose-50/95 leading-relaxed max-w-2xl">{currentPage.body}</p>
            </div>

            {currentPage.key === 'qr' && (
              <div className="bg-white p-3 rounded-2xl w-fit">
                <QRCodeSVG value={window.location.href} size={110} />
              </div>
            )}

            {currentPage.key === 'details' && (
              <div className="flex flex-wrap gap-3 text-xs text-amber-100">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {event?.weddingTime}
                </span>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(`${event?.venue || ''} ${event?.district || ''}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline"
                >
                  <MapPin className="w-3.5 h-3.5" /> Directions
                </a>
              </div>
            )}

            {currentPage.key === 'gifts' && onSelectGiftTab && (
              <button
                type="button"
                onClick={onSelectGiftTab}
                className="w-fit px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
              >
                Select Gift Below ↓
              </button>
            )}
          </div>

          {/* Back Face */}
          {!staticMode && (
            <div
              className="backface-hidden absolute inset-0 rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-400/60 p-6 flex flex-col items-center justify-center text-center space-y-3 shadow-xl"
              style={{ transform: 'rotateY(180deg)' }}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Authorized Family Collection QR
              </p>
              <div className="p-3 bg-white rounded-2xl border border-slate-200">
                <QRCodeSVG value={window.location.href} size={140} />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                QR ID: {qr?.qrCodeId} • {primaryTitle}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Page Navigation & Dots */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={pageIdx === 0}
          onClick={() => {
            setFlipped(false);
            setPageIdx((i) => Math.max(0, i - 1));
          }}
          className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>

        <div className="flex items-center gap-1.5">
          {pages.map((p, idx) => (
            <button
              key={p.key}
              type="button"
              onClick={() => {
                setFlipped(false);
                setPageIdx(idx);
              }}
              aria-label={p.label}
              className={`h-2 rounded-full transition-all ${
                idx === pageIdx ? 'w-6 bg-rose-700' : 'w-2 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={pageIdx === pages.length - 1}
          onClick={() => {
            setFlipped(false);
            setPageIdx((i) => Math.min(pages.length - 1, i + 1));
          }}
          className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-4xl w-full bg-white dark:bg-slate-950 rounded-3xl p-6 shadow-2xl">{cardBody}</div>
      </div>
    );
  }

  return cardBody;
}
