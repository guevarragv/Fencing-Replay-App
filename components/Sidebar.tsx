
import React from 'react';
import { AppState } from '../types';

interface SidebarProps {
  appState: AppState;
  onToggleReplay: () => void;
  onToggleRecord: () => void;
  isRecording: boolean;
  hasData: boolean;
  playbackSpeed: number;
  onCycleSpeed: () => void;
  onDownload: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  appState, 
  onToggleReplay, 
  onToggleRecord, 
  isRecording, 
  hasData,
  playbackSpeed,
  onCycleSpeed,
  onDownload
}) => {
  const isReplaying = appState === AppState.REPLAYING;
  const isInitializing = appState === AppState.INITIALIZING;

  return (
    <div className="w-20 h-full bg-slate-900 border-l border-slate-800 flex flex-col items-center py-8 shadow-2xl z-20">
      <div className="mb-10 flex flex-col items-center gap-1">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition-all duration-300 ${isRecording ? 'bg-red-600 shadow-red-900/40 animate-pulse' : 'bg-slate-800'}`}>
          <div className="w-3 h-3 bg-white rounded-full"></div>
        </div>
        <span className="text-[8px] font-black text-slate-500 tracking-widest uppercase mt-2">Buffer</span>
      </div>

      <div className="flex-1 flex flex-col items-center gap-10">
        {/* Record/Start Button */}
        {!isReplaying && (
          <button
            onClick={onToggleRecord}
            disabled={isInitializing}
            title={isRecording ? "Stop Recording" : "Start Live Recording"}
            className={`group relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl ${
              isRecording 
                ? 'bg-red-500 text-white scale-105' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white disabled:opacity-30'
            }`}
          >
            {isRecording ? (
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                  <path d="M6 6h12v12H6z"/>
              </svg>
            ) : (
              <svg className="w-6 h-6 fill-current translate-x-0.5" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            )}
            <span className="absolute -bottom-6 text-[8px] font-bold tracking-tighter text-slate-500">
              {isRecording ? 'STOP' : 'START'}
            </span>
          </button>
        )}

        {/* Pause/Replay Button */}
        <button
          onClick={onToggleReplay}
          disabled={isInitializing || (!isRecording && !isReplaying) || (!hasData && !isReplaying)}
          title={isReplaying ? "Resume Live" : "Pause & Replay Last 30s"}
          className={`group relative w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-xl ${
            isReplaying 
              ? 'bg-emerald-500 text-white hover:bg-emerald-400 scale-110 shadow-emerald-500/20' 
              : isRecording && hasData
                ? 'bg-blue-600 text-white hover:bg-blue-500 hover:scale-105 shadow-blue-500/20'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
          }`}
        >
          {isReplaying ? (
             <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
             </svg>
          ) : (
            <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
            </svg>
          )}
          
          <span className="absolute -bottom-6 text-[8px] font-bold tracking-tighter text-slate-500 group-hover:text-slate-300">
            {isReplaying ? 'RESUME' : 'PAUSE'}
          </span>

          {/* Active Glow Ring for Replay Ready */}
          {!isReplaying && isRecording && hasData && (
            <div className="absolute -inset-1 border-2 border-blue-400/50 rounded-[1.2rem] animate-pulse pointer-events-none"></div>
          )}
        </button>

        {/* Speed Toggle - Only visible during replay */}
        {isReplaying && (
          <button
            onClick={onCycleSpeed}
            title={`Speed: ${playbackSpeed}x`}
            className="group relative w-14 h-14 rounded-full bg-slate-800 border-2 border-slate-700 text-white flex flex-col items-center justify-center transition-all duration-300 hover:border-emerald-500 shadow-lg"
          >
            <span className="text-[14px] font-black leading-none">{playbackSpeed}x</span>
            <span className="absolute -bottom-6 text-[8px] font-bold tracking-tighter text-slate-500 uppercase">Speed</span>
          </button>
        )}

        {/* Download Button - Only visible during replay */}
        {isReplaying && (
          <button
            onClick={onDownload}
            title="Download Replay"
            className="group relative w-14 h-14 rounded-full bg-slate-800 border-2 border-slate-700 text-white flex items-center justify-center transition-all duration-300 hover:border-emerald-500 hover:text-emerald-500 shadow-lg"
          >
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
            </svg>
            <span className="absolute -bottom-6 text-[8px] font-bold tracking-tighter text-slate-500 uppercase">Save</span>
          </button>
        )}
      </div>

      <div className="mt-auto flex flex-col items-center gap-3">
        <div className="flex flex-col items-center gap-2">
            <div className={`w-2 h-2 rounded-full transition-colors duration-500 ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-slate-700'}`}></div>
            <span className={`text-[8px] font-bold uppercase vertical-text tracking-widest ${isRecording ? 'text-red-500' : 'text-slate-600'}`}>
                {isRecording ? 'RECORDING' : 'IDLE'}
            </span>
        </div>
        <span className="text-[10px] text-slate-400 font-bold font-mono tracking-tighter">30s</span>
      </div>
      
      <style>{`
        .vertical-text {
          writing-mode: vertical-rl;
          text-orientation: mixed;
        }
      `}</style>
    </div>
  );
};

export default Sidebar;
