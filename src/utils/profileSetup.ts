import { BusinessModelCanvas, UserProfile } from '../types';

export interface ProfileSetupTask {
  id: string;
  label: string;
  complete: boolean;
}

export function hasBusinessModelCanvasContent(canvas?: BusinessModelCanvas): boolean {
  return Boolean(
    canvas &&
      ([
          canvas.keyPartners,
          canvas.keyActivities,
          canvas.keyResources,
          canvas.valuePropositions,
          canvas.customerRelationships,
          canvas.channels,
          canvas.customerSegments,
          canvas.costStructure,
          canvas.revenueStreams,
        ].some((items) => items?.some((item) => item.trim())) ||
        canvas.maturityScore > 0 ||
        canvas.maturityStage !== 'Ideação & Descoberta')
  );
}

export function getProfileSetupTasks(profile: UserProfile): ProfileSetupTask[] {
  const isPlaceholderName = !profile.name.trim() || profile.name === 'Usuário EloLink';

  return [
    { id: 'name', label: 'Seu nome', complete: !isPlaceholderName },
    { id: 'headline', label: 'O que você faz', complete: Boolean(profile.headline.trim()) },
    {
      id: 'organization',
      label: profile.role === 'startup' ? 'Sua startup' : 'Seu fundo',
      complete: Boolean((profile.companyName || profile.fundName || '').trim()),
    },
    { id: 'location', label: 'Localização', complete: Boolean(profile.location.trim()) },
    {
      id: 'about',
      label: profile.role === 'startup' ? 'Sobre sua startup' : 'Sobre você e seu fundo',
      complete: Boolean(profile.bio.trim()),
    },
    {
      id: 'canvas',
      label: profile.role === 'startup' ? 'Business Model Canvas' : 'Tese e critérios de investimento',
      complete: profile.role === 'startup' ? hasBusinessModelCanvasContent(profile.businessModelCanvas) : Boolean(profile.thesis?.trim()),
    },
  ];
}
