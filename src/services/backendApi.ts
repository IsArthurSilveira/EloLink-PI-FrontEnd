import {
  ChatMessage,
  ChatThread,
  EventCreateData,
  EventItem,
  FundingStage,
  MarketNiche,
  PostCommentItem,
  Post,
  UserProfile,
} from '../types';

export type ApiAccountType = 'startup' | 'investidor' | 'admin';

export interface ApiUser {
  id: string;
  nome: string;
  email: string;
  tipo: ApiAccountType;
  status: string;
  perfil_id: string | null;
  criado_em?: string;
}

export class ApiRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://backend-elolink-vn0k.onrender.com').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'elo-link-api-token';
const DEFAULT_AVATAR = '/assets/brand/elolink_logo_Elo_branco_1_059c311e.png';
const DEFAULT_EVENT_BANNER = '/assets/images/event_demoday_stage_1792400689479.jpg';

const NICHE_MAP: Record<string, MarketNiche> = {
  'ai & b2b saas': 'AI & B2B SaaS',
  fintech: 'Fintech',
  healthtech: 'Healthtech',
  'cleantech & clima': 'Cleantech & Clima',
  agtech: 'Agtech',
  'logtech & supply': 'Logtech & Supply',
  edtech: 'Edtech',
  'deeptech & hardware': 'Deeptech & Hardware',
};

function getStoredToken(): string | null {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function hasApiSession(): boolean {
  return Boolean(getStoredToken());
}

export function clearApiSession(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem('elo-link-authenticated');
    window.localStorage.removeItem('elo-link-role');
  }
}

function storeApiToken(token: string): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

async function requestApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const responseText = await response.text();
  let payload: unknown;

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      throw new ApiRequestError('A API retornou uma resposta inválida.', response.status);
    }
  }

  if (response.status === 401 && path !== '/api/auth/login' && path !== '/api/auth/register') {
    clearApiSession();
  }

  if (!response.ok) {
    const errorPayload = payload as { mensagem?: string; message?: string } | undefined;
    throw new ApiRequestError(
      errorPayload?.mensagem || errorPayload?.message || `Falha na API (${response.status}).`,
      response.status
    );
  }

  return payload as T;
}

export async function loginWithApi(email: string, senha: string): Promise<ApiUser> {
  const result = await requestApi<{ user: ApiUser; token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });
  storeApiToken(result.token);
  return result.user;
}

export async function registerWithApi(input: {
  nome: string;
  email: string;
  senha: string;
  tipo: Exclude<ApiAccountType, 'admin'>;
  aceito_lgpd: boolean;
}): Promise<ApiUser> {
  const result = await requestApi<{ user: ApiUser; token: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  storeApiToken(result.token);
  return result.user;
}

export function getCurrentApiUser(): Promise<{ user: ApiUser }> {
  return requestApi('/api/auth/me');
}

export function toAppRole(tipo: ApiAccountType): 'admin' | 'investor' | 'startup' {
  if (tipo === 'investidor') return 'investor';
  return tipo;
}

function toNiche(name: string | undefined): MarketNiche | undefined {
  return name ? NICHE_MAP[name.trim().toLowerCase()] : undefined;
}

function toFundingStage(stage?: string | null): FundingStage | undefined {
  if (!stage) return undefined;
  const normalized = stage.toLowerCase();
  if (normalized.includes('pre') || normalized.includes('pré')) return 'Pre-seed';
  if (normalized.includes('seed') || normalized.includes('semente')) return 'Seed';
  if (normalized.includes('série a') || normalized.includes('serie a')) return 'Série A';
  if (normalized.includes('série b') || normalized.includes('serie b')) return 'Série B';
  return undefined;
}

function profileLocation(cidade?: string | null, uf?: string | null): string {
  if (!cidade) return '';
  return uf ? `${cidade} - ${uf}` : cidade;
}

function mapStartup(row: Record<string, any>): UserProfile {
  const user = row.usuarios || {};
  const segments = (row.startup_segmentos || [])
    .map((item: Record<string, any>) => toNiche(item.segmentos?.nome))
    .filter((niche: MarketNiche | undefined): niche is MarketNiche => Boolean(niche));
  const name = user.nome || row.nome_fantasia || 'Startup EloLink';

  return {
    id: String(row.usuario_id),
    backendProfileId: String(row.id),
    name,
    handle: `@${String(row.nome_fantasia || name).toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
    role: 'startup',
    headline: row.nome_fantasia || 'Startup',
    avatar: DEFAULT_AVATAR,
    location: profileLocation(row.cidade, row.uf),
    niches: segments,
    experience: [],
    bio: row.descricao || '',
    verified: false,
    companyName: row.nome_fantasia || undefined,
    stage: toFundingStage(row.estagio),
    targetRound: row.investimento_pretendido != null
      ? `R$ ${Number(row.investimento_pretendido).toLocaleString('pt-BR')}`
      : undefined,
    averageRating: 0,
    reviewsCount: 0,
    reviews: [],
    portfolioItems: [],
  };
}

function mapInvestor(row: Record<string, any>): UserProfile {
  const user = row.usuarios || {};
  const segments = (row.investidor_segmentos || [])
    .map((item: Record<string, any>) => toNiche(item.segmentos?.nome))
    .filter((niche: MarketNiche | undefined): niche is MarketNiche => Boolean(niche));
  const min = row.faixa_minima == null ? undefined : Number(row.faixa_minima) / 1000;
  const max = row.faixa_maxima == null ? undefined : Number(row.faixa_maxima) / 1000;
  const name = user.nome || 'Investidor EloLink';

  return {
    id: String(row.usuario_id),
    backendProfileId: String(row.id),
    name,
    handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
    role: 'investor',
    headline: row.tipo_investidor || 'Investidor',
    avatar: DEFAULT_AVATAR,
    location: profileLocation(row.cidade, row.uf),
    niches: segments,
    experience: [],
    bio: row.tese_investimento || '',
    verified: false,
    fundName: row.tipo_investidor || undefined,
    ticketRange: min == null || max == null ? undefined : { min, max },
    thesis: row.tese_investimento || undefined,
    preferredStages: [],
    averageRating: 0,
    reviewsCount: 0,
    reviews: [],
    portfolioItems: [],
  };
}

export async function fetchProfilesFromApi(): Promise<UserProfile[]> {
  const [startups, investors] = await Promise.all([
    requestApi<Record<string, any>[]>('/api/startups'),
    requestApi<Record<string, any>[]>('/api/investidores'),
  ]);
  return [...startups.map(mapStartup), ...investors.map(mapInvestor)];
}

interface ApiPostRow {
  id: string;
  usuario_id: string;
  titulo?: string | null;
  conteudo: string;
  imagem_url?: string | null;
  criado_em?: string | null;
  usuarios?: {
    id?: string;
    nome?: string;
    tipo?: string;
  } | null;
}

function mapPost(row: ApiPostRow, profilesById: Map<string, UserProfile>): Post {
  const authorId = String(row.usuario_id || row.usuarios?.id || '');
  const authorType = row.usuarios?.tipo === 'investidor' ? 'investor' : 'startup';
  const author = profilesById.get(authorId) || {
    id: authorId,
    name: row.usuarios?.nome || 'Membro EloLink',
    handle: `@${(row.usuarios?.nome || 'elolink').toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
    role: authorType,
    headline: authorType === 'investor' ? 'Investidor' : 'Startup',
    avatar: DEFAULT_AVATAR,
    location: '',
    niches: [],
    experience: [],
    bio: '',
    verified: false,
    averageRating: 0,
    reviewsCount: 0,
    reviews: [],
    portfolioItems: [],
  } satisfies UserProfile;

  return {
    id: String(row.id),
    author,
    title: row.titulo || undefined,
    type: author.role === 'investor' ? 'thesis' : 'opportunity',
    timestamp: formatRelativeTime(row.criado_em),
    content: row.conteudo,
    niche: author.niches[0] || 'AI & B2B SaaS',
    stage: author.stage,
    location: author.location,
    likes: 0,
    commentsCount: 0,
    sharesCount: 0,
    mediaUrl: row.imagem_url || undefined,
    mediaType: row.imagem_url ? 'image' : undefined,
    tags: [],
  };
}

export async function fetchPostsFromApi(profiles: UserProfile[]): Promise<Post[]> {
  const rows = await requestApi<ApiPostRow[]>('/api/posts');
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  return rows.map((row) => mapPost(row, profilesById));
}

export interface ApiPostChanges {
  title?: string | null;
  content?: string;
  imageUrl?: string | null;
}

export async function createPostInApi(post: {
  title?: string;
  content: string;
  imageUrl?: string;
}): Promise<void> {
  if (!post.content.trim()) {
    throw new Error('O conteúdo da publicação é obrigatório.');
  }

  await requestApi('/api/posts', {
    method: 'POST',
    body: JSON.stringify({
      ...(post.title?.trim() ? { titulo: post.title.trim() } : {}),
      conteudo: post.content.trim(),
      ...(post.imageUrl ? { imagem_url: post.imageUrl } : {}),
    }),
  });
}

export async function updatePostInApi(id: string, changes: ApiPostChanges): Promise<void> {
  await requestApi(`/api/posts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      titulo: changes.title?.trim() || null,
      conteudo: changes.content,
      imagem_url: changes.imageUrl?.trim() || null,
    }),
  });
}

export async function deletePostInApi(id: string): Promise<void> {
  await requestApi(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

function formatRelativeTime(value?: string | null): string {
  if (!value) return 'Agora';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Agora';
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return 'Agora mesmo';
  if (diffMinutes < 60) return `Há ${diffMinutes} min`;
  if (diffMinutes < 1440) return `Há ${Math.floor(diffMinutes / 60)}h`;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function formatClockTime(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export async function fetchEventsFromApi(): Promise<EventItem[]> {
  const rows = await requestApi<Record<string, any>[]>('/api/eventos');
  return rows.map((row) => {
    const date = row.data_evento ? new Date(row.data_evento) : null;
    return {
      id: String(row.id),
      title: row.titulo,
      category: 'Demo Day',
      organizer: row.organizador || 'EloLink',
      date: date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : '',
      time: formatClockTime(row.data_evento),
      location: row.localizacao || '',
      format: row.localizacao ? 'Presencial' : 'Online',
      bannerImage: DEFAULT_EVENT_BANNER,
      description: row.descricao || '',
      niches: [],
      rsvpsCount: Number(row.rsvps_count || 0),
      isUserRegistered: Boolean(row.is_user_registered),
      confirmedParticipants: [],
    };
  });
}

export async function fetchMatchedUserIdsFromApi(currentUser: UserProfile): Promise<string[]> {
  const matches = await requestApi<Record<string, any>[]>('/api/matchmaking/matches');
  return matches
    .map((match) => currentUser.role === 'startup'
      ? match.investidores?.usuario_id
      : match.startups?.usuario_id)
    .filter((id: unknown): id is string => typeof id === 'string');
}

export async function fetchChatThreadsFromApi(
  currentUser: UserProfile,
  profilesById: Map<string, UserProfile>
): Promise<ChatThread[]> {
  const rows = await requestApi<Record<string, any>[]>('/api/conversas/threads');
  return rows.map((row) => {
    const participantRow = row.participant || {};
    const participantId = String(participantRow.id || '');
    const participant = profilesById.get(participantId) || {
      id: participantId,
      backendProfileId: participantRow.profile_id,
      name: participantRow.name || 'Membro EloLink',
      handle: '@elolink',
      role: participantRow.role === 'investor' ? 'investor' : 'startup',
      headline: participantRow.fund_name || participantRow.company_name || '',
      avatar: DEFAULT_AVATAR,
      location: participantRow.location || '',
      niches: [],
      experience: [],
      bio: participantRow.bio || '',
      verified: false,
      averageRating: 0,
      reviewsCount: 0,
      reviews: [],
      portfolioItems: [],
    } satisfies UserProfile;

    const messages: ChatMessage[] = (row.messages || []).map((message: Record<string, any>) => ({
      id: String(message.id),
      senderId: String(message.sender_id),
      senderName: String(message.sender_id) === currentUser.id ? currentUser.name : participant.name,
      senderAvatar: String(message.sender_id) === currentUser.id ? currentUser.avatar : participant.avatar,
      timestamp: formatClockTime(message.sent_at),
      text: message.content,
      type: 'text',
    }));
    const lastMessage = messages[messages.length - 1];

    return {
      id: String(row.id),
      participant,
      lastMessage: lastMessage?.text || 'Conexão confirmada.',
      lastMessageTime: lastMessage?.timestamp || formatRelativeTime(row.match_date),
      unreadCount: 0,
      matchDate: formatRelativeTime(row.match_date),
      isMutualMatch: true,
      messages,
    };
  });
}

export async function registerInterestInApi(
  currentUser: UserProfile,
  target: UserProfile,
  action: 'curtiu' | 'passou'
): Promise<boolean> {
  if (!currentUser.backendProfileId || !target.backendProfileId) {
    throw new Error('Não foi possível identificar os perfis para registrar o interesse.');
  }

  const startupId = currentUser.role === 'startup'
    ? currentUser.backendProfileId
    : target.backendProfileId;
  const investorId = currentUser.role === 'investor'
    ? currentUser.backendProfileId
    : target.backendProfileId;
  const result = await requestApi<{ match: boolean }>('/api/matchmaking/interesse', {
    method: 'POST',
    body: JSON.stringify({ startup_id: startupId, investidor_id: investorId, acao: action }),
  });
  return result.match;
}

export async function sendMessageToApi(conversationId: string, content: string): Promise<ChatMessage> {
  const result = await requestApi<{ data: Record<string, any> }>('/api/conversas/mensagem', {
    method: 'POST',
    body: JSON.stringify({ conversa_id: conversationId, conteudo: content }),
  });
  const message = result.data;
  return {
    id: String(message.id),
    senderId: String(message.remetente_id),
    senderName: '',
    senderAvatar: DEFAULT_AVATAR,
    timestamp: formatClockTime(message.enviada_em),
    text: message.conteudo,
    type: 'text',
  };
}

export async function toggleEventParticipationInApi(_eventId: string, _registered: boolean): Promise<void> {
  throw new Error('A documentação atual da API não oferece inscrição ou cancelamento de participação em eventos.');
}

export async function createEventInApi(event: EventCreateData): Promise<void> {
  const startsAt = new Date(`${event.date}T${event.time || '00:00'}`);
  if (Number.isNaN(startsAt.getTime())) {
    throw new Error('Data ou horário do evento inválido.');
  }
  await requestApi('/api/eventos', {
    method: 'POST',
    body: JSON.stringify({
      titulo: event.title,
      descricao: event.description,
      data_evento: startsAt.toISOString(),
      localizacao: event.location,
      organizador: event.organizer,
    }),
  });
}

function splitLocation(value: string): { cidade: string; uf: string } {
  const parts = value.split('-').map((part) => part.trim());
  return { cidade: parts[0] || '', uf: parts[1] || '' };
}

export async function updateProfileInApi(
  current: UserProfile,
  updated: Partial<UserProfile>
): Promise<void> {
  if (updated.businessModelCanvas !== undefined) {
    throw new Error('A API atual ainda não oferece persistência completa do Business Model Canvas.');
  }
  if (updated.headline !== undefined && updated.headline !== current.headline) {
    throw new Error('A API atual ainda não oferece persistência do título de apresentação.');
  }
  if (updated.niches !== undefined && JSON.stringify(updated.niches) !== JSON.stringify(current.niches)) {
    throw new Error('A API atual ainda não oferece persistência dos segmentos do perfil.');
  }

  const location = updated.location ?? current.location;
  const { cidade, uf } = splitLocation(location);

  if (current.role === 'startup') {
    if (updated.name !== undefined && updated.name.trim() !== current.name) {
      throw new Error('A documentação atual da API não oferece alteração do nome do usuário.');
    }

    await requestApi('/api/startups', {
      method: 'POST',
      body: JSON.stringify({
        companyName: updated.companyName ?? current.companyName ?? current.name,
        stage: updated.stage ?? current.stage,
        targetAsk: updated.targetRound ?? current.targetRound,
        cidade,
        uf,
        bio: updated.bio ?? current.bio,
      }),
    });
    return;
  }

  if (
    (updated.thesis !== undefined && updated.thesis !== current.thesis)
    || (updated.bio !== undefined && updated.bio !== current.bio)
  ) {
    throw new Error('A documentação atual da API não oferece persistência da tese ou biografia do investidor.');
  }

  const ticketRange = updated.ticketRange ?? current.ticketRange;
  await requestApi('/api/investidores', {
    method: 'POST',
    body: JSON.stringify({
      name: updated.name ?? current.name,
      fundName: updated.fundName ?? current.fundName ?? current.name,
      faixa_minima: ticketRange ? Math.round(ticketRange.min * 1000) : null,
      faixa_maxima: ticketRange ? Math.round(ticketRange.max * 1000) : null,
      cidade,
      uf,
    }),
  });
}

export async function togglePostLikeInApi(): Promise<never> {
  throw new Error('A API atual ainda não oferece curtidas no feed.');
}

export async function addPostCommentInApi(): Promise<never> {
  throw new Error('A API atual ainda não oferece comentários no feed.');
}

export async function addReviewInApi(): Promise<never> {
  throw new Error('A API atual ainda não oferece avaliações de perfil.');
}

export type { PostCommentItem };
