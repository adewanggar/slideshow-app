import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ImageIcon, ChevronLeft, ChevronRight, Minimize, Maximize, Settings } from 'lucide-react';
import { Photo, AnimationType, ProgressPosition, AudioTrack } from '../types';
import { ApiService } from '../ApiService';

// ... (ProgressBar remains the same)

// Fix: Added photoId prop to handle internal re-animation identity to avoid 'key' prop issues on custom components in TypeScript
const ProgressBar = ({ duration, isPaused, photoId, position = 'bottom' }: { duration: number; isPaused: boolean; photoId: string; position?: ProgressPosition }) => {
  const isVertical = position === 'left' || position === 'right';
  
  const positionClasses = {
    top: 'top-0 left-0 w-full h-1',
    bottom: 'bottom-0 left-0 w-full h-1',
    left: 'left-0 top-0 h-full w-1',
    right: 'right-0 top-0 h-full w-1'
  };

  return (
    <div className={`absolute bg-white/20 z-50 ${positionClasses[position]}`}>
      <motion.div
        initial={isVertical ? { height: 0 } : { width: 0 }}
        animate={isVertical ? { height: isPaused ? 'unset' : '100%' } : { width: isPaused ? 'unset' : '100%' }}
        transition={{ duration: isPaused ? 0 : duration / 1000, ease: 'linear' }}
        key={`${photoId}-${isPaused ? 'paused' : 'running'}`}
        className="bg-white w-full h-full origin-top-left"
      />
    </div>
  );
};

// ... (Animation Variants remain the same)
const variants = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 }
  },
  'slide-left': {
    initial: { x: '100%' },
    animate: { x: 0 },
    exit: { x: '-100%' }
  },
  'slide-right': {
    initial: { x: '-100%' },
    animate: { x: 0 },
    exit: { x: '100%' }
  },
  'slide-up': {
    initial: { y: '100%' },
    animate: { y: 0 },
    exit: { y: '-100%' }
  },
  'slide-down': {
    initial: { y: '-100%' },
    animate: { y: 0 },
    exit: { y: '100%' }
  },
  zoom: {
    initial: { opacity: 0, scale: 1.1 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 1 }
  }
};

const Slideshow = ({ 
  photos, 
  onEnterAdmin, 
  animationType = 'zoom',
  duration = 7000,
  progressPosition = 'bottom'
}: { 
  photos: Photo[]; 
  onEnterAdmin: () => void; 
  animationType?: AnimationType;
  duration?: number;
  progressPosition?: ProgressPosition;
}) => {
  const activePhotos = photos.filter(p => p.isActive).sort((a, b) => a.order - b.order);
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Audio State
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioEnabled, setAudioEnabled] = useState(false); // Default false to prevent premature playback

  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  useEffect(() => {
     if (photos.length > 0 && photos[0].displayId) {
         const displayId = photos[0].displayId;
         
         // Fetch Settings FIRST
         ApiService.getDisplays().then(displays => {
             const display = displays.find(d => d.id === displayId);
             const enabled = display?.settings.audioEnabled !== false;
             setAudioEnabled(enabled);

             // Then fetch tracks
             ApiService.getAudioTracks(displayId).then(tracks => {
                 const active = tracks.filter(t => t.isActive).sort((a, b) => a.order - b.order);
                 setAudioTracks(active);
             });
         });
     }
  }, [photos]);

  useEffect(() => {
      // Audio playback logic
      if (audioRef.current && audioTracks.length > 0) {
          if (audioEnabled) {
              const currentUrl = audioTracks[currentTrackIndex].url;
              if (audioRef.current.src !== new URL(currentUrl, window.location.href).href) {
                 audioRef.current.src = currentUrl;
              }

              const playPromise = audioRef.current.play();
              if (playPromise !== undefined) {
                 playPromise.catch(error => {
                     console.log("Auto-play prevented", error);
                     setAutoplayBlocked(true);
                 });
              }
          } else {
              audioRef.current.pause();
              setAutoplayBlocked(false); // Clear blocked state if disabled
          }
      }
  }, [audioTracks, currentTrackIndex, audioEnabled]);

  const handleManualStart = () => {
      // Start background audio if available
      if (audioRef.current && audioEnabled) {
          audioRef.current.play().catch(e => console.error("Manual start audio failed", e));
      }
      // Unmute and play the current video if it's a video slide
      if (videoRef.current && audioEnabled) {
          videoRef.current.muted = false;
          videoRef.current.play().catch(e => console.error("Manual start video failed", e));
      }
      setAutoplayBlocked(false);
  };

  const handleTrackEnded = () => {
      setCurrentTrackIndex(prev => (prev + 1) % audioTracks.length);
  };

  // ... (rest of logic) ...

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const currentItem = activePhotos[index];
    const isVideo = currentItem?.type === 'video';
    // For videos, we don't use a fixed interval — the video's onEnded drives progression
    if (activePhotos.length === 0 || isPaused || isVideo) return;
    const timer = setInterval(() => {
      setIndex(prev => (prev + 1) % activePhotos.length);
    }, duration);
    return () => clearInterval(timer);
  }, [activePhotos.length, isPaused, duration, index]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex(p => (p + 1) % activePhotos.length);
      if (e.key === 'ArrowLeft') setIndex(p => (p - 1 + activePhotos.length) % activePhotos.length);
      if (e.key === ' ') setIsPaused(p => !p);
      if (e.key === 'f') toggleFullscreen();
      if (e.key === 'm') setAudioEnabled(prev => !prev); // Mute toggle
      if (e.key === 'a' && e.ctrlKey) onEnterAdmin();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activePhotos.length, onEnterAdmin]);

  // Reset video duration when slide changes — must be before any early returns!
  useEffect(() => {
    setVideoDuration(null);
  }, [index]);

  if (activePhotos.length === 0) {
    return (
      <div className="h-screen w-screen bg-black flex flex-col items-center justify-center text-zinc-500 font-light" onClick={onEnterAdmin}>
        <ImageIcon size={64} className="mb-4 opacity-20" />
        <p className="text-xl tracking-widest uppercase">No Photos Active</p>
        <button 
          onClick={onEnterAdmin}
          className="mt-8 px-6 py-2 border border-zinc-800 hover:border-zinc-500 text-zinc-500 hover:text-zinc-200 transition-all text-xs tracking-widest uppercase"
        >
          Manage Gallery
        </button>
      </div>
    );
  }

  const currentPhoto = activePhotos[index];
  const isCurrentVideo = currentPhoto?.type === 'video';

  const handleVideoEnd = () => {
    setIndex(prev => (prev + 1) % activePhotos.length);
  };

  const handleVideoLoaded = () => {
    if (videoRef.current) {
      setVideoDuration(videoRef.current.duration * 1000);
    }
    if (!isPaused && videoRef.current) {
      // Respect per-video isMuted setting
      const isVideoMuted = activePhotos[index]?.isMuted ?? false;
      videoRef.current.muted = isVideoMuted;
      videoRef.current.play().catch(() => {
        // Autoplay with audio blocked — fall back to muted autoplay and show overlay
        if (!isVideoMuted && videoRef.current) {
          videoRef.current.muted = true;
          videoRef.current.play().catch(() => {});
          setAutoplayBlocked(true);
        }
      });
    }
  };

  return (
    <div className={`fixed inset-0 bg-black group ${isFullscreen ? 'cursor-none' : 'cursor-default'}`}>
      <AnimatePresence>
        <motion.div
          key={currentPhoto.id}
          variants={isCurrentVideo ? variants['fade'] : variants[animationType]}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 1, ease: 'easeInOut' }}
          className="absolute inset-0 w-full h-full"
        >
          {(() => {
            const rot = currentPhoto.rotation ?? 0;
            const needsSwap = rot === 90 || rot === 270;

            // For 90/270: set portrait-sized box then rotate so it fills landscape screen.
            // Using position:fixed outer div (not overflow-hidden) means the viewport clips
            // naturally without pre-clipping the layout box before the transform runs.
            const mediaStyle: React.CSSProperties = needsSwap
              ? {
                  position: 'absolute',
                  width: '100vh',        // After rotate: becomes visual height = 100vh ✓
                  height: '100vw',       // After rotate: becomes visual width  = 100vw ✓
                  top: '50%',
                  left: '50%',
                  transform: `translate(-50%, -50%) rotate(${rot}deg)`,
                  objectFit: 'cover',
                }
              : {
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: rot === 180 ? 'rotate(180deg)' : undefined,
                };

            return isCurrentVideo ? (
              <video
                ref={videoRef}
                key={currentPhoto.id + '-video'}
                src={currentPhoto.url}
                style={mediaStyle}
                autoPlay
                muted={currentPhoto.isMuted ?? false}
                playsInline
                onEnded={handleVideoEnd}
                onLoadedMetadata={handleVideoLoaded}
              />
            ) : (
              <img
                src={currentPhoto.url}
                alt="Slideshow"
                style={mediaStyle}
              />
            );
          })()}
          {/* Subtle overlay for better cinematic look */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/40" />

        </motion.div>
      </AnimatePresence>

      <ProgressBar 
        duration={isCurrentVideo ? (videoDuration ?? duration) : duration} 
        isPaused={isPaused} 
        photoId={currentPhoto.id} 
        position={progressPosition} 
      />
      
      {/* Autoplay Blocked Overlay */}
      {autoplayBlocked && audioEnabled && (
          <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <button 
                  onClick={handleManualStart}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-8 py-4 rounded-2xl flex items-center gap-4 transition-all animate-pulse"
              >
                  <Settings size={24} className="animate-spin" />
                  <span className="uppercase tracking-widest text-sm font-medium">Click to Start Audio</span>
              </button>
          </div>
      )}

      {/* Audio Player */}
       {audioTracks.length > 0 && (
         <audio 
            ref={audioRef}
            onEnded={handleTrackEnded}
            onError={(e) => console.error("Audio error", e)}
         />
       )}

      {/* Hidden UI triggered by mouse movement or hovering */}
      {!isFullscreen && (
        <div className="absolute inset-0 flex items-center justify-between px-8 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <button 
            onClick={() => setIndex(p => (p - 1 + activePhotos.length) % activePhotos.length)}
            className="p-4 bg-black/20 backdrop-blur-md rounded-full text-white pointer-events-auto hover:bg-black/40 transition-colors"
          >
            <ChevronLeft size={32} />
          </button>
          <button 
            onClick={() => setIndex(p => (p + 1) % activePhotos.length)}
            className="p-4 bg-black/20 backdrop-blur-md rounded-full text-white pointer-events-auto hover:bg-black/40 transition-colors"
          >
            <ChevronRight size={32} />
          </button>
        </div>
      )}

      {!isFullscreen && (
        <div className="absolute top-8 right-8 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none flex items-center gap-3">
          <button 
            onClick={toggleFullscreen}
            className="p-3 bg-black/20 backdrop-blur-md rounded-full text-white pointer-events-auto hover:bg-black/40 transition-colors"
            title={isFullscreen ? "Exit Fullscreen (f)" : "Enter Fullscreen (f)"}
          >
            {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
          <button 
            onClick={onEnterAdmin}
            className="p-3 bg-black/20 backdrop-blur-md rounded-full text-white pointer-events-auto hover:bg-black/40 transition-colors"
            title="Admin Panel (Ctrl+A)"
          >
            <Settings size={20} />
          </button>
        </div>
      )}


    </div>
  );
};
export default Slideshow;
