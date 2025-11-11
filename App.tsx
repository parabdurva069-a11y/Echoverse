import React from 'react';
import { HashRouter, Routes, Route, Link } from 'react-router-dom';
import Recorder from './components/Recorder';
import History from './components/History';
import { BookText, Mic } from 'lucide-react';

const App: React.FC = () => {
  return (
    <HashRouter>
      <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
        <header className="bg-gray-900/80 backdrop-blur-sm border-b border-gray-700 sticky top-0 z-50">
          <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                   <h1 className="text-2xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-teal-300 to-blue-500">
                    EchoVerse
                  </h1>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Link
                  to="/"
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                >
                  <Mic className="h-5 w-5 mr-2" />
                  Recorder
                </Link>
                <Link
                  to="/history"
                  className="flex items-center px-3 py-2 rounded-md text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                >
                  <BookText className="h-5 w-5 mr-2" />
                  History
                </Link>
              </div>
            </div>
          </nav>
        </header>
        <main className="flex-grow container mx-auto p-4 sm:p-6 lg:p-8">
          <Routes>
            <Route path="/" element={<Recorder />} />
            <Route path="/history" element={<History />} />
          </Routes>
        </main>
         <footer className="text-center p-4 text-xs text-gray-500">
            <p>Powered by Gemini. Built for real-time transcription.</p>
        </footer>
      </div>
    </HashRouter>
  );
};

export default App;
