import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, HeartHandshake, MapPin } from 'lucide-react';

export function HeroInvitationArtwork() {
  return (
    <div className="relative rounded-3xl bg-gradient-to-br from-[#FAF1DC] via-[#FAF9F6] to-[#F6E4E8] dark:from-slate-800 dark:to-slate-900 border border-[#E8E7E4] dark:border-slate-700 p-6 sm:p-8 flex items-center justify-center overflow-hidden min-h-[260px]">
      <div className="relative flex items-center justify-center gap-4">
        {/* Back Cream & Gold Page */}
        <div className="hidden sm:flex w-44 h-56 rounded-2xl bg-[#FFFDF9] border-2 border-[#C9952A]/70 shadow-lg transform rotate-6 flex-col items-center justify-center p-4 text-center">
          <div className="w-full h-full border border-[#C9952A]/40 rounded-xl flex flex-col items-center justify-center p-3">
            <img src="/logo.png" alt="Gift Project" className="w-12 h-12 object-contain mb-2" />
            <div className="w-16 h-0.5 bg-[#C9952A]/50 my-1.5" />
            <p className="text-[11px] font-semibold text-[#780B2C]">Digital Invitation</p>
            <p className="text-[10px] text-[#64748B] mt-0.5">Blessings &amp; Moi</p>
          </div>
        </div>
        {/* Front Royal Maroon & Gold Book */}
        <div className="w-48 h-60 rounded-2xl bg-gradient-to-br from-[#780B2C] to-[#650824] border-2 border-[#C9952A] shadow-2xl transform -rotate-3 flex flex-col items-center justify-center p-4 text-center relative">
          <div className="w-full h-full border border-[#C9952A]/70 rounded-xl flex flex-col items-center justify-center p-4">
            <img src="/logo.png" alt="Gift Project" className="w-16 h-16 object-contain mb-3 drop-shadow" />
            <p className="text-base font-bold text-[#FAF1DC] tracking-wide">Gift Project</p>
            <p className="text-[10px] text-[#FAF1DC]/80 mt-1">Celebrations • Gifts • History</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UpcomingEventCardGrid({
  events,
  qrsByWedding,
}: {
  events: any[];
  qrsByWedding: Map<string, string>;
}) {
  if (!events || events.length === 0) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-8 text-center text-sm text-[#64748B]">
        No upcoming events found yet. Open an invitation link or scan an event QR code.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {events.map((ev) => {
        const slug = qrsByWedding.get(String(ev._id)) || ev.weddingCode;
        const title =
          ev.brideName && ev.groomName
            ? `${ev.brideName} & ${ev.groomName}`
            : ev.honoreeName || ev.eventName || 'Celebration Event';
        const photo =
          ev.eventPhotos?.[0] ||
          ev.dynamicProfile?.couplePhoto ||
          ev.dynamicProfile?.honoreePhoto ||
          ev.dynamicProfile?.personPhoto ||
          null;
        const dateStr = ev.weddingDate
          ? new Date(ev.weddingDate).toLocaleDateString('en-IN', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : '';

        return (
          <div
            key={ev._id}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-md transition flex flex-col"
          >
            <div className="aspect-video w-full bg-[#FAF1DC]/60 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
              {photo ? (
                <img src={photo} alt={title} className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1.5 text-[#780B2C] dark:text-amber-300">
                  <div className="w-12 h-12 rounded-full bg-[#F6E4E8] dark:bg-slate-700 flex items-center justify-center">
                    <HeartHandshake className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#64748B]">{ev.eventName || 'Celebration'}</span>
                </div>
              )}
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#17171C] dark:text-white leading-snug">{title}</h3>
                <p className="text-xs font-medium text-[#64748B]">{ev.eventName || 'Celebration'}</p>
                <div className="space-y-1 pt-1 text-xs text-[#64748B] dark:text-slate-400">
                  {dateStr && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#780B2C] shrink-0" />
                      <span>{dateStr}</span>
                    </div>
                  )}
                  {ev.weddingTime && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#780B2C] shrink-0" />
                      <span>{ev.weddingTime}</span>
                    </div>
                  )}
                  {ev.venue && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#780B2C] shrink-0" />
                      <span className="truncate">{ev.venue}</span>
                    </div>
                  )}
                </div>
              </div>

              {slug && (
                <Link
                  to={`/invite/${encodeURIComponent(slug)}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#075A46] text-[#075A46] dark:border-emerald-500 dark:text-emerald-400 text-xs font-semibold hover:bg-[#E2F3EB]/60 transition"
                >
                  View <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
