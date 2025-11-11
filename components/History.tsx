import React, { useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Transcript } from '../types';
import { Trash2, Copy, ChevronsUpDown, Clock, Calendar, X } from 'lucide-react';

const History: React.FC = () => {
  const [history, setHistory] = useLocalStorage<Transcript[]>('transcript-history', []);
  const [selectedTranscript, setSelectedTranscript] = useState<Transcript | null>(null);

  const deleteTranscript = (id: number) => {
    setHistory(prev => prev.filter(t => t.id !== id));
    if (selectedTranscript?.id === id) {
      setSelectedTranscript(null);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    setSelectedTranscript(null);
  };
  
  const copyTranscript = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  if (history.length === 0) {
    return (
      <div className="text-center text-gray-500 py-20">
        <h2 className="text-2xl font-semibold text-gray-300 mb-2">No Transcripts Yet</h2>
        <p>Your saved transcripts will appear here once you record something.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-white">Transcript History</h2>
        <button
          onClick={clearHistory}
          className="px-4 py-2 text-sm font-medium text-red-300 bg-red-900/50 hover:bg-red-900 rounded-md transition-colors flex items-center"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear All
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {history.map(transcript => (
          <div
            key={transcript.id}
            onClick={() => setSelectedTranscript(transcript)}
            className="bg-gray-800/50 p-5 rounded-lg border border-gray-700 cursor-pointer hover:border-teal-500 hover:bg-gray-800 transition-all group"
          >
            <p className="text-gray-300 line-clamp-3 mb-4">{transcript.text}</p>
            <div className="flex justify-between items-center text-xs text-gray-400 border-t border-gray-700 pt-3 mt-4">
              <span className="flex items-center">
                <Calendar className="mr-1.5 h-4 w-4" /> {new Date(transcript.createdAt).toLocaleDateString()}
              </span>
              <span className="flex items-center">
                <Clock className="mr-1.5 h-4 w-4" /> {formatTime(transcript.duration)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {selectedTranscript && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gray-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-gray-700">
            <header className="flex items-center justify-between p-4 border-b border-gray-700">
              <h3 className="text-lg font-semibold">Transcript Details</h3>
              <button onClick={() => setSelectedTranscript(null)} className="text-gray-400 hover:text-white">
                <X className="h-6 w-6" />
              </button>
            </header>
            <main className="p-6 overflow-y-auto flex-grow">
              <p className="whitespace-pre-wrap break-words text-gray-300">{selectedTranscript.text}</p>
            </main>
            <footer className="flex items-center justify-end p-4 border-t border-gray-700 space-x-4 bg-gray-800/50 rounded-b-2xl">
              <button
                onClick={() => copyTranscript(selectedTranscript.text)}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors flex items-center"
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </button>
              <button
                onClick={() => deleteTranscript(selectedTranscript.id)}
                className="px-4 py-2 text-sm font-medium text-red-300 bg-red-900/50 hover:bg-red-900 rounded-md transition-colors flex items-center"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};

export default History;
