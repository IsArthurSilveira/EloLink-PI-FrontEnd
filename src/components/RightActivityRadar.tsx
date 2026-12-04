import React, { useState } from 'react';
import { UserProfile, EventItem, AppNotification } from '../types';
import { 
  Flame, 
  Heart, 
  X, 
  ShieldCheck
} from 'lucide-react';

interface RightActivityRadarProps {
  currentUser: UserProfile;
  topCandidate?: UserProfile;
  allProfiles: UserProfile[];
  events: EventItem[];
  notifications: AppNotification[];
  onNavigateToMatch: () => void;
  onOpenProfile: (user: UserProfile) => void;
  onConnectWithUser: (user: UserProfile) => void;
  onOpenChatWith: (user: UserProfile) => void;
  onToggleRsvpEvent: (eventId: string) => void;
}

export const RightActivityRadar: React.FC<RightActivityRadarProps> = ({
  currentUser,
  topCandidate,
  allProfiles,
  notifications,
  onNavigateToMatch,
  onOpenProfile,
  onConnectWithUser,
  onOpenChatWith
}) => {
  const [swipedCandidate, setSwipedCandidate] = useState<'match' | 'pass' | null>(null);

  const handleQuickSwipe = (decision: 'match' | 'pass') => {
    if (!topCandidate) return;
    setSwipedCandidate(decision);
    if (decision === 'match') {
      onConnectWithUser(topCandidate);
    }
    setTimeout(() => {
      setSwipedCandidate(null);
    }, 2000);
  };

  const recentNotifications = notifications.slice(0, 4);

  return (
    <aside className="w-full space-y-4">
      
      {/* 1. Radar de Afinidade (Modo Swipe Mini Widget) */}
      <div className="bg-[#0C0F1D] border border-purple-950/40 rounded-2xl p-4 shadow-xl relative overflow-hidden">
        
        {/* Glow accent */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-purple-400 fill-purple-400" />
            <h4 className="text-xs font-black uppercase tracking-wider text-zinc-300">
              Radar de Afinidade
            </h4>
          </div>
          {topCandidate && (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500 text-black">
              98% Match
            </span>
          )}
        </div>

        {/* Candidate Mini Card */}
        {topCandidate ? (
          <div className="relative rounded-2xl overflow-hidden bg-[#0E1220] border border-purple-950/50 p-3 mb-3">
            {swipedCandidate && (
              <div className={`absolute inset-0 z-20 flex items-center justify-center backdrop-blur-sm ${
                swipedCandidate === 'match' ? 'bg-emerald-950/90' : 'bg-purple-950/90'
              }`}>
                <span className={`text-base font-black uppercase tracking-widest ${
                  swipedCandidate === 'match' ? 'text-emerald-400' : 'text-purple-400'
                }`}>
                  {swipedCandidate === 'match' ? '⚡ Elo Criado!' : '✕ Recusado'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-3 mb-2.5">
              <img
                src={topCandidate.avatar}
                alt={topCandidate.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover ring-2 ring-purple-500/40"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <h5 className="text-xs font-bold text-white truncate">{topCandidate.name}</h5>
                  {topCandidate.verified && (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                </div>
                <span className="text-[11px] font-semibold text-purple-400 block truncate">
                  {topCandidate.role === 'startup' ? topCandidate.companyName : topCandidate.fundName}
                </span>
                <span className="text-[10px] text-zinc-400 block truncate">
                  {topCandidate.role === 'startup'
                    ? `Rodada: ${topCandidate.targetRound || 'A definir'}`
                    : topCandidate.ticketRange
                    ? `Ticket: R$ ${topCandidate.ticketRange.min}k - R$ ${topCandidate.ticketRange.max}k`
                    : topCandidate.aum || 'Investidor'}
                </span>
              </div>
            </div>

            <p className="text-sm text-zinc-200 leading-relaxed mb-3 bg-[#080B16] p-3 rounded-xl border border-purple-900/40 break-words">
              "{topCandidate.bio}"
            </p>

            {/* Quick Action Buttons */}
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => handleQuickSwipe('pass')}
                className="flex-1 py-2 rounded-xl bg-[#11162B] hover:bg-[#18203E] hover:text-purple-300 text-zinc-400 font-bold text-xs flex items-center justify-center gap-1 transition-colors"
                title="Passar"
              >
                <X className="w-3.5 h-3.5" />
                <span>Passar</span>
              </button>

              <button
                onClick={() => handleQuickSwipe('match')}
                className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-black font-extrabold text-xs flex items-center justify-center gap-1 transition-all shadow-md shadow-emerald-950/40"
                title="Dar Match"
              >
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span>Dar Match</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#0E1220] border border-purple-950/50 p-4 text-center text-xs text-zinc-400">
            Nenhum perfil compatível disponível no momento.
          </div>
        )}

      </div>

      {/* 2. Atividade Recente */}
      <div className="bg-[#0C0F1D] border border-purple-950/40 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">
            Atividade Recente
          </h4>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </div>

        {recentNotifications.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#0E1220] border border-purple-950/40 text-center text-xs text-zinc-400">
            Nenhuma atividade recente no momento.
          </div>
        ) : (
          <div className="space-y-3">
            {recentNotifications.map((item) => {
              const targetProfile = item.targetId
                ? allProfiles.find((p) => p.id === item.targetId)
                : undefined;

              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[#0E1220] border border-purple-950/40 hover:border-purple-800/60 transition-all space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={item.actorAvatar || currentUser.avatar}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover ring-1 ring-purple-500/40 shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">{item.title}</span>
                        <span className="text-[10px] text-zinc-500 shrink-0">{item.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-zinc-400 line-clamp-2">
                        {item.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-bold text-blue-400 uppercase">
                      {item.type}
                    </span>

                    <button
                      onClick={() => {
                        if (item.type === 'match' && targetProfile) {
                          onOpenChatWith(targetProfile);
                        } else if (targetProfile) {
                          onOpenProfile(targetProfile);
                        } else if (item.type === 'opportunity') {
                          onNavigateToMatch();
                        } else {
                          onOpenProfile(currentUser);
                        }
                      }}
                      className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-[11px] rounded-lg transition-transform active:scale-95 shadow-sm shadow-purple-950/40"
                    >
                      {item.type === 'match' ? 'Conversar' : 'Abrir'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </aside>
  );
};
