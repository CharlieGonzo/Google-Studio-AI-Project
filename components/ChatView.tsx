import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { Send, Loader2, Bot, User as UserIcon, CloudSun } from 'lucide-react';
import { logInteraction } from '../services/firebase';
import { getGeminiResponse } from '../services/gemini';
import { fetchWeather } from '../services/external';
import { Interaction } from '../types';
import MarkdownRenderer from './MarkdownRenderer';

interface ChatViewProps {
  user: User;
  currentInteractions: Interaction[];
  sessionId: string;
  initialPrompt: string;
  onClearInitialPrompt: () => void;
}

const ChatView: React.FC<ChatViewProps> = ({ 
  user, 
  currentInteractions, 
  sessionId, 
  initialPrompt,
  onClearInitialPrompt 
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Handle re-use prompt from History
  useEffect(() => {
    if (initialPrompt) {
      setInputValue(initialPrompt);
      onClearInitialPrompt();
      if (textareaRef.current) textareaRef.current.focus();
    }
  }, [initialPrompt, onClearInitialPrompt]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentInteractions.length, isProcessing]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputValue]);

  const processMessage = async (text: string, contextData?: string) => {
    if (!text.trim() || isProcessing) return;
    
    setInputValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setIsProcessing(true);

    try {
      const history: string[] = [];
      currentInteractions.forEach(i => {
        history.push(i.prompt);
        history.push(i.response);
      });

      // If we have extra context (like weather), prepend it to the prompt for Gemini
      let finalPrompt = text;
      if (contextData) {
        finalPrompt = `${contextData}\n\nBased on this data, ${text}`;
      }

      const aiResponseText = await getGeminiResponse(finalPrompt, history);

      await logInteraction(
        user.uid,
        text, // Save the original user text
        aiResponseText,
        sessionId,
        currentInteractions.length === 0 ? text.slice(0, 30) : undefined
      );

    } catch (error) {
      console.error("Error in chat:", error);
      alert("Failed to send message.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWeatherCheck = async () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setLoadingWeather(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const weather = await fetchWeather(latitude, longitude);
          
          const weatherContext = `Current Weather Data (JSON): ${JSON.stringify(weather.current_weather)}`;
          const userQuery = "analyze the weather conditions and give me a witty, short report.";
          
          await processMessage(userQuery, weatherContext);
        } catch (err) {
          console.error(err);
          alert("Failed to fetch weather data from external API.");
        } finally {
          setLoadingWeather(false);
        }
      }, 
      (error) => {
        console.error("Geolocation Error:", error);
        setLoadingWeather(false);
        let errorMessage = "Unable to retrieve your location.";
        if (error.code === 1) errorMessage = "Location permission denied. Please allow location access.";
        if (error.code === 3) errorMessage = "Location request timed out.";
        alert(errorMessage);
      }, 
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  const handleSendMessage = () => processMessage(inputValue);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-950 relative">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
        {currentInteractions.length === 0 && !isProcessing ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 animate-fadeIn">
            <div className="w-16 h-16 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-blue-500/20">
              <Bot className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
              Ready to chat?
            </h2>
            <p className="text-gray-400 max-w-md mb-8">
              Ask me anything or use the tools below.
            </p>
            
            <button 
              onClick={handleWeatherCheck}
              disabled={loadingWeather}
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-blue-400 px-4 py-2 rounded-lg transition-all"
            >
              {loadingWeather ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudSun className="w-4 h-4" />}
              <span>Analyze Local Weather</span>
            </button>
          </div>
        ) : (
          <>
            {currentInteractions.map((interaction, idx) => (
              <React.Fragment key={interaction.id || idx}>
                {/* User Bubble */}
                <div className="flex gap-4 max-w-3xl mx-auto flex-row-reverse">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 bg-blue-600">
                    <UserIcon className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0 rounded-2xl p-4 shadow-sm bg-blue-600 text-white rounded-tr-none">
                     <p className="whitespace-pre-wrap">{interaction.prompt}</p>
                  </div>
                </div>

                {/* AI Bubble */}
                <div className="flex gap-4 max-w-3xl mx-auto">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 bg-green-600">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0 rounded-2xl p-4 shadow-sm bg-gray-800 text-gray-100 rounded-tl-none border border-gray-700">
                     <MarkdownRenderer content={interaction.response} />
                  </div>
                </div>
              </React.Fragment>
            ))}
            
            {isProcessing && (
              <div className="flex gap-4 max-w-3xl mx-auto">
                 <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center flex-shrink-0 mt-1 animate-pulse">
                    <Bot className="w-5 h-5 text-white" />
                 </div>
                 <div className="bg-gray-800 rounded-2xl rounded-tl-none p-4 border border-gray-700 flex items-center gap-2">
                   <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                   <span className="text-gray-400 text-sm">Thinking...</span>
                 </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-gray-900 border-t border-gray-800">
        <div className="max-w-3xl mx-auto relative">
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            className="w-full bg-gray-800 text-white rounded-xl pl-4 pr-12 py-3.5 focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none max-h-32 scrollbar-hide border border-gray-700 placeholder-gray-500"
            disabled={isProcessing}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isProcessing}
            className={`
              absolute right-2 bottom-2 p-2 rounded-lg transition-all duration-200
              ${!inputValue.trim() || isProcessing 
                ? 'text-gray-600 cursor-not-allowed' 
                : 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg'}
            `}
          >
            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatView;