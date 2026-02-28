
import React from 'react';
import { Signal, User, UnlockRequest, Reactions } from './types';
import { NOTIFICATION_SOUND } from './constants';

// Components
import TradeStats from './components/TradeStats';
import LoginPage from './components/LoginPage';
import UnlockPage from './components/UnlockPage';
import AdminPage from './components/AdminPage';
import SplashScreen from './components/SplashScreen';
import SuccessModal from './components/SuccessModal';
import Header from './components/Header';
import SignalCard from './components/SignalCard';
import PreviousSignals from './components/PreviousSignals';
import MarketTools from './components/MarketTools';
import Education from './components/Education';
import RiskCalculator from './components/RiskCalculator';
import UserProfile from './components/UserProfile';
import SupportSystem from './components/SupportSystem';
import PrivacyPolicy from './components/PrivacyPolicy';
import BrokerView from './components/BrokerView';
import CommunityChat from './components/CommunityChat';
import BroadcastBanner from './components/BroadcastBanner';

import Navbar, { TabType } from './components/Navbar';
import { History, BarChart3, TrendingUp, Globe, BookOpen, Bell, MessageSquare, Users, ShieldCheck, AlertCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { translations } from './translations';
import { ChatMessage, Broadcast } from './types';

const App = () => {
  const [user, setUser] = React.useState<User | null>(null);
  const [view, setView] = React.useState<'app' | 'admin'>('app');
  const [isAdminAuthOpen, setIsAdminAuthOpen] = React.useState(false);
  const [adminPin, setAdminPin] = React.useState('');
  const [adminPinError, setAdminPinError] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<TabType>('signal');
  const [unlockRequests, setUnlockRequests] = React.useState<UnlockRequest[]>([]);
  const [isSplashVisible, setIsSplashVisible] = React.useState(true);
  const [showSuccessModal, setShowSuccessModal] = React.useState(false);
  const [language, setLanguage] = React.useState<'en' | 'bn'>('en');
  const [theme, setTheme] = React.useState<'dark' | 'light'>('dark');
  
  const [signals, setSignals] = React.useState<Signal[]>([]);
  const [allUsers, setAllUsers] = React.useState<any[]>([]);
  const [supportTickets, setSupportTickets] = React.useState<any[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<any[]>([]);
  const [scheduledSignals, setScheduledSignals] = React.useState<any[]>([]);
  const [eduContent, setEduContent] = React.useState<any[]>([]);
  const [currentTime, setCurrentTime] = React.useState(new Date());
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [userReactions, setUserReactions] = React.useState<Record<string, string>>({});
  const [isPrivacyOpen, setIsPrivacyOpen] = React.useState(false);
  const [connectionStatus, setConnectionStatus] = React.useState<'connected' | 'disconnected' | 'connecting'>('connecting');
  
  const [chatMessages, setChatMessages] = React.useState<ChatMessage[]>([]);
  const [activeBroadcast, setActiveBroadcast] = React.useState<Broadcast | null>(null);
  const [activeUsers, setActiveUsers] = React.useState(0);
  const [pairStats, setPairStats] = React.useState<Record<string, number>>({});
  
  const socketRef = React.useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  
  // Track previous signal count for sound effect and notifications
  const prevSignalCount = React.useRef(0);

  // Hide splash screen after 2 seconds
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsSplashVisible(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // Request Notification Permission
  React.useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const sendNotification = (title: string, body: string) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: 'https://cdn-icons-png.flaticon.com/512/10310/10310237.png' });
    }
  };

  const connectWebSocket = () => {
    if (socketRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    
    socket.onopen = () => {
      console.log('WebSocket Connected');
      setConnectionStatus('connected');
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'INIT') {
          setSignals(data.signals || []);
          setAllUsers(data.users || []);
          setUnlockRequests(data.users || []); // Sync unlockRequests with server users
          setSupportTickets(data.tickets || []);
          setAuditLogs(data.logs || []);
          setScheduledSignals(data.scheduled || []);
          setEduContent(data.edu || []);
          setChatMessages(data.messages || []);
          setActiveBroadcast(data.broadcast || null);
          setActiveUsers(data.activeUsers || 0);
          setPairStats(data.pairStats || {});
          prevSignalCount.current = (data.signals || []).length;
        } else if (data.type === 'SIGNAL_UPDATE') {
          setSignals(data.signals);
          if (data.signals.length > prevSignalCount.current) {
            const latest = data.signals[0];
            sendNotification(`New Signal: ${latest.pair}`, `${latest.type} at ${latest.entryTime}`);
            const audio = new Audio(NOTIFICATION_SOUND);
            audio.play().catch(e => console.log('Audio play failed:', e));
          }
          prevSignalCount.current = data.signals.length;
        } else if (data.type === 'CHAT_UPDATE') {
          setChatMessages(data.messages);
        } else if (data.type === 'BROADCAST_UPDATE') {
          setActiveBroadcast(data.broadcast);
        } else if (data.type === 'ANALYTICS_UPDATE') {
          setActiveUsers(data.activeUsers);
          setPairStats(data.pairStats);
        } else if (data.type === 'USER_UPDATE') {
          setAllUsers(data.users);
          setUnlockRequests(data.users); // Sync unlockRequests with server users
        } else if (data.type === 'TICKET_UPDATE') {
          setSupportTickets(data.tickets);
        } else if (data.type === 'LOG_UPDATE') {
          setAuditLogs(data.logs);
        } else if (data.type === 'SCHEDULED_UPDATE') {
          setScheduledSignals(data.scheduled);
        } else if (data.type === 'EDU_UPDATE') {
          setEduContent(data.edu);
        }
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
      }
    };

    socket.onclose = () => {
      console.log('WebSocket Disconnected. Reconnecting...');
      setConnectionStatus('disconnected');
      socketRef.current = null;
      // Attempt to reconnect after 1 second
      if (!reconnectTimeoutRef.current) {
        reconnectTimeoutRef.current = setTimeout(connectWebSocket, 2000);
      }
    };

    socket.onerror = (error) => {
      // Only close if the socket is still open or connecting
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    };

    socketRef.current = socket;
  };

  React.useEffect(() => {
    // Splash Screen Timer
    const splashTimer = setTimeout(() => setIsSplashVisible(false), 2500);

    // 1. Load User
    const savedUser = localStorage.getItem('mushfiq_user');
    if (savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        // Removed auto-redirect to admin view on refresh
      } catch (e) { console.error(e); }
    }

    // 2. Load Signals from Local Storage
    const cachedSignals = localStorage.getItem('mushfiq_signals');
    if (cachedSignals) {
        try {
            const parsedSignals = JSON.parse(cachedSignals);
            setSignals(parsedSignals);
            prevSignalCount.current = parsedSignals.length;
        } catch (e) { console.error(e); }
    }

    // 3. Load Requests from Local Storage
    const cachedRequests = localStorage.getItem('mushfiq_requests');
    if (cachedRequests) {
        try {
            const parsedReqs = JSON.parse(cachedRequests);
            setUnlockRequests(parsedReqs);
        } catch (e) { console.error(e); }
    }

    // 4. Load User Reactions from Local Storage
    const cachedUserReactions = localStorage.getItem('mushfiq_user_reactions');
    if (cachedUserReactions) {
        try {
            setUserReactions(JSON.parse(cachedUserReactions));
        } catch (e) { console.error(e); }
    }

    // 5. WebSocket Connection
    connectWebSocket();

    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      clearTimeout(splashTimer);
      clearInterval(timer);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (socketRef.current) {
        socketRef.current.onclose = null; // Prevent reconnection on manual close
        socketRef.current.close();
      }
    };
  }, []);

  const sendMessage = (message: any) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(message));
    }
  };

  // --- REACTIVE APPROVAL & BLOCK CHECK ---
  React.useEffect(() => {
    if (user && unlockRequests.length > 0) {
        const myReq = unlockRequests.find(r => r.userId === user.id);
        if (myReq) {
            const shouldBeApproved = myReq.status === 'approved';
            const shouldBeBlocked = myReq.status === 'blocked';
            
            if (user.isApproved !== shouldBeApproved || user.isBlocked !== shouldBeBlocked) {
                const updatedUser = { 
                  ...user, 
                  isApproved: shouldBeApproved,
                  isBlocked: shouldBeBlocked 
                };
                setUser(updatedUser);
                localStorage.setItem('mushfiq_user', JSON.stringify(updatedUser));
            }
        }
    }
  }, [unlockRequests, user]);

  // Calculate Daily Stats
  const todayStr = currentTime.toISOString().split('T')[0];
  const stats = React.useMemo(() => {
    const dailySignals = signals.filter(s => s.date === todayStr);
    const wins = dailySignals.filter(s => s.status === 'win').length;
    const losses = dailySignals.filter(s => s.status === 'loss').length;
    return {
        total: wins + losses,
        wins,
        losses
    };
  }, [signals, todayStr]);

  // Effect to play sound when signals increase
  React.useEffect(() => {
    if (signals.length > prevSignalCount.current) {
        const audio = new Audio(NOTIFICATION_SOUND);
        audio.play().catch(() => {});
    }
    prevSignalCount.current = signals.length;
  }, [signals]);

  // --- LOCAL STORAGE HELPERS ---
  const saveSignals = (newSignals: Signal[]) => {
      setSignals(newSignals);
      localStorage.setItem('mushfiq_signals', JSON.stringify(newSignals));
  };

  const saveRequests = (newRequests: UnlockRequest[]) => {
      setUnlockRequests(newRequests);
      localStorage.setItem('mushfiq_requests', JSON.stringify(newRequests));
      sendMessage({ type: 'SET_USERS', users: newRequests });
  };

  const handleLogin = (newUser: User) => {
    const existingReq = unlockRequests.find(r => r.userId === newUser.id);
    if (existingReq) {
        if (existingReq.status === 'approved') newUser.isApproved = true;
        if (existingReq.status === 'blocked') newUser.isBlocked = true;
    }
    setUser(newUser);
    localStorage.setItem('mushfiq_user', JSON.stringify(newUser));
    // No auto-redirect to admin here either, let them use the portal button
  };

  const handleAdminPortalAccess = () => {
    if (!user?.isAdmin) return;
    setIsAdminAuthOpen(true);
  };

  const handleAdminPinSubmit = () => {
    if (adminPin === '13579') {
      setView('admin');
      setIsAdminAuthOpen(false);
      setAdminPin('');
      setAdminPinError(false);
    } else {
      setAdminPinError(true);
      setAdminPin('');
      setTimeout(() => setAdminPinError(false), 2000);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('mushfiq_user');
    setUser(null);
    setView('app');
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('mushfiq_user', JSON.stringify(updatedUser));
  };

  const handleNewTicket = (ticket: any) => {
    sendMessage({ type: 'NEW_TICKET', ticket });
  };

  const handleReplyTicket = (ticketId: string, reply: any, status?: string) => {
    sendMessage({ type: 'REPLY_TICKET', ticketId, reply, status });
  };

  const handleUidSubmit = (uid: string) => {
    if (!user) return;
    
    const newRequest: UnlockRequest = {
      userId: user.id,
      email: user.email,
      uid: uid,
      timestamp: new Date().toISOString(),
      status: 'pending'
    };
    
    const otherRequests = unlockRequests.filter(r => r.userId !== user.id);
    const updatedRequests = [...otherRequests, newRequest];
    
    saveRequests(updatedRequests);
    
    const updatedUser = { ...user, uid };
    setUser(updatedUser);
    localStorage.setItem('mushfiq_user', JSON.stringify(updatedUser));
    
    setShowSuccessModal(true);
  };

  const handleCopy = (signal: Signal) => {
    navigator.clipboard.writeText(signal.pair);
    setCopiedId(signal.id);
    setTimeout(() => setCopiedId(null), 2000);
    
    // Track pair usage
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'TRACK_PAIR', pair: signal.pair }));
    }
  };

  const handleReaction = (signalId: string, type: keyof Reactions) => {
      if (!user) return;

      const currentReaction = userReactions[signalId];
      const newUserReactions = { ...userReactions };

      if (currentReaction === type) {
          delete newUserReactions[signalId];
      } else {
          newUserReactions[signalId] = type;
      }

      setUserReactions(newUserReactions);
      localStorage.setItem('mushfiq_user_reactions', JSON.stringify(newUserReactions));

      sendMessage({
          type: 'REACTION',
          signalId,
          userId: user.id,
          reactionType: type
      });
  };

  if (isSplashVisible) return <SplashScreen />;

  if (!user) return <LoginPage onLogin={handleLogin} language={language} />;
  
  if (view === 'admin') 
    return <AdminPage 
              requests={unlockRequests} 
              signals={signals}
              eduContent={eduContent}
              auditLogs={auditLogs}
              supportTickets={supportTickets}
              scheduledSignals={scheduledSignals}
              currentUser={user}
              activeUsers={activeUsers}
              pairStats={pairStats}
              onUpdateUsers={saveRequests}
              onUpdateSignals={(newSignals) => {
                saveSignals(newSignals);
              }}
              onSendMessage={sendMessage}
              onSetBroadcast={(b) => sendMessage({ type: 'SET_BROADCAST', broadcast: b })}
              onBack={() => setView('app')} 
              onLogout={handleLogout} 
              language={language}
           />;

  if (!user.isApproved && !user.isAdmin) {
    const myRequest = unlockRequests.find(r => r.userId === user.id);
    return (
      <>
        <UnlockPage 
              user={user} 
              request={myRequest} 
              onSubmit={handleUidSubmit} 
              onLogout={handleLogout} 
              onAdmin={() => setView('admin')} 
              language={language}
        />
        {showSuccessModal && <SuccessModal onClose={() => setShowSuccessModal(false)} language={language} />}
      </>
    );
  }

  const latestSignal = signals.length > 0 ? signals[0] : null;
  const historySignals = signals.length > 1 ? signals.slice(1) : [];

  return (
    <div className={`flex flex-col h-screen text-slate-100 font-inter overflow-hidden transition-colors duration-500 ${theme === 'dark' ? 'bg-slate-950' : 'bg-slate-50 text-slate-900'}`}>
      <Header 
        currentTime={currentTime} 
        onLogout={handleLogout} 
        language={language} 
        setLanguage={setLanguage}
        theme={theme}
        setTheme={setTheme}
      />

      <BroadcastBanner 
        broadcast={activeBroadcast} 
        onClose={() => setActiveBroadcast(null)} 
        language={language} 
      />

      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        language={language} 
        isAdmin={user?.isAdmin}
        onAdminPortal={handleAdminPortalAccess}
      />

      {/* Connection Status Indicator */}
      <div className="fixed top-4 right-4 z-[60] flex items-center gap-2 px-3 py-1.5 bg-slate-900/50 backdrop-blur-md rounded-full border border-slate-800 shadow-xl pointer-events-none">
        <div className={`w-2 h-2 rounded-full ${
          connectionStatus === 'connected' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 
          connectionStatus === 'connecting' ? 'bg-amber-500 animate-pulse' : 
          'bg-rose-500'
        }`}></div>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          {connectionStatus === 'connected' ? 'Live' : connectionStatus === 'connecting' ? 'Connecting' : 'Offline'}
        </span>
      </div>

      {/* Admin PIN Modal */}
      {isAdminAuthOpen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-2xl"
        >
          <div 
            className="w-full max-w-xs text-center"
          >
            <div className="w-20 h-20 bg-blue-600/10 text-blue-500 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-blue-500/20 shadow-2xl">
              <ShieldCheck size={40} />
            </div>
            <h2 className="text-2xl font-black mb-2 uppercase tracking-tight text-white">{translations[language].adminIdentity}</h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-10">{translations[language].enterPin}</p>
            
            <div className="space-y-6">
              <input 
                type="password" 
                autoFocus
                maxLength={5}
                placeholder="•••••"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdminPinSubmit()}
                className={`w-full h-20 bg-slate-900 border-2 rounded-3xl text-center text-3xl font-black tracking-[0.5em] focus:outline-none transition-all placeholder:text-slate-800 ${adminPinError ? 'border-rose-500 animate-shake' : 'border-slate-800 focus:border-blue-500'}`}
              />
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => {
                    setIsAdminAuthOpen(false);
                    setAdminPin('');
                  }}
                  className="h-14 bg-slate-900 hover:bg-slate-800 text-slate-400 font-black rounded-2xl text-xs uppercase tracking-widest border border-slate-800"
                >
                  {translations[language].cancel}
                </button>
                <button 
                  onClick={handleAdminPinSubmit}
                  className="h-14 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-2xl shadow-blue-600/30"
                >
                  {translations[language].unlock}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PrivacyPolicy 
        isOpen={isPrivacyOpen} 
        onClose={() => setIsPrivacyOpen(false)} 
        language={language} 
      />

      <main className="flex-1 flex flex-col relative overflow-hidden pb-16 md:pb-0">
        
        {/* VIEW: SIGNAL */}
        <section className={`flex-1 flex flex-col p-4 md:p-8 items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'signal' ? 'hidden' : ''}`}>
          <div className={`w-full max-w-4xl border rounded-[40px] overflow-hidden relative flex flex-col items-center justify-center p-6 md:p-12 min-h-[500px] shadow-2xl transition-colors ${theme === 'dark' ? 'bg-slate-900/40 border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className={`absolute top-0 left-0 w-full h-full z-0 ${theme === 'dark' ? 'bg-slate-950/50' : 'bg-slate-100/50'}`}></div>
            
            {user?.isBlocked ? (
              <div className="relative z-10 text-center p-8">
                <div className="w-20 h-20 bg-rose-500/10 text-rose-500 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-rose-500/20">
                  <AlertCircle size={40} />
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-4">
                  {language === 'en' ? 'Access Restricted' : 'অ্যাক্সেস সীমাবদ্ধ'}
                </h3>
                <p className="text-slate-500 text-sm font-medium max-w-xs mx-auto leading-relaxed">
                  {language === 'en' 
                    ? 'Your account has been blocked from viewing signals. Please contact support for more information.' 
                    : 'আপনার অ্যাকাউন্টটি সিগন্যাল দেখার জন্য ব্লক করা হয়েছে। আরও তথ্যের জন্য সাপোর্টে যোগাযোগ করুন।'}
                </p>
              </div>
            ) : (
              <>
                {latestSignal && (
                  <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] md:w-[600px] h-[300px] md:h-[600px] rounded-full blur-[100px] md:blur-[120px] opacity-20 z-0 ${latestSignal.type === 'CALL' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                )}

                {latestSignal ? (
                  <SignalCard 
                    latestSignal={latestSignal}
                    copiedId={copiedId}
                    handleCopy={handleCopy}
                    handleReaction={handleReaction}
                    userReactions={userReactions}
                    language={language}
                    onTrade={() => setActiveTab('broker')}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-6 text-slate-600 opacity-50">
                     <div className="w-20 h-20 md:w-24 md:h-24 border-4 border-slate-800 border-t-blue-500 rounded-full animate-spin"></div>
                     <h3 className="text-xl md:text-2xl font-black uppercase tracking-[0.3em] text-center">Waiting for Signals...</h3>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* VIEW: HISTORY */}
        <section className={`flex-1 flex flex-col p-4 md:p-8 max-w-4xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'history' ? 'hidden' : ''}`}>
          <div className={`border rounded-[32px] overflow-hidden flex flex-col h-full shadow-2xl transition-colors ${theme === 'dark' ? 'bg-slate-900/40 border-slate-800' : 'bg-white border-slate-200'}`}>
            <div className={`p-6 border-b flex items-center justify-between ${theme === 'dark' ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                    <History className="w-6 h-6 text-amber-400" />
                    <h2 className={`font-black text-lg tracking-widest uppercase ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Signal History</h2>
                </div>
                <span className="px-3 py-1 bg-slate-800 rounded-lg text-sm font-mono text-slate-400 font-bold">{historySignals.length} Records</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 custom-scrollbar">
              <PreviousSignals 
                historySignals={historySignals}
                handleCopy={handleCopy}
                copiedId={copiedId}
                language={language}
              />
            </div>
          </div>
        </section>

        {/* VIEW: MARKET */}
        <section className={`flex-1 flex flex-col relative animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'market' ? 'hidden' : ''}`}>
           <MarketTools language={language} />
        </section>

        {/* VIEW: BROKER */}
        <section className={`flex-1 flex flex-col relative animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden ${activeTab !== 'broker' ? 'hidden' : ''}`}>
           <BrokerView language={language} />
        </section>

        {/* VIEW: CHAT */}
        <section className={`flex-1 flex flex-col relative animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden p-4 md:p-8 ${activeTab !== 'chat' ? 'hidden' : ''}`}>
           <CommunityChat 
             messages={chatMessages}
             currentUser={user}
             language={language}
             onSendMessage={(text) => socketRef.current?.send(JSON.stringify({ 
               type: 'CHAT_MESSAGE', 
               payload: { userId: user.id, userName: user.name, text, isAdmin: user.isAdmin } 
             }))}
             isAdmin={user.isAdmin}
             onDeleteMessage={(id) => socketRef.current?.send(JSON.stringify({ type: 'DELETE_CHAT_MESSAGE', messageId: id }))}
           />
        </section>

        {/* VIEW: EDU */}
        <section className={`flex-1 flex flex-col relative animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'edu' ? 'hidden' : ''}`}>
           <Education language={language} eduContent={eduContent} />
        </section>

        {/* VIEW: STATS */}
        <section className={`flex-1 flex flex-col p-4 md:p-8 max-w-4xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'stats' ? 'hidden' : ''}`}>
           <div className={`border rounded-[32px] overflow-hidden flex flex-col h-full shadow-2xl transition-colors ${theme === 'dark' ? 'bg-slate-900/40 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className={`p-6 border-b flex items-center gap-3 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-slate-50'}`}>
                  <BarChart3 className="w-6 h-6 text-emerald-400" />
                  <h2 className={`font-black text-lg tracking-widest uppercase ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>Trading Performance</h2>
              </div>
              <div className="flex-1 p-6 md:p-10 flex flex-col gap-8 overflow-y-auto">
                 <TradeStats stats={stats} language={language} />
                 
                 {/* Chart Section */}
                 <div className={`p-6 rounded-3xl border ${theme === 'dark' ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                    <h4 className="text-slate-500 font-bold uppercase text-xs tracking-widest mb-6">Win Rate Trend</h4>
                    <div className="h-[200px] w-full">
                       {activeTab === 'stats' && (
                         <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={[
                              { name: 'Mon', win: 65 },
                              { name: 'Tue', win: 72 },
                              { name: 'Wed', win: 68 },
                              { name: 'Thu', win: 85 },
                              { name: 'Fri', win: 89 },
                            ]}>
                               <defs>
                                  <linearGradient id="colorWin" x1="0" y1="0" x2="0" y2="1">
                                     <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                     <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                  </linearGradient>
                               </defs>
                               <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'} vertical={false} />
                               <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                               <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                               <Tooltip 
                                  contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                                  itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                               />
                               <Area type="monotone" dataKey="win" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorWin)" />
                            </AreaChart>
                         </ResponsiveContainer>
                       )}
                    </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className={`border p-6 rounded-3xl transition-colors ${theme === 'dark' ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                       <h4 className="text-slate-500 font-bold uppercase text-xs tracking-widest mb-4">Win Probability</h4>
                       <div className="flex items-end gap-4">
                          <span className={`text-5xl font-black ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{stats.total > 0 ? ((stats.wins / stats.total) * 100).toFixed(1) : '0.0'}%</span>
                          <div className="flex-1 h-3 bg-slate-800 rounded-full overflow-hidden mb-2">
                             <div 
                               className="h-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)] transition-all duration-1000" 
                               style={{ width: `${stats.total > 0 ? (stats.wins / stats.total) * 100 : 0}%` }}
                             ></div>
                          </div>
                       </div>
                    </div>
                    <div className={`border p-6 rounded-3xl transition-colors ${theme === 'dark' ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                       <h4 className="text-slate-500 font-bold uppercase text-xs tracking-widest mb-4">Daily Volume</h4>
                       <div className="flex items-center justify-between">
                          <span className={`text-4xl font-black ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{stats.total} <span className="text-lg font-medium text-slate-600">Signals</span></span>
                          <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400">
                             <TrendingUp size={24} />
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </section>

        {/* VIEW: RISK CALC */}
        <section className={`flex-1 flex flex-col relative animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'calc' ? 'hidden' : ''}`}>
           <RiskCalculator language={language} />
        </section>

        {/* VIEW: PROFILE */}
        <section className={`flex-1 flex flex-col relative animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'profile' ? 'hidden' : ''}`}>
           <UserProfile user={user} onUpdateUser={handleUpdateUser} />
        </section>

        {/* VIEW: SUPPORT */}
        <section className={`flex-1 flex flex-col p-4 md:p-8 max-w-4xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-y-auto custom-scrollbar ${activeTab !== 'support' ? 'hidden' : ''}`}>
           <SupportSystem 
              tickets={supportTickets} 
              isAdmin={false} 
              currentUser={user} 
              onNewTicket={handleNewTicket} 
              onReply={handleReplyTicket} 
              language={language}
           />
        </section>
      </main>
    </div>
  );
};

export default App;
