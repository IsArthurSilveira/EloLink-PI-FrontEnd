import React, { useState, useEffect } from 'react';
import {
  UserProfile,
  Post,
  EventItem,
  AppNotification,
  ChatThread,
  ChatMessage,
  Review,
  EventCreateData,
  PostCommentItem
} from './types';
import { TopNavbar } from './components/TopNavbar';
import { FeedSection } from './components/FeedSection';
import { MatchSection } from './components/MatchSection';
import { EventsSection } from './components/EventsSection';
import { ChatSection } from './components/ChatSection';
import { ProfileSection } from './components/ProfileSection';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { NotificationToast } from './components/NotificationToast';
import { NewPostModal } from './components/NewPostModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { SettingsSection } from './components/SettingsSection';
import { LoginScreen } from './components/LoginScreen';
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal';
import { ChatbotWidget } from './components/ChatbotWidget';
import {
  ApiUser,
  clearApiSession,
  createEventInApi,
  createPostInApi,
  deletePostInApi,
  fetchChatThreadsFromApi,
  fetchEventsFromApi,
  fetchMatchedUserIdsFromApi,
  fetchPostsFromApi,
  fetchProfilesFromApi,
  getCurrentApiUser,
  hasApiSession,
  registerInterestInApi,
  sendMessageToApi,
  toAppRole,
  toggleEventParticipationInApi,
  updatePostInApi,
  updateProfileInApi,
} from './services/backendApi';
import { getProfileSetupTasks } from './utils/profileSetup';

const EMPTY_USER_PROFILE: UserProfile = {
  id: '',
  name: 'Carregando...',
  handle: '@elolink',
  role: 'startup',
  headline: '',
  avatar: '/assets/brand/elolink_logo_Elo_branco_1_059c311e.png',
  location: '',
  niches: [],
  experience: [],
  bio: '',
  verified: false,
  averageRating: 0,
  reviewsCount: 0,
  reviews: [],
  portfolioItems: [],
};

export default function App() {
  const [apiUser, setApiUser] = useState<ApiUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataLoadError, setDataLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [dataLoadAttempt, setDataLoadAttempt] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isProfileOnboardingOpen, setIsProfileOnboardingOpen] = useState(false);
  const [profileSetupIntent, setProfileSetupIntent] = useState<'edit' | 'canvas' | null>(null);

  // Navigation & View State
  const [activeTab, setActiveTab] = useState<'feed' | 'match' | 'events' | 'chat' | 'settings' | 'profile'>('feed');
  const [previousTab, setPreviousTab] = useState<'feed' | 'match' | 'events' | 'chat' | 'settings' | 'profile'>('feed');

  // Theme state
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Current logged in user and profiles from the EloLink API
  const [currentUser, setCurrentUser] = useState<UserProfile>(EMPTY_USER_PROFILE);
  const [viewingProfile, setViewingProfile] = useState<UserProfile>(EMPTY_USER_PROFILE);
  const [accountRole, setAccountRole] = useState<'admin' | 'investor' | 'startup'>('startup');

  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [postComments, setPostComments] = useState<Record<string, PostCommentItem[]>>({});
  const [events, setEvents] = useState<EventItem[]>([]);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [matchedUserIds, setMatchedUserIds] = useState<string[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const [isNewPostModalOpen, setIsNewPostModalOpen] = useState(false);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [theme]);

  // Restore the API session and validate it with the backend.
  useEffect(() => {
    if (!hasApiSession()) {
      setIsCheckingAuth(false);
      return;
    }

    let cancelled = false;
    getCurrentApiUser()
      .then(({ user }) => {
        if (cancelled) return;
        setApiUser(user);
        setIsAuthenticated(true);
        setAccountRole(toAppRole(user.tipo));
      })
      .catch(() => {
        if (cancelled) return;
        clearApiSession();
        setIsAuthenticated(false);
        setApiUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsCheckingAuth(false);
      });

    return () => { cancelled = true; };
  }, []);

  // Load only data that is currently served by the backend API.
  useEffect(() => {
    if (!apiUser) return;
    let cancelled = false;

    const loadApiData = async () => {
      setIsLoadingData(true);
      setDataLoadError('');
      try {
        const [dbProfiles, dbEvents] = await Promise.all([
          fetchProfilesFromApi(),
          fetchEventsFromApi(),
        ]);
        if (cancelled) return;
        const myProfile = dbProfiles.find(profile => profile.id === apiUser.id);
        if (!myProfile && apiUser.tipo !== 'admin') {
          throw new Error('Sua conta foi autenticada, mas o perfil não foi encontrado na API.');
        }
        const activeProfile: UserProfile = myProfile || {
          ...EMPTY_USER_PROFILE,
          id: apiUser.id,
          name: apiUser.nome,
          role: 'startup',
          headline: 'Administrador',
          backendProfileId: apiUser.perfil_id || undefined,
        };
        const onboardingKey = `elo-link-onboarding-dismissed:${apiUser.id}`;
        if (myProfile && getProfileSetupTasks(activeProfile).some(task => !task.complete) &&
          localStorage.getItem(onboardingKey) !== 'true') {
          setIsProfileOnboardingOpen(true);
        }
        setAccountRole(toAppRole(apiUser.tipo));

        const availableProfiles = myProfile ? dbProfiles : [...dbProfiles, activeProfile];
        setProfiles(availableProfiles);

        setCurrentUser(activeProfile);
        setViewingProfile(activeProfile);

        const profilesById = new Map<string, UserProfile>();
        availableProfiles.forEach(profile => profilesById.set(profile.id, profile));

        const [dbThreads, dbMatchedIds, dbPosts] = await Promise.all([
          fetchChatThreadsFromApi(activeProfile, profilesById),
          fetchMatchedUserIdsFromApi(activeProfile),
          fetchPostsFromApi(availableProfiles),
        ]);

        if (cancelled) return;

        setPosts(dbPosts);
        setPostComments({});
        setEvents(dbEvents);
        setThreads(dbThreads);
        setMatchedUserIds(dbMatchedIds);
        setActiveThreadId(dbThreads[0]?.id || '');
        setNotifications([]);
      } catch (error) {
        if (!cancelled) {
          setDataLoadError(error instanceof Error ? error.message : 'Erro inesperado ao carregar dados da API.');
        }
      } finally {
        if (!cancelled) setIsLoadingData(false);
      }
    };

    void loadApiData();

    return () => {
      cancelled = true;
    };
  }, [apiUser, dataLoadAttempt]);

  useEffect(() => {
    if (!apiUser || !currentUser.id || !['match', 'chat'].includes(activeTab)) return;
    let cancelled = false;

    const refreshMatchesAndConversations = async () => {
      try {
        const profilesById = new Map(profiles.map(profile => [profile.id, profile]));
        const [updatedThreads, updatedMatchedIds] = await Promise.all([
          fetchChatThreadsFromApi(currentUser, profilesById),
          fetchMatchedUserIdsFromApi(currentUser),
        ]);
        if (cancelled) return;
        setThreads(updatedThreads);
        setMatchedUserIds(updatedMatchedIds);
      } catch (error) {
        if (!cancelled) {
          console.error('Não foi possível atualizar matches e conversas:', error);
        }
      }
    };

    void refreshMatchesAndConversations();
    const intervalId = window.setInterval(() => {
      void refreshMatchesAndConversations();
    }, 8000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [apiUser, currentUser, profiles, activeTab]);

  const handleOpenProfilePage = (user: UserProfile) => {
    setProfileSetupIntent(null);
    setViewingProfile(user);
    setPreviousTab(activeTab === 'profile' ? 'feed' : activeTab);
    setActiveTab('profile');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLogout = async () => {
    clearApiSession();
    setApiUser(null);
    setIsAuthenticated(false);
    setCurrentUser(EMPTY_USER_PROFILE);
    setViewingProfile(EMPTY_USER_PROFILE);
    setProfiles([]);
    setPosts([]);
    setPostComments({});
    setEvents([]);
    setThreads([]);
    setMatchedUserIds([]);
    setNotifications([]);
    setIsProfileOnboardingOpen(false);
    setProfileSetupIntent(null);
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#06080F] text-zinc-200 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-purple-500/30 border-t-purple-500 animate-spin" />
        <p className="text-xs text-zinc-400">Verificando sessão...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen onLogin={(user) => {
      setApiUser(user);
      setAccountRole(toAppRole(user.tipo));
      setIsAuthenticated(true);
    }} />;
  }

  if (isLoadingData && !currentUser.id) {
    return (
      <div className="min-h-screen bg-[#06080F] text-zinc-200 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-purple-500/30 border-t-emerald-400 animate-spin" />
        <p className="text-xs text-zinc-400">Carregando dados do EloLink...</p>
      </div>
    );
  }

  if (dataLoadError) {
    return (
      <main className="min-h-screen bg-[#06080F] text-zinc-100 flex items-center justify-center p-6">
        <section className="w-full max-w-lg rounded-2xl border border-red-500/30 bg-[#0C0F1D] p-6">
          <h1 className="text-lg font-bold text-white">Não foi possível carregar os dados</h1>
          <p role="alert" className="mt-3 text-sm text-red-300">{dataLoadError}</p>
          <button
            type="button"
            onClick={() => setDataLoadAttempt(attempt => attempt + 1)}
            className="mt-5 rounded-xl bg-purple-600 px-4 py-2 text-sm font-bold text-white hover:bg-purple-500"
          >
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  const handleUpdateCurrentUser = async (updated: Partial<UserProfile>): Promise<boolean> => {
    try {
      await updateProfileInApi(currentUser, updated);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível salvar o perfil na API.');
      return false;
    }

    setCurrentUser(prev => ({ ...prev, ...updated }));
    setViewingProfile(prev => (prev.id === currentUser.id ? { ...prev, ...updated } : prev));
    setProfiles(prev => prev.map(p => p.id === currentUser.id ? { ...p, ...updated } : p));
    if (updated.name && apiUser) {
      setApiUser({ ...apiUser, nome: updated.name });
    }
    return true;
  };

  const dismissProfileOnboarding = () => {
    if (apiUser?.id) {
      localStorage.setItem(`elo-link-onboarding-dismissed:${apiUser.id}`, 'true');
    }
    setIsProfileOnboardingOpen(false);
  };

  const handleSaveOnboarding = async (updated: Partial<UserProfile>) => {
    const saved = await handleUpdateCurrentUser(updated);
    if (saved) dismissProfileOnboarding();
    return saved;
  };

  const openProfileSetup = (intent: 'edit' | 'canvas') => {
    setViewingProfile(currentUser);
    setPreviousTab('feed');
    setProfileSetupIntent(intent);
    setActiveTab('profile');
  };

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const triggerNotification = (notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif-${Date.now()}`,
      timestamp: 'Agora',
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);
    setActiveToast(newNotif);

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(notif.title, {
          body: notif.message,
          icon: notif.actorAvatar || '/favicon.ico'
        });
      } catch {
        // ignore
      }
    }
  };

  const refreshMatchData = async () => {
    const profilesById = new Map(profiles.map(profile => [profile.id, profile]));
    const [updatedThreads, updatedMatchedIds] = await Promise.all([
      fetchChatThreadsFromApi(currentUser, profilesById),
      fetchMatchedUserIdsFromApi(currentUser),
    ]);
    setThreads(updatedThreads);
    setMatchedUserIds(updatedMatchedIds);
    return updatedThreads;
  };

  const handleMutualMatch = async (matchedUser: UserProfile): Promise<boolean> => {
    try {
      const isMutualMatch = await registerInterestInApi(currentUser, matchedUser, 'curtiu');
      if (isMutualMatch) {
        const updatedThreads = await refreshMatchData();
        const matchedThread = updatedThreads.find(thread => thread.participant.id === matchedUser.id);
        if (matchedThread) setActiveThreadId(matchedThread.id);
        triggerNotification({
          title: 'Match mútuo confirmado',
          message: `Você e ${matchedUser.name} demonstraram interesse. O chat foi liberado.`,
          type: 'match',
          targetId: matchedUser.id,
          actorAvatar: matchedUser.avatar
        });
      } else {
        triggerNotification({
          title: 'Interesse registrado',
          message: `Seu interesse em ${matchedUser.name} foi enviado.`,
          type: 'match',
          targetId: matchedUser.id,
          actorAvatar: matchedUser.avatar
        });
      }
      return isMutualMatch;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível registrar o interesse.');
      return false;
    }
  };

  const handlePass = async (target: UserProfile) => {
    try {
      await registerInterestInApi(currentUser, target, 'passou');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível registrar sua decisão.');
    }
  };

  const handleOpenChatWith = (user: UserProfile) => {
    const thread = threads.find(t => t.participant.id === user.id);
    if (!thread) {
      setActionError('O chat fica disponível depois que o interesse for mútuo.');
      return;
    }
    setActiveThreadId(thread.id);
    setActiveTab('chat');
  };

  const handleSendMessage = async (threadId: string, messageData: Partial<ChatMessage>): Promise<boolean> => {
    if (messageData.type !== 'text' || !messageData.text?.trim()) {
      setActionError('A API do MVP aceita mensagens de texto; anexos e áudio ainda não estão disponíveis.');
      return false;
    }
    try {
      const savedMessage = await sendMessageToApi(threadId, messageData.text.trim());
      const newMessage = {
        ...savedMessage,
        senderName: currentUser.name,
        senderAvatar: currentUser.avatar,
      };
      setThreads(prev => prev.map(thread => thread.id === threadId
        ? {
            ...thread,
            lastMessage: newMessage.text || '',
            lastMessageTime: newMessage.timestamp,
            messages: [...thread.messages, newMessage],
          }
        : thread));
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível enviar a mensagem.');
      return false;
    }
  };

  const handleToggleLikePost = (postId: string) => {
    setActionError('A API atual ainda não oferece curtidas no feed.');
  };

  const handleAddComment = (postId: string, text: string) => {
    setActionError('A API atual ainda não oferece comentários no feed.');
  };

  const refreshPostsAfterMutation = async (successMessage: string) => {
    try {
      setPosts(await fetchPostsFromApi(profiles));
    } catch (error) {
      const details = error instanceof Error ? ` ${error.message}` : '';
      setActionError(`${successMessage}, mas não foi possível atualizar o feed.${details}`);
    }
  };

  const handleCreatePost = async (
    postData: Omit<Post, 'id' | 'timestamp' | 'likes' | 'commentsCount' | 'sharesCount'>
  ): Promise<boolean> => {
    try {
      await createPostInApi({
        title: postData.title,
        content: postData.content,
        imageUrl: postData.mediaUrl,
      });
      await refreshPostsAfterMutation('Publicação criada');
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível criar a publicação.');
      return false;
    }
  };

  const handleUpdatePost = async (
    postId: string,
    changes: { title: string; content: string; imageUrl: string }
  ): Promise<boolean> => {
    try {
      await updatePostInApi(postId, changes);
      setPosts((current) => current.map((post) => post.id === postId
        ? {
            ...post,
            title: changes.title.trim() || undefined,
            content: changes.content,
            mediaUrl: changes.imageUrl.trim() || undefined,
            mediaType: changes.imageUrl.trim() ? 'image' : undefined,
          }
        : post));
      await refreshPostsAfterMutation('Publicação atualizada');
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível atualizar a publicação.');
      return false;
    }
  };

  const handleDeletePost = async (postId: string): Promise<boolean> => {
    try {
      await deletePostInApi(postId);
      setPosts((current) => current.filter((post) => post.id !== postId));
      await refreshPostsAfterMutation('Publicação removida');
      return true;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível remover a publicação.');
      return false;
    }
  };

  const handleToggleRsvpEvent = async (eventId: string) => {
    const targetEvent = events.find(e => e.id === eventId);
    const currentlyRegistered = Boolean(targetEvent?.isUserRegistered);
    try {
      await toggleEventParticipationInApi(eventId, currentlyRegistered);
      setEvents(await fetchEventsFromApi());
      if (!currentlyRegistered && targetEvent) {
        triggerNotification({
          title: 'Inscrição confirmada',
          message: `Sua presença em "${targetEvent.title}" foi registrada.`,
          type: 'event',
          targetId: targetEvent.id,
        });
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível atualizar sua inscrição.');
    }
  };

  const handleCreateEvent = async (eventData: EventCreateData) => {
    try {
      await createEventInApi(eventData);
      setEvents(await fetchEventsFromApi());
      triggerNotification({
        title: 'Evento criado',
        message: `${eventData.title} foi adicionado à agenda.`,
        type: 'event',
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível criar o evento.');
    }
  };

  const handleAddReview = (targetUserId: string, reviewData: Omit<Review, 'id' | 'date'>) => {
    setActionError('A API atual ainda não oferece avaliações de perfil.');
  };

  const handleSimulateNewOpportunity = () => {
    const candidate = profiles.find(p => p.id !== currentUser.id);
    triggerNotification({
      title: 'Nova Oportunidade no Radar! ⚡',
      message: candidate
        ? `${candidate.name} está ativo no ecossistema EloLink com alta compatibilidade para o seu perfil.`
        : 'Confira as novas oportunidades disponíveis no Radar de Afinidade.',
      type: 'opportunity',
      targetId: candidate?.id,
      actorAvatar: candidate?.avatar
    });
  };

  const matchedProfiles = profiles.filter(
    p => p.id !== currentUser.id && (matchedUserIds.includes(p.id) || threads.some(t => t.participant.id === p.id))
  );

  const unreadChatCount = threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0);

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-[#06080F] text-zinc-100' : 'bg-[#0A0D18] text-zinc-100'}`}>

      <TopNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenProfile={handleOpenProfilePage}
        notifications={notifications}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        unreadChatCount={unreadChatCount}
      />

      {actionError && (
        <div className="fixed left-1/2 top-20 z-[100] flex w-[min(92vw,40rem)] -translate-x-1/2 items-start justify-between gap-4 rounded-xl border border-amber-500/40 bg-[#17120A] px-4 py-3 text-sm text-amber-100 shadow-xl">
          <p role="alert">{actionError}</p>
          <button type="button" onClick={() => setActionError('')} aria-label="Fechar aviso" className="text-amber-300 hover:text-white">×</button>
        </div>
      )}

      <main className={
        activeTab === 'chat'
          ? 'h-[calc(100dvh-64px)] md:h-[calc(100vh-64px)] overflow-hidden relative'
          : activeTab === 'feed'
          ? 'min-h-[calc(100vh-64px)] lg:h-[calc(100dvh-64px)] pb-16 md:pb-6 lg:pb-0 overflow-visible lg:overflow-hidden relative'
          : 'min-h-[calc(100vh-64px)] pb-16 md:pb-6 relative'
      }>
        {activeTab === 'feed' && (
          <FeedSection
            posts={posts}
            postComments={postComments}
            events={events}
            notifications={notifications}
            currentUser={currentUser}
            allProfiles={profiles}
            onOpenProfile={handleOpenProfilePage}
            onOpenNewPostModal={() => setIsNewPostModalOpen(true)}
            onOpenProfileSetup={() => openProfileSetup('edit')}
            onOpenCanvasSetup={() => openProfileSetup('canvas')}
            onToggleLikePost={handleToggleLikePost}
            onUpdatePost={handleUpdatePost}
            onDeletePost={handleDeletePost}
            onAddComment={handleAddComment}
            onToggleRsvpEvent={handleToggleRsvpEvent}
            onNavigateToMatch={() => setActiveTab('match')}
            onConnectWithUser={handleMutualMatch}
            onOpenChatWith={handleOpenChatWith}
          />
        )}

        {activeTab === 'match' && (
          <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 lg:py-5 min-h-[calc(100vh-80px)] flex flex-col justify-center">
            <MatchSection
              currentUser={currentUser}
              allProfiles={profiles}
              matchedProfiles={matchedProfiles}
              onOpenProfile={handleOpenProfilePage}
              onMutualMatch={handleMutualMatch}
              onPass={handlePass}
              onOpenChatWith={handleOpenChatWith}
            />
          </div>
        )}

        {activeTab === 'events' && (
          <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
            <EventsSection
              events={events}
              currentUser={currentUser}
              onToggleRsvp={handleToggleRsvpEvent}
              onOpenProfile={handleOpenProfilePage}
              onOpenChatWithParticipant={(participantId) => {
                const user = profiles.find(p => p.id === participantId);
                if (user) handleOpenChatWith(user);
              }}
              isAdmin={accountRole === 'admin'}
              onCreateEvent={handleCreateEvent}
            />
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="w-full h-[calc(100dvh-128px)] md:h-full min-h-0 p-1 sm:p-2.5 overflow-hidden">
            <ChatSection
              threads={threads}
              activeThreadId={activeThreadId}
              onSelectThread={(id) => setActiveThreadId(id)}
              currentUser={currentUser}
              allProfiles={matchedProfiles}
              onStartNewChat={handleOpenChatWith}
              onSendMessage={handleSendMessage}
              onViewProfile={handleOpenProfilePage}
            />
          </div>
        )}

        {activeTab === 'profile' && (
          <ProfileSection
            profileUser={viewingProfile}
            currentUser={currentUser}
            posts={posts}
            allPosts={posts}
            onUpdateProfile={handleUpdateCurrentUser}
            onNavigateBack={() => setActiveTab(previousTab || 'feed')}
            onStartChat={handleOpenChatWith}
            onConnectUser={handleMutualMatch}
            onAddReview={handleAddReview}
            onLikePost={handleToggleLikePost}
            onAddComment={handleAddComment}
            onCreatePost={handleCreatePost}
            initialTab={profileSetupIntent === 'canvas' ? 'canvas' : 'about'}
            startInEditMode={profileSetupIntent !== null}
            onSetupIntentConsumed={() => setProfileSetupIntent(null)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsSection
            currentUser={currentUser}
            onUpdateCurrentUser={handleUpdateCurrentUser}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onTriggerNotification={triggerNotification}
          />
        )}
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        unreadChatCount={unreadChatCount}
      />

      <NewPostModal
        isOpen={isNewPostModalOpen}
        onClose={() => setIsNewPostModalOpen(false)}
        currentUser={currentUser}
        onSubmitPost={handleCreatePost}
      />

      {isProfileOnboardingOpen && (
        <ProfileOnboardingModal
          profile={currentUser}
          onSave={handleSaveOnboarding}
          onSkip={dismissProfileOnboarding}
        />
      )}

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllAsRead={() => {
          setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        }}
        onSelectNotification={(notif) => {
          setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
          setIsNotificationsOpen(false);
          if (notif.type === 'match') {
            setActiveTab('chat');
          } else if (notif.type === 'event') {
            setActiveTab('events');
          } else {
            setActiveTab('feed');
          }
        }}
        onSimulateNewOpportunity={handleSimulateNewOpportunity}
      />

      <NotificationToast
        notification={activeToast}
        onClose={() => setActiveToast(null)}
        onActionClick={(notif) => {
          if (notif.type === 'match') setActiveTab('chat');
          else if (notif.type === 'event') setActiveTab('events');
          else setActiveTab('feed');
        }}
      />

      <ChatbotWidget />

    </div>
  );
}
