import React, { useState, useRef } from 'react';
import { Camera, Plus, Edit2, Trash2, ExternalLink, Minimize, Maximize, LogOut, Upload, Loader2, Settings, ChevronRight, Eye, EyeOff, Image as ImageIcon, Film, Video, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ApiService } from '../ApiService';
import { Photo, Display, AnimationType, ProgressPosition, DisplaySettings } from '../types';

const AdminPanel = ({ 
  photos, 
  setPhotos, 
  onLogout,
  animationType,
  setAnimationType,
  duration,
  setDuration,
  progressPosition,
  setProgressPosition,
  displays,
  currentDisplayId,
  onChangeDisplay,
  onCreateDisplay,
  onDeleteDisplay,
  onUpdateDisplayName,
  onUpdateSettings
}: { 
  photos: Photo[]; 
  setPhotos: React.Dispatch<React.SetStateAction<Photo[]>>; 
  onLogout: () => void;
  animationType: AnimationType;
  setAnimationType: (type: AnimationType) => void;
  duration: number;
  setDuration: (d: number) => void;
  progressPosition: ProgressPosition;
  setProgressPosition: (p: ProgressPosition) => void;
  displays: Display[];
  currentDisplayId: string;
  onChangeDisplay: (id: string) => void;
  onCreateDisplay: (name: string) => void;
  onDeleteDisplay: (id: string) => void;
  onUpdateDisplayName: (name: string) => void;
  onUpdateSettings: (settings: Partial<DisplaySettings>) => void;
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCreatingDisplay, setIsCreatingDisplay] = useState(false);
  const [isRenamingDisplay, setIsRenamingDisplay] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [renamingName, setRenamingName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  const [audioTracks, setAudioTracks] = useState<any[]>([]);
  const audioInputRef = useRef<HTMLInputElement>(null);
  
  // Load audio tracks when display changes
  React.useEffect(() => {
      ApiService.getAudioTracks(currentDisplayId).then(setAudioTracks);
  }, [currentDisplayId]);

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setIsUploading(true);
    const newTracks: any[] = [];

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
            const url = await ApiService.uploadAudio(file);
            const newTrack = {
                id: Math.random().toString(36).substring(7),
                url: url,
                isActive: true,
                order: audioTracks.length + i,
                uploadedAt: Date.now(),
                size: file.size,
                name: file.name,
                displayId: currentDisplayId
            };
            await ApiService.createAudioTrack(newTrack);
            newTracks.push(newTrack);
        } catch (e) {
            console.error('Upload failed', e);
            alert('Failed to upload audio');
        }
    }
    setAudioTracks([...audioTracks, ...newTracks]);
    setIsUploading(false);
    if (audioInputRef.current) audioInputRef.current.value = '';
  };

  const deleteAudio = async (id: string) => {
      if (!confirm('Delete this track?')) return;
      await ApiService.deleteAudioTrack(id);
      setAudioTracks(audioTracks.filter(t => t.id !== id));
  };

  const toggleAudioStatus = async (id: string) => {
      const track = audioTracks.find(t => t.id === id);
      if (!track) return;
      const updated = { ...track, isActive: !track.isActive };
      await ApiService.updateAudioTrack(updated);
      setAudioTracks(audioTracks.map(t => t.id === id ? updated : t));
  };
  
  const currentDisplay = displays.find(d => d.id === currentDisplayId);
  const audioEnabled = currentDisplay?.settings.audioEnabled !== false; // Default true if undefined

  const toggleDisplayAudio = () => {
       onUpdateSettings({ audioEnabled: !audioEnabled });
  };

  // --- Restored Methods ---
  const handleCreateDisplay = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDisplayName.trim()) {
      onCreateDisplay(newDisplayName.trim());
      setNewDisplayName('');
      setIsCreatingDisplay(false);
    }
  };

  const handleRenameDisplay = (e: React.FormEvent) => {
    e.preventDefault();
    if (renamingName.trim()) {
      onUpdateDisplayName(renamingName.trim());
      setRenamingName('');
      setIsRenamingDisplay(false);
    }
  };

  const startRenaming = () => {
      const current = displays.find(d => d.id === currentDisplayId);
      if (current) {
          setRenamingName(current.name);
          setIsRenamingDisplay(true);
      }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setIsUploading(true);
    const newPhotos: Photo[] = [];

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
            const { url, type } = await ApiService.uploadPhoto(file);
            const newPhoto: Photo = {
                id: Math.random().toString(36).substring(7),
                url: url,
                isActive: true,
                order: photos.length + i,
                uploadedAt: Date.now(),
                size: file.size,
                name: file.name,
                displayId: currentDisplayId,
                type: type,
            };
            await ApiService.createPhoto(newPhoto);
            newPhotos.push(newPhoto);
        } catch (e) {
            console.error('Upload failed for file', file.name, e);
            alert(`Failed to upload ${file.name}`);
        }
    }
    setPhotos([...photos, ...newPhotos]);
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const deletePhoto = async (id: string) => {
    if (!confirm('Are you sure you want to delete this photo?')) return;
    try {
      await ApiService.deletePhoto(id);
      setPhotos(photos.filter(p => p.id !== id));
    } catch (e) {
      alert('Failed to delete photo');
    }
  };

  const toggleStatus = async (id: string) => {
    const photo = photos.find(p => p.id === id);
    if (!photo) return;
    
    const updatedPhoto = { ...photo, isActive: !photo.isActive };
    try {
      await ApiService.updatePhoto(updatedPhoto);
      setPhotos(photos.map(p => p.id === id ? updatedPhoto : p));
    } catch (e) {
      alert('Failed to update status');
    }
  };

  const moveItem = async (id: string, direction: 'up' | 'down') => {
    const index = photos.findIndex(p => p.id === id);
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === photos.length - 1) return;

    const newPhotos = [...photos];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newPhotos[index], newPhotos[swapIndex]] = [newPhotos[swapIndex], newPhotos[index]];
    
    // Update order values
    const final = newPhotos.map((p, i) => ({ ...p, order: i }));
    setPhotos(final);
    
    try {
      await ApiService.saveOrder(final);
    } catch (e) {
      console.error('Failed to save order', e);
    }
  };

  const rotateItem = async (id: string) => {
    const photo = photos.find(p => p.id === id);
    if (!photo) return;
    const rotations: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];
    const currentIdx = rotations.indexOf((photo.rotation ?? 0) as 0 | 90 | 180 | 270);
    const nextRotation = rotations[(currentIdx + 1) % rotations.length];
    const updated = { ...photo, rotation: nextRotation };
    setPhotos(photos.map(p => p.id === id ? updated : p));
    try {
      await ApiService.rotatePhoto(id, nextRotation);
    } catch (e) {
      console.error('Failed to save rotation', e);
    }
  };

  const muteItem = async (id: string) => {
    const photo = photos.find(p => p.id === id);
    if (!photo) return;
    const newMuted = !photo.isMuted;
    const updated = { ...photo, isMuted: newMuted };
    setPhotos(photos.map(p => p.id === id ? updated : p));
    try {
      await ApiService.mutePhoto(id, newMuted);
    } catch (e) {
      console.error('Failed to save mute state', e);
    }
  };
  // ------------------------

  // ... (rest of methods)

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 sm:p-12 font-sans selection:bg-white selection:text-black">
      {/* ... header ... */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-12 gap-4">
        {/* ... existing header content ... */}
        <div>
          <h1 className="text-3xl font-light tracking-tight flex items-center gap-3">
            <Camera className="text-zinc-500" />
            Gallery Manager
          </h1>
          <p className="text-zinc-500 text-sm mt-1">Manage cinematic slideshow assets</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-end gap-3 w-full sm:w-auto">
           {/* TV Selector */}
           <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg p-1.5 px-3">
              <span className="text-[10px] uppercase tracking-widest text-zinc-500">Display:</span>
              <select 
                value={currentDisplayId}
                onChange={(e) => onChangeDisplay(e.target.value)}
                className="bg-transparent text-sm min-w-[150px] focus:outline-none"
              >
                {displays.map(d => (
                  <option key={d.id} value={d.id} className="bg-zinc-900">{d.name}</option>
                ))}
              </select>
              <button onClick={() => setIsCreatingDisplay(true)} className="p-1 hover:text-white text-zinc-400" title="New Display">
                <Plus size={14} />
              </button>
              <button onClick={startRenaming} className="p-1 hover:text-blue-400 text-zinc-400" title="Rename Display">
                <Edit2 size={14} />
              </button>
              {currentDisplayId !== 'default' && (
                <button onClick={() => onDeleteDisplay(currentDisplayId)} className="p-1 hover:text-red-500 text-zinc-400" title="Delete Display">
                  <Trash2 size={14} />
                </button>
              )}
           </div>
           
           <a 
             href={`/#slideshow?display=${currentDisplayId}`} 
             target="_blank" 
             rel="noopener noreferrer"
             className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
             title="Open Slideshow for this Display"
           >
             <ExternalLink size={16} />
           </a>

          <div className="flex items-center gap-3">
            <button 
              onClick={toggleFullscreen}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-sm transition-all"
            >
              {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
              {isFullscreen ? 'Exit Full' : 'Fullscreen'}
            </button>
            <button 
              onClick={onLogout}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-sm transition-all"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </header>
      
      {/* ... modals ... */}
      {isRenamingDisplay && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <form onSubmit={handleRenameDisplay} className="bg-zinc-900 p-6 rounded-2xl border border-zinc-700 w-full max-w-sm">
            <h3 className="text-lg font-medium mb-4">Rename Display</h3>
            <input 
              autoFocus
              type="text" 
              placeholder="Display Name"
              value={renamingName}
              onChange={e => setRenamingName(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 mb-4 focus:outline-none focus:border-zinc-500"
            />
            <div className="flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => setIsRenamingDisplay(false)}
                className="px-4 py-2 text-sm hover:text-white text-zinc-400"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 bg-white text-black text-sm font-medium rounded-lg hover:bg-gray-200"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {isCreatingDisplay && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <form onSubmit={handleCreateDisplay} className="bg-zinc-900 p-6 rounded-2xl border border-zinc-700 w-full max-w-sm">
            <h3 className="text-lg font-medium mb-4">Add New Display</h3>
            <input 
              autoFocus
              type="text" 
              placeholder="Display Name (e.g. Lobby TV)"
              value={newDisplayName}
              onChange={e => setNewDisplayName(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 mb-4 focus:outline-none focus:border-zinc-500"
            />
            <div className="flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => setIsCreatingDisplay(false)}
                className="px-4 py-2 text-sm hover:text-white text-zinc-400"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 bg-white text-black text-sm font-medium rounded-lg hover:bg-gray-200"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Column: Uploads & Settings */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
            <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
              <Upload size={18} className="text-zinc-400" />
              Upload Media
            </h2>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`
                group relative border-2 border-dashed border-zinc-800 rounded-xl p-8 
                flex flex-col items-center justify-center cursor-pointer 
                transition-all hover:border-zinc-500 hover:bg-zinc-800/50
                ${isUploading ? 'opacity-50 pointer-events-none' : ''}
              `}
            >
              {isUploading ? (
                <Loader2 className="animate-spin text-zinc-400 mb-2" />
              ) : (
                <div className="flex gap-2 mb-2">
                  <ImageIcon className="text-zinc-600 group-hover:text-zinc-200 transition-colors" size={20} />
                  <Film className="text-zinc-600 group-hover:text-zinc-200 transition-colors" size={20} />
                </div>
              )}
              <span className="text-xs text-zinc-500 text-center uppercase tracking-widest">
                {isUploading ? 'Uploading...' : 'Drop files or click'}
              </span>
              <input 
                type="file" 
                multiple 
                accept="image/*,video/mp4,video/webm,video/mov,video/avi,video/quicktime" 
                className="hidden" 
                ref={fileInputRef} 
                onChange={handleFileUpload}
              />
            </div>
            <div className="mt-6 text-[10px] text-zinc-600 uppercase tracking-widest leading-relaxed">
              <p>• Images: JPG, PNG, WEBP</p>
              <p>• Videos: MP4, WEBM, MOV</p>
              <p>• 16:9 aspect ratio preferred</p>
            </div>
          </div>
          
           {/* Audio Upload Card */}
           <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
            <h2 className="text-lg font-medium mb-1 flex items-center gap-2">
              <Settings size={18} className="text-zinc-400" />
              Audio
            </h2>
            <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-4">Music &amp; Video Sound</p>
            
            <div className="flex items-center justify-between mb-4">
               <div>
                 <span className="text-xs text-zinc-300">Enable Audio</span>
                 <p className="text-[10px] text-zinc-600 mt-0.5">Controls background music &amp; video sound</p>
               </div>
               <button 
                  onClick={toggleDisplayAudio}
                  className={`w-10 h-5 rounded-full transition-colors relative flex-shrink-0 ${audioEnabled ? 'bg-emerald-500' : 'bg-zinc-700'}`}
               >
                   <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${audioEnabled ? 'left-6' : 'left-1'}`} />
               </button>
            </div>

            <div 
              onClick={() => audioInputRef.current?.click()}
              className="border border-dashed border-zinc-800 rounded-xl p-4 flex items-center justify-center cursor-pointer hover:border-zinc-600 transition-colors"
            >
               <span className="text-xs text-zinc-500 uppercase tracking-widest">+ Add MP3</span>
               <input 
                type="file" 
                multiple 
                accept="audio/mp3" 
                className="hidden" 
                ref={audioInputRef} 
                onChange={handleAudioUpload}
              />
            </div>
            
            <div className="mt-4 space-y-2">
                {audioTracks.map(track => (
                    <div key={track.id} className="flex items-center justify-between bg-zinc-900 p-2 rounded-lg border border-zinc-800">
                        <span className="text-xs truncate max-w-[150px]" title={track.name}>{track.name}</span>
                        <div className="flex gap-1">
                            <button onClick={() => toggleAudioStatus(track.id)} className={`p-1 ${track.isActive ? 'text-emerald-500' : 'text-zinc-600'}`}>
                                {track.isActive ? <Eye size={12} /> : <EyeOff size={12} />}
                            </button>
                            <button onClick={() => deleteAudio(track.id)} className="p-1 text-zinc-600 hover:text-red-500">
                                <Trash2 size={12} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
          </div>

          {/* Settings Card */}
          <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
            <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
              <Settings size={18} className="text-zinc-400" />
              Settings
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-zinc-500">Animation Style</label>
                  <select 
                    value={animationType}
                    onChange={(e) => setAnimationType(e.target.value as AnimationType)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                  >
                    <option value="fade">Fade</option>
                    <option value="zoom">Cinematic Zoom</option>
                    <option value="slide-left">Slide Left</option>
                    <option value="slide-right">Slide Right</option>
                    <option value="slide-up">Slide Up</option>
                    <option value="slide-down">Slide Down</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-zinc-500">Duration (sec)</label>
                  <input 
                    type="number"
                    min="1"
                    max="60"
                    value={duration / 1000}
                    onChange={(e) => setDuration(Math.max(1, parseInt(e.target.value) || 5) * 1000)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

               <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-zinc-500">Progress Bar Position</label>
                 <div className="grid grid-cols-4 gap-2">
                  {(['top', 'bottom', 'left', 'right'] as const).map(pos => (
                    <button
                      key={pos}
                      onClick={() => setProgressPosition(pos)}
                      className={`
                        px-2 py-2 rounded-lg text-xs capitalize transition-all border
                        ${progressPosition === pos 
                          ? 'bg-zinc-800 text-white border-zinc-600' 
                          : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:border-zinc-700'}
                      `}
                    >
                      {pos}
                    </button>
                  ))}
                 </div>
               </div>
            </div>
          </div>
        </div>

        {/* Gallery Grid */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase tracking-widest px-4">
            <span>{photos.filter(p => p.type !== 'video').length} Images · {photos.filter(p => p.type === 'video').length} Videos</span>
            <span>Sorted by Order</span>
          </div>

          <AnimatePresence initial={false}>
            {photos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 border border-dashed border-zinc-900 rounded-3xl text-zinc-600">
                <ImageIcon size={48} className="mb-4 opacity-10" />
                <p>No images found in gallery</p>
              </div>
            ) : (
              <div className="space-y-3">
                {photos.map((photo, i) => (
                  <motion.div
                    key={photo.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`
                      group relative bg-zinc-900/40 border border-zinc-800/60 p-3 rounded-xl 
                      flex items-center gap-4 transition-all hover:bg-zinc-900 hover:border-zinc-700
                      ${!photo.isActive ? 'opacity-60' : ''}
                    `}
                  >
                    <div className="flex flex-col gap-1">
                      <button 
                        onClick={() => moveItem(photo.id, 'up')}
                        disabled={i === 0}
                        className="p-1 hover:text-white disabled:opacity-0"
                      >
                        <ChevronRight size={14} className="-rotate-90" />
                      </button>
                      <button 
                        onClick={() => moveItem(photo.id, 'down')}
                        disabled={i === photos.length - 1}
                        className="p-1 hover:text-white disabled:opacity-0"
                      >
                        <ChevronRight size={14} className="rotate-90" />
                      </button>
                    </div>

                    <div className="w-24 h-16 rounded-lg overflow-hidden bg-black flex-shrink-0 relative">
                      {photo.type === 'video' ? (
                        <>
                          <video
                            src={photo.url}
                            className="w-full h-full object-cover"
                            style={{ transform: `rotate(${photo.rotation ?? 0}deg)` }}
                            muted
                            preload="metadata"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                            <Video size={16} className="text-white" />
                          </div>
                        </>
                      ) : (
                        <img
                          src={photo.url}
                          className="w-full h-full object-cover transition-transform duration-300"
                          style={{ transform: `rotate(${photo.rotation ?? 0}deg)` }}
                          alt=""
                        />
                      )}
                      {/* Rotation badge */}
                      {(photo.rotation ?? 0) !== 0 && (
                        <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[8px] px-1 rounded">
                          {photo.rotation}°
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {photo.type === 'video' && (
                          <span className="text-[9px] uppercase tracking-widest bg-violet-500/20 text-violet-400 border border-violet-500/30 px-1.5 py-0.5 rounded">
                            Video
                          </span>
                        )}
                        <h3 className="text-sm font-medium truncate text-zinc-200">{photo.name || 'Untitled'}</h3>
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-[10px] text-zinc-500 uppercase tracking-widest">
                        <span>{(photo.size / 1024 / 1024).toFixed(2)} MB</span>
                        <span>{new Date(photo.uploadedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => rotateItem(photo.id)}
                        className="p-2 text-zinc-500 hover:text-amber-400 hover:bg-amber-400/10 rounded-lg transition-all"
                        title={`Rotate (${photo.rotation ?? 0}°)`}
                      >
                        <RotateCcw size={16} />
                      </button>
                      {/* Mute toggle — only for videos */}
                      {photo.type === 'video' && (
                        <button
                          onClick={() => muteItem(photo.id)}
                          className={`p-2 rounded-lg transition-all ${
                            photo.isMuted
                              ? 'text-red-400 bg-red-400/10 hover:bg-red-400/20'
                              : 'text-zinc-500 hover:text-sky-400 hover:bg-sky-400/10'
                          }`}
                          title={photo.isMuted ? 'Unmute video' : 'Mute video'}
                        >
                          {photo.isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                        </button>
                      )}
                      <button
                        onClick={() => toggleStatus(photo.id)}
                        className={`
                          flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs tracking-tighter transition-all
                          ${photo.isActive 
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500/20' 
                            : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700'}
                        `}
                      >
                        {photo.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                        <span className="hidden sm:inline">{photo.isActive ? 'Active' : 'Disabled'}</span>
                      </button>
                      
                      <button
                        onClick={() => deletePhoto(photo.id)}
                        className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
export default AdminPanel;
