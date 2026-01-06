
import { useState, useRef, useCallback, useEffect } from 'react';
import { VideoChunk } from '../types';

const SEGMENT_DURATION_MS = 30000; // Increased to 30s segments for longer replay

export const useVideoBuffer = (stream: MediaStream | null) => {
  const [replayUrl, setReplayUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [hasData, setHasData] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const currentChunksRef = useRef<Blob[]>([]);
  const previousChunksRef = useRef<Blob[]>([]);
  const segmentTimerRef = useRef<number | null>(null);
  const isTransitioningRef = useRef(false);

  const getSupportedMimeType = () => {
    const types = [
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return '';
  };

  const stopRecording = useCallback(() => {
    if (segmentTimerRef.current) {
      window.clearInterval(segmentTimerRef.current);
      segmentTimerRef.current = null;
    }

    return new Promise<void>((resolve) => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.onstop = () => {
          setIsRecording(false);
          resolve();
        };
        mediaRecorderRef.current.stop();
      } else {
        setIsRecording(false);
        resolve();
      }
    });
  }, []);

  const startRecording = useCallback(() => {
    if (!stream || isTransitioningRef.current) return;
    
    const mimeType = getSupportedMimeType();
    if (!mimeType) {
      console.error("No supported MediaRecorder mimeType found");
      return;
    }

    const createRecorder = () => {
      try {
        const recorder = new MediaRecorder(stream, { mimeType });
        
        // When a segment ends, move current to previous and start fresh
        previousChunksRef.current = [...currentChunksRef.current];
        currentChunksRef.current = [];

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            currentChunksRef.current.push(event.data);
            setHasData(true);
          }
        };

        recorder.start(1000); // Collect data every second
        mediaRecorderRef.current = recorder;
        setIsRecording(true);
      } catch (e) {
        console.error("Failed to start MediaRecorder:", e);
      }
    };

    // Initial start
    createRecorder();

    // Rotate segments every 30s to maintain a fresh header
    segmentTimerRef.current = window.setInterval(() => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
        createRecorder();
      }
    }, SEGMENT_DURATION_MS);

  }, [stream]);

  const generateReplay = useCallback(async () => {
    if (isTransitioningRef.current || !hasData) return null;
    isTransitioningRef.current = true;

    // Stop current recording and wait for final flush
    await stopRecording();

    // Combine previous and current segments to ensure we have at least 30s and a valid header
    const allChunks = [...previousChunksRef.current, ...currentChunksRef.current];
    
    if (allChunks.length === 0) {
      isTransitioningRef.current = false;
      return null;
    }

    const mimeType = getSupportedMimeType();
    const blob = new Blob(allChunks, { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    setReplayUrl(url);
    isTransitioningRef.current = false;
    return url;
  }, [stopRecording, hasData]);

  const clearReplayAndRestart = useCallback(() => {
    if (isTransitioningRef.current) return;
    
    if (replayUrl) {
      URL.revokeObjectURL(replayUrl);
      setReplayUrl(null);
    }
    
    currentChunksRef.current = [];
    previousChunksRef.current = [];
    setHasData(false);
    startRecording();
  }, [replayUrl, startRecording]);

  useEffect(() => {
    if (stream) {
      startRecording();
    }
    return () => {
      if (segmentTimerRef.current) window.clearInterval(segmentTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, [stream, startRecording]);

  return {
    startRecording,
    stopRecording,
    generateReplay,
    replayUrl,
    clearReplayAndRestart,
    isRecording,
    hasData
  };
};
