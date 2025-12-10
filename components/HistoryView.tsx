import React from 'react';
import { Interaction } from '../types';
import { Clock, RefreshCw, MessageSquare } from 'lucide-react';

interface HistoryViewProps {
  interactions: Interaction[];
  onReuse: (prompt: string) => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ interactions, onReuse }) => {
  // Sort by newest first
  const sortedInteractions = [...interactions].sort((a, b) => {
    const timeA = a.createdAt?.seconds ?? 0;
    const timeB = b.createdAt?.seconds ?? 0;
    return timeB - timeA;
  });

  if (interactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <Clock className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg">No history found yet.</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 overflow-y-auto h-full bg-gray-950">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Clock className="w-6 h-6 text-blue-500" />
          Interaction History
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedInteractions.map((interaction) => (
            <div 
              key={interaction.id} 
              className="bg-gray-800/50 border border-gray-700 rounded-xl p-5 flex flex-col hover:border-gray-600 transition-colors shadow-lg"
            >
              <div className="flex items-center justify-between mb-3 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  {interaction.createdAt?.seconds 
                    ? new Date(interaction.createdAt.seconds * 1000).toLocaleDateString() 
                    : 'Just now'}
                </span>
                <span className="bg-gray-700 px-2 py-0.5 rounded text-gray-300">
                  {interaction.metadata?.model || 'AI'}
                </span>
              </div>

              <div className="mb-4 flex-1">
                <h3 className="text-white font-medium mb-2 line-clamp-2">
                  {interaction.prompt}
                </h3>
                <p className="text-gray-400 text-sm line-clamp-3">
                  {interaction.response}
                </p>
              </div>

              <button
                onClick={() => onReuse(interaction.prompt)}
                className="w-full mt-auto flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-lg transition-colors text-sm font-medium"
              >
                <RefreshCw className="w-4 h-4" />
                Re-use Prompt
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HistoryView;
