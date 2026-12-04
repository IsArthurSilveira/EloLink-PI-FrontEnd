import React, { useState } from 'react';
import { ArrowRight, Building2, MapPin, Rocket, X } from 'lucide-react';
import { UserProfile } from '../types';

interface ProfileOnboardingModalProps {
  profile: UserProfile;
  onSave: (updated: Partial<UserProfile>) => Promise<boolean>;
  onSkip: () => void;
}

export const ProfileOnboardingModal: React.FC<ProfileOnboardingModalProps> = ({
  profile,
  onSave,
  onSkip,
}) => {
  const [name, setName] = useState(profile.name === 'Usuário EloLink' ? '' : profile.name);
  const [headline, setHeadline] = useState(profile.headline);
  const [organization, setOrganization] = useState(profile.companyName || profile.fundName || '');
  const [location, setLocation] = useState(profile.location);
  const [about, setAbout] = useState(profile.bio);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Informe seu nome para continuar. Você também pode fazer isso depois.');
      return;
    }

    setIsSaving(true);
    try {
      const updated: Partial<UserProfile> = {
        name: name.trim(),
        headline: headline.trim(),
        location: location.trim(),
        bio: about.trim(),
        ...(profile.role === 'startup'
          ? { companyName: organization.trim() }
          : { fundName: organization.trim() }),
      };

      if (!await onSave(updated)) {
        setError('Não foi possível salvar seu perfil. Confira a conexão e tente novamente.');
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? `Não foi possível salvar seu perfil: ${saveError.message}`
          : 'Não foi possível salvar seu perfil. Tente novamente.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-onboarding-title"
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-purple-500/30 bg-[#0C0F1D] shadow-2xl shadow-black/50"
      >
        <div className="flex items-start justify-between gap-4 border-b border-purple-950/50 p-5 sm:p-7">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-[11px] font-bold text-purple-200">
              <Rocket className="h-3.5 w-3.5" />
              Seu EloLink começa aqui
            </div>
            <h1 id="profile-onboarding-title" className="text-xl font-black text-white sm:text-2xl">
              Vamos apresentar você ao ecossistema
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Preencha o que já sabe. O restante — incluindo seu Canvas — pode ser construído aos poucos.
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
            aria-label="Fazer isso depois"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-7">
          <div>
            <label htmlFor="onboarding-name" className="mb-1.5 block text-xs font-semibold text-zinc-300">
              Como podemos chamar você? <span className="text-purple-300">*</span>
            </label>
            <input
              id="onboarding-name"
              autoFocus
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Seu nome"
              className="w-full rounded-xl border border-purple-950/50 bg-[#080B16] px-3 py-3 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label htmlFor="onboarding-headline" className="mb-1.5 block text-xs font-semibold text-zinc-300">
              O que você faz?
            </label>
            <input
              id="onboarding-headline"
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
              placeholder={profile.role === 'startup' ? 'Ex.: Fundador de uma startup de saúde' : 'Ex.: Investidor em early stage'}
              className="w-full rounded-xl border border-purple-950/50 bg-[#080B16] px-3 py-3 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onboarding-organization" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                {profile.role === 'startup' ? 'Nome da startup' : 'Nome do fundo'}
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="onboarding-organization"
                  value={organization}
                  onChange={(event) => setOrganization(event.target.value)}
                  placeholder="Opcional"
                  className="w-full rounded-xl border border-purple-950/50 bg-[#080B16] py-3 pl-10 pr-3 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500"
                />
              </div>
            </div>
            <div>
              <label htmlFor="onboarding-location" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Localização
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="onboarding-location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Cidade, estado"
                  className="w-full rounded-xl border border-purple-950/50 bg-[#080B16] py-3 pl-10 pr-3 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="onboarding-about" className="mb-1.5 block text-xs font-semibold text-zinc-300">
              {profile.role === 'startup' ? 'Conte um pouco sobre sua startup' : 'Conte um pouco sobre você e seu fundo'}
            </label>
            <textarea
              id="onboarding-about"
              rows={3}
              value={about}
              onChange={(event) => setAbout(event.target.value)}
              placeholder="Você pode voltar e completar isso depois."
              className="w-full resize-y rounded-xl border border-purple-950/50 bg-[#080B16] px-3 py-3 text-sm text-white placeholder-zinc-600 outline-none focus:border-purple-500"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={onSkip}
              disabled={isSaving}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-zinc-400 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
            >
              Fazer isso depois
            </button>
            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-50"
            >
              {isSaving ? 'Salvando...' : 'Salvar e continuar'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
