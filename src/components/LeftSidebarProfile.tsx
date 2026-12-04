import React from 'react';
import { UserProfile } from '../types';
import { 
  MoreVertical, 
  ShieldCheck 
} from 'lucide-react';

interface LeftSidebarProfileProps {
  currentUser: UserProfile;
  onOpenProfile: (user: UserProfile) => void;
  onNavigateToMatch: () => void;
}

export const LeftSidebarProfile: React.FC<LeftSidebarProfileProps> = ({
  currentUser,
  onOpenProfile
}) => {
  const profileTags = [
    ...currentUser.niches,
    ...currentUser.experience,
    ...(currentUser.role === 'investor' ? currentUser.preferredStages || [] : currentUser.stage ? [currentUser.stage] : []),
  ];

  return (
    <aside className="w-full space-y-4">
      
      {/* 1. Main Personal Profile Card with Solar/Orbital Arch Halo */}
      <div className="bg-[#0C0F1D] border border-purple-950/40 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        
        {/* Top 3-Dots Action */}
        <div className="absolute top-4 right-4 z-10">
          <button 
            onClick={() => onOpenProfile(currentUser)}
            className="p-1 text-zinc-500 hover:text-purple-300 transition-colors"
            title="Opções do Perfil"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>

        {/* Concentric Arch / Halo Graphic behind Avatar */}
        <div className="relative flex flex-col items-center justify-center pt-2 pb-3">
          
          {/* Concentric Innovation Ring Arches (Roxo, Azul, Verde) */}
          <div className="relative w-44 h-24 flex items-end justify-center overflow-hidden mb-2">
            {/* Outer Arch - Roxo */}
            <div className="absolute bottom-0 w-40 h-40 rounded-full border-t-[3px] border-l-[3px] border-r-[3px] border-purple-500/35" />
            {/* Mid Arch - Azul */}
            <div className="absolute bottom-0 w-32 h-32 rounded-full border-t-[3px] border-l-[3px] border-r-[3px] border-blue-500/50" />
            {/* Inner Arch - Verde */}
            <div className="absolute bottom-0 w-24 h-24 rounded-full border-t-[3.5px] border-l-[3.5px] border-r-[3.5px] border-emerald-400" />
            
            {/* Centered Avatar */}
            <div className="relative z-10 bottom-0 mb-1">
              <div className="w-16 h-16 rounded-2xl overflow-hidden ring-4 ring-[#0C0F1D] shadow-2xl bg-black">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* User Details */}
          <div className="text-center w-full">
            <div className="flex items-center justify-center gap-1.5">
              <h3 className="text-base font-black text-white tracking-tight">
                {currentUser.name === 'Usuário EloLink' ? 'Seu perfil' : currentUser.name}
              </h3>
              {currentUser.verified && (
                <ShieldCheck className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
              )}
            </div>

            <p className="text-xs text-zinc-400 font-medium mb-1">
              {currentUser.handle} • <span className="text-purple-400 font-bold">{currentUser.role === 'startup' ? currentUser.companyName || 'Startup não informada' : currentUser.fundName || 'Fundo não informado'}</span>
            </p>

            <div className="px-2 py-1.5 rounded-xl bg-[#080B16] border border-purple-900/30 my-2 text-[11px] text-zinc-300 leading-snug">
              {currentUser.headline || 'Adicione uma headline ao seu perfil'}
            </div>

            {/* My Profile Button */}
            <button
              onClick={() => onOpenProfile(currentUser)}
              className="w-full mt-2 py-2.5 px-4 bg-[#11162B] hover:bg-[#18203E] active:bg-[#18203E] border border-purple-900/40 text-xs font-bold text-purple-200 hover:text-white rounded-xl transition-all shadow-md"
            >
              Meu Perfil & Portfólio
            </button>
          </div>

        </div>

      </div>

      {/* 2. Teses / Hard Skills / Tags */}
      <div className="bg-[#0C0F1D] border border-purple-950/40 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">
            Setores & Experiência
          </h4>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {profileTags.length ? profileTags.map((skill, index) => (
            <span
              key={index}
              className="px-2.5 py-1 rounded-xl text-[11px] font-medium bg-[#11162B] hover:bg-[#18203E] text-zinc-300 border border-purple-900/30 transition-colors cursor-default"
            >
              {skill}
            </span>
          )) : (
            <p className="text-[11px] text-zinc-500">Você ainda não adicionou setores ou experiência.</p>
          )}
        </div>
      </div>
    </aside>
  );
};
