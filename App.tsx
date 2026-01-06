
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppState } from './types';
import { useVideoBuffer } from './hooks/useVideoBuffer';
import Sidebar from './components/Sidebar';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.INITIALIZING);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  
  // Timeline state
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const replayVideoRef = useRef<HTMLVideoElement>(null);

  const { 
    startRecording, 
    stopRecording, 
    generateReplay, 
    replayUrl, 
    clearReplayAndRestart, 
    isRecording,
    hasData
  } = useVideoBuffer(stream);

  useEffect(() => {
    async function initCamera() {
      try {
        let mediaStream: MediaStream;
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' },
            audio: true
          });
        } catch (audioErr) {
          console.warn("Audio access failed, falling back to video-only:", audioErr);
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' },
            audio: false
          });
        }
        
        setStream(mediaStream);
        setAppState(AppState.LIVE);
      } catch (err: any) {
        console.error("Camera error:", err);
        let msg = "Please allow camera access in your browser settings to use this app.";
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          msg = "Camera permission was denied. Please check your browser's site settings and reload.";
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          msg = "No camera hardware was found on this device.";
        }
        setError(msg);
        setAppState(AppState.ERROR);
      }
    }
    initCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (liveVideoRef.current && stream && appState === AppState.LIVE) {
      liveVideoRef.current.srcObject = stream;
    }
  }, [stream, appState]);

  // Apply playback speed and pause state to video element
  useEffect(() => {
    if (replayVideoRef.current) {
      replayVideoRef.current.playbackRate = playbackSpeed;
      if (isPaused) {
        replayVideoRef.current.pause();
      } else {
        replayVideoRef.current.play().catch(e => console.error("Playback failed:", e));
      }
    }
  }, [playbackSpeed, appState, replayUrl, isPaused]);

  const handleToggleRecord = useCallback(async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  const handleToggleReplay = useCallback(async () => {
    if (appState === AppState.LIVE) {
      setIsProcessing(true);
      try {
        const url = await generateReplay();
        if (url) {
          setPlaybackSpeed(1); // Reset speed on new replay
          setIsPaused(false); // Ensure it starts playing
          setAppState(AppState.REPLAYING);
        }
      } catch (err) {
        console.error("Failed to generate replay:", err);
      } finally {
        setIsProcessing(false);
      }
    } else {
      clearReplayAndRestart();
      setAppState(AppState.LIVE);
      setIsPaused(false);
    }
  }, [appState, generateReplay, clearReplayAndRestart]);

  const cycleSpeed = useCallback(() => {
    const speeds = [1, 0.5, 0.25];
    const nextIndex = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIndex]);
  }, [playbackSpeed]);

  const handleDownload = useCallback(() => {
    if (!replayUrl) return;
    const a = document.createElement('a');
    a.href = replayUrl;
    const filename = `instant-replay-${new Date().getTime()}.mp4`;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [replayUrl]);

  const handleTimeUpdate = () => {
    if (replayVideoRef.current) {
      setCurrentTime(replayVideoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (replayVideoRef.current) {
      setDuration(replayVideoRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (replayVideoRef.current) {
      replayVideoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const togglePause = () => {
    if (appState === AppState.REPLAYING) {
      setIsPaused(!isPaused);
    }
  };

  return (
    <div className="flex h-screen w-screen bg-black overflow-hidden">
      {/* Main Content Area */}
      <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
        {/* Live View */}
        <video
          ref={liveVideoRef}
          autoPlay
          muted
          playsInline
          className={`absolute inset-0 w-full h-full object-cover -scale-x-100 transition-opacity duration-700 ${
            appState === AppState.LIVE ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Replay View - Automatically repeat the clip */}
        {appState === AppState.REPLAYING && replayUrl && (
          <div 
            className="absolute inset-0 w-full h-full z-10 animate-in fade-in zoom-in-95 duration-500 group cursor-pointer"
            onClick={togglePause}
          >
            <video
              ref={replayVideoRef}
              src={replayUrl}
              autoPlay
              loop
              playsInline
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              className="w-full h-full object-cover -scale-x-100"
            />
            
            {/* Pause/Play Overlay Indicator */}
            <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 pointer-events-none ${isPaused ? 'opacity-100' : 'opacity-0'}`}>
              <div className="bg-black/40 backdrop-blur-md p-8 rounded-full border border-white/20">
                <svg className="w-12 h-12 text-white fill-current" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/>
                </svg>
              </div>
            </div>

            <div className="absolute top-8 left-8 flex flex-col gap-2">
              <div className={`bg-emerald-600/90 backdrop-blur-md text-white px-5 py-2 rounded-2xl text-[12px] font-black tracking-widest flex items-center gap-3 shadow-2xl border border-white/20 transition-opacity ${isPaused ? 'opacity-50' : 'opacity-100'}`}>
                <span className={`w-2.5 h-2.5 bg-white rounded-full ${isPaused ? '' : 'animate-pulse shadow-[0_0_10px_white]'}`}></span>
                {isPaused ? 'PAUSED' : `AUTO REPLAY LOOP (30S) ${playbackSpeed !== 1 ? `@ ${playbackSpeed}x` : ''}`}
              </div>
            </div>
            
            {/* Minimal Timeline */}
            <div 
              className="absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end px-4 pb-3 transition-opacity duration-300 opacity-80 hover:opacity-100 z-20"
              onClick={(e) => e.stopPropagation()} // Prevent pause toggle when scrubbing
            >
              <div className="flex justify-between text-[10px] text-white/50 font-mono mb-1 px-1">
                <span>{currentTime.toFixed(1)}s</span>
                <span>{duration.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min="0"
                max={duration || 0}
                step="0.01"
                value={currentTime}
                onChange={handleSeek}
                className="w-full h-1 bg-white/20 rounded-full appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 transition-all timeline-scrubber"
              />
            </div>
            
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 bg-black/40 backdrop-blur-sm px-4 py-1 rounded-full text-[10px] text-white/60 font-medium tracking-tight">
              {isPaused ? 'Click to resume' : 'Click to pause'}
            </div>
          </div>
        )}

        {/* Processing State Overlay */}
        {isProcessing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-30 transition-all">
            <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
            <p className="text-emerald-400 font-bold tracking-widest text-xs uppercase">Preparing Replay...</p>
          </div>
        )}

        {/* HUD for Live/Recording */}
        {appState === AppState.LIVE && (
            <div className="absolute top-8 left-8 flex items-center gap-3 z-10 pointer-events-none">
              <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 px-3 py-1 rounded-md text-[10px] font-bold text-white flex items-center gap-1.5">
                LIVE FEED
              </div>
              {isRecording && (
                <div className="bg-red-600 px-3 py-1 rounded-md text-[10px] font-bold text-white flex items-center gap-1.5 shadow-lg shadow-red-900/30">
                  <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping"></span>
                  30S BUFFER ACTIVE
                </div>
              )}
            </div>
        )}

        {/* Initializing */}
        {appState === AppState.INITIALIZING && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950 z-30">
            <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            <p className="text-slate-400 font-medium">Starting camera...</p>
          </div>
        )}

        {/* Error */}
        {appState === AppState.ERROR && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950 p-6 z-40">
            <div className="max-w-md text-center p-8 bg-slate-900 rounded-3xl border border-red-500/30 shadow-2xl">
              <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold mb-2 text-white">Camera Error</h2>
              <p className="text-slate-400 mb-6 text-sm">{error}</p>
              <button 
                onClick={() => window.location.reload()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-semibold transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>

      <Sidebar 
        appState={appState} 
        onToggleReplay={handleToggleReplay}
        onToggleRecord={handleToggleRecord}
        isRecording={isRecording}
        hasData={hasData}
        playbackSpeed={playbackSpeed}
        onCycleSpeed={cycleSpeed}
        onDownload={handleDownload}
      />

      <style>{`
        .timeline-scrubber::-webkit-slider-thumb {
          appearance: none;
          width: 8px;
          height: 8px;
          background: #10b981;
          border-radius: 50%;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(16, 185, 129, 0.5);
        }
        .timeline-scrubber::-moz-range-thumb {
          width: 8px;
          height: 8px;
          background: #10b981;
          border-radius: 50%;
          cursor: pointer;
          border: none;
        }
      `}</style>
    </div>
  );
};

export default App;
