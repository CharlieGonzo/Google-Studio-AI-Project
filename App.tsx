import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './services/firebase';
import Auth from './components/Auth';
import ChatInterface from './components/ChatInterface';
import { Loader2, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-950 text-white p-4">
        <div className="max-w-lg w-full bg-gray-900 border border-red-500/30 rounded-2xl p-8 shadow-2xl text-center">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold mb-4">Configuration Missing</h1>
          <p className="text-gray-400 mb-6">
            The application cannot start because the Firebase API keys are missing. 
            This usually happens when environment variables are not set.
          </p>
          <div className="bg-black/50 rounded-lg p-4 text-left text-sm font-mono text-gray-300 overflow-x-auto border border-gray-800">
             <p className="text-gray-500 mb-2"># Add these to your .env file:</p>
             <p>FIREBASE_API_KEY=...</p>
             <p>FIREBASE_AUTH_DOMAIN=...</p>
             <p>FIREBASE_PROJECT_ID=...</p>
             <p>...</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-900 text-white">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {user ? (
        <ChatInterface user={user} />
      ) : (
        <Auth />
      )}
    </div>
  );
};

export default App;
