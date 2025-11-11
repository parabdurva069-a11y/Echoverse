import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage, Blob } from '@google/genai';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Transcript } from '../types';
import { createBlob } from '../utils/audio';
import { Mic, Square, Save, AlertTriangle, Copy } from 'lucide-react';

// Define a type for the live session to avoid using `any`.
interface LiveSession {
  sendRealtimeInput(input: { media: Blob }): void;
  close(): void;
}

enum RecordingState {
  IDLE,
  RECORDING,
  STOPPED,
  ERROR,
}

const Recorder: React.FC = () => {
  const [recordingState, setRecordingState] = useState<RecordingState>(RecordingState.IDLE);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  const [, setHistory] = useLocalStorage<Transcript[]>('transcript-history', []);
  
  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      stopRecording();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMicPermission = async () => {
    try {
      mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      return true;
    } catch (err) {
      console.error('Microphone access denied:', err);
      setError('Microphone access is required to use the recorder. Please allow permission in your browser settings.');
      setRecordingState(RecordingState.ERROR);
      return false;
    }
  };

  const startRecording = useCallback(async () => {
    if (recordingState !== RecordingState.IDLE && recordingState !== RecordingState.STOPPED) return;
    
    setError(null);
    setCurrentTranscript('');
    setFinalTranscript('');
    setDuration(0);

    const hasPermission = await handleMicPermission();
    if (!hasPermission) return;

    setRecordingState(RecordingState.RECORDING);

    intervalRef.current = window.setInterval(() => {
      setDuration((prev) => prev + 1);
    }, 1000);

    try {
      // The API key is injected from the environment via Vite configuration.
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Cast window to `any` to support `webkitAudioContext` for Safari and older browsers.
      audioContextRef.current = new ((window as any).AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => console.log('Session opened.'),
          onmessage: (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              setCurrentTranscript((prev) => prev + text);
            }
            if (message.serverContent?.turnComplete) {
              setCurrentTranscript(current => {
                setFinalTranscript(final => final + current);
                return '';
              });
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Session error:', e);
            setError(`An API error occurred: ${e.message}. Please check your API key and network connection.`);
            setRecordingState(RecordingState.ERROR);
          },
          onclose: (e: CloseEvent) => {
            console.log('Session closed.');
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
        },
      });

      if (mediaStreamRef.current && audioContextRef.current) {
        mediaStreamSourceRef.current = audioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
        scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        
        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
          const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
          const pcmBlob = createBlob(inputData);
          if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then((session) => {
              session.sendRealtimeInput({ media: pcmBlob });
            });
          }
        };

        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
        scriptProcessorRef.current.connect(audioContextRef.current.destination);
      }

    } catch (e: any) {
      console.error(e);
      setError(`Failed to start recording: ${e.message}. Ensure your API key is correctly configured.`);
      setRecordingState(RecordingState.ERROR);
    }
  }, [recordingState]);

  const stopRecording = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => session.close());
      sessionPromiseRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    
    if (mediaStreamSourceRef.current) {
      mediaStreamSourceRef.current.disconnect();
      mediaStreamSourceRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if(recordingState === RecordingState.RECORDING){
        setRecordingState(RecordingState.STOPPED);
        setCurrentTranscript(current => {
            setFinalTranscript(final => (final + current).trim());
            return '';
        });
    }

  }, [recordingState]);

  const saveToHistory = () => {
    if (!finalTranscript) return;
    const newTranscript: Transcript = {
      id: Date.now(),
      text: finalTranscript,
      createdAt: new Date().toISOString(),
      duration: duration,
    };
    setHistory(prev => [newTranscript, ...prev]);
    setFinalTranscript('');
    setDuration(0);
    setRecordingState(RecordingState.IDLE);
  };
  
  const copyToClipboard = () => {
    if (!finalTranscript) return;
    navigator.clipboard.writeText(finalTranscript);
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full">
      <div className="w-full max-w-3xl bg-gray-800/50 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 border border-gray-700">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-white">Real-Time Transcription</h2>
          <p className="text-gray-400 mt-2">Press the button and start speaking.</p>
        </div>

        {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative flex items-start space-x-3">
                <AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0"/>
                <span className="text-sm">{error}</span>
            </div>
        )}

        <div className="relative flex flex-col items-center justify-center space-y-4">
            <div className="text-4xl font-mono tracking-wider text-teal-300">{formatTime(duration)}</div>
           <button
                onClick={recordingState === RecordingState.RECORDING ? stopRecording : startRecording}
                className={`relative flex items-center justify-center w-24 h-24 rounded-full transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-offset-2 focus:ring-offset-gray-800 ${
                recordingState === RecordingState.RECORDING 
                    ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500 animate-pulse' 
                    : 'bg-teal-500 hover:bg-teal-600 focus:ring-teal-400'
                }`}
            >
                {recordingState === RecordingState.RECORDING ? <Square className="w-10 h-10 text-white" /> : <Mic className="w-10 h-10 text-white" />}
            </button>
            <p className="text-gray-400 text-sm">
                {recordingState === RecordingState.RECORDING ? 'Recording...' : 'Tap to start'}
            </p>
        </div>

        <div className="bg-gray-900/70 rounded-lg p-4 min-h-[150px] max-h-[300px] overflow-y-auto border border-gray-700 relative">
            <p className="text-gray-300 whitespace-pre-wrap break-words">
                {finalTranscript}
                <span className="text-gray-500">{currentTranscript}</span>
                {recordingState === RecordingState.RECORDING && <span className="inline-block w-2 h-4 bg-teal-300 ml-1 animate-pulse"></span>}
            </p>
             {recordingState !== RecordingState.RECORDING && !finalTranscript && !currentTranscript && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <p className="text-gray-500">Your transcript will appear here...</p>
                </div>
            )}
        </div>

        {recordingState === RecordingState.STOPPED && finalTranscript && (
            <div className="flex flex-col sm:flex-row gap-4">
                <button
                    onClick={saveToHistory}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 focus:ring-offset-gray-800 transition-colors"
                >
                    <Save className="mr-2 h-5 w-5" />
                    Save to History
                </button>
                 <button
                    onClick={copyToClipboard}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 border border-gray-600 text-sm font-medium rounded-md shadow-sm text-gray-200 bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 focus:ring-offset-gray-800 transition-colors"
                >
                    <Copy className="mr-2 h-5 w-5" />
                    Copy Transcript
                </button>
            </div>
        )}

      </div>
    </div>
  );
};

export default Recorder;
