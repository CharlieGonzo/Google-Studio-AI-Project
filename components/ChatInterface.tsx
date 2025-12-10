import React, { useState, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import { 
  LogOut, 
  MessageSquare, 
  Menu, 
  Clock,
  LayoutGrid
} from 'lucide-react';
import { 
  signOut, 
  subscribeToInteractions 
} from '../services/firebase';
import { Interaction } from '../types';
import ChatView from './ChatView';
import HistoryView from './HistoryView';

interface ChatInterfaceProps {
  user: User;
}

type ViewState = 'chat' | 'history';

const ChatInterface: React.FC<ChatInterfaceProps> = ({ user }) => {
  const [activeView, setActiveView] = useState<ViewState>('chat');
  const [allInteractions, setAllInteractions] = useState<Interaction[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>(crypto.randomUUID());
  const [initialPrompt, setInitialPrompt] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Fetch data globally for the dashboard
  useEffect(() => {
    const unsubscribe = subscribeToInteractions(user.uid, (data) => {
      setAllInteractions(data);
    });
    return () => unsubscribe();
  }, [user.uid]);

  // Filter for the current chat session
  const currentSessionInteractions = useMemo(() => {
    return allInteractions.filter(i => i.metadata?.sessionId === currentSessionId)
      .sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
  }, [allInteractions, currentSessionId]);

  const handleReuse = (prompt: string) => {
    setInitialPrompt(prompt);
    // Start a new session for the reused prompt
    setCurrentSessionId(crypto.randomUUID());
    setActiveView('chat');
    setIsMobileMenuOpen(false);
  };

  const handleNewChat = () => {
    setCurrentSessionId(crypto.randomUUID());
    setActiveView('chat');
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="flex h-screen bg-gray-900 overflow-hidden font-sans">
      
      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-gray-900 border-r border-gray-800 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-gray-800 flex items-center gap-3">
             <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <LayoutGrid className="w-5 h-5 text-white" />
             </div>
             <span className="font-bold text-xl text-white tracking-tight">FireChat</span>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 p-4 space-y-2">
            <button
              onClick={handleNewChat}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeView === 'chat' 
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' 
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span className="font-medium">AI Chat</span>
            </button>

            <button
              onClick={() => {
                setActiveView('history');
                setIsMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeView === 'history' 
                  ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' 
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <Clock className="w-5 h-5" />
              <span className="font-medium">History</span>
            </button>
          </nav>

          {/* User Profile */}
          <div className="p-4 bg-gray-800/50 m-4 rounded-xl border border-gray-700">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-lg">
                {user.displayName ? user.displayName[0].toUpperCase() : 'U'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user.displayName || 'User'}</p>
                <p className="text-xs text-gray-400 truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={() => signOut()}
              className="w-full flex items-center justify-center gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 py-2 rounded-lg transition-colors text-sm font-medium"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between p-4 bg-gray-900 border-b border-gray-800 z-20">
          <button onClick={() => setIsMobileMenuOpen(true)} className="text-gray-400">
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-bold text-white">FireChat</span>
          <div className="w-6" />
        </div>

        {/* View Router */}
        {activeView === 'chat' ? (
          <ChatView 
            user={user}
            sessionId={currentSessionId}
            currentInteractions={currentSessionInteractions}
            initialPrompt={initialPrompt}
            onClearInitialPrompt={() => setInitialPrompt('')}
          />
        ) : (
          <HistoryView 
            interactions={allInteractions} 
            onReuse={handleReuse} 
          />
        )}
      </main>

      {/* Overlay for mobile sidebar */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
};

export default ChatInterface;
