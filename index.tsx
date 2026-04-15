import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { ApiService } from './ApiService';
import { Photo, Display, AnimationType, ProgressPosition, DisplaySettings } from './types';

// Components
import Slideshow from './components/Slideshow';
import AdminPanel from './components/AdminPanel';
import LoginPage from './components/LoginPage';
import DisplaySelector from './components/DisplaySelector';

const App = () => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentPath, setCurrentPath] = useState<'slideshow' | 'admin' | 'login' | 'selector'>('selector');
  
  // Settings State (derived from current display)
  const [animationType, setAnimationType] = useState<AnimationType>('zoom');
  const [duration, setDuration] = useState(7000);
  const [progressPosition, setProgressPosition] = useState<ProgressPosition>('bottom');
  
  // Display State
  const [displays, setDisplays] = useState<Display[]>([]);
  const [currentDisplayId, setCurrentDisplayId] = useState<string>('default');

  // Load initial data
  useEffect(() => {
    // Check Auth
    setIsAuthenticated(ApiService.getAuth());

    // Load Displays
    loadDisplays();

    // Check URL for display param in slideshow mode
    const params = new URLSearchParams(window.location.search);
    const urlDisplay = params.get('display');
    
    // Routing
    const handleHash = () => {
      const hash = window.location.hash;
      
      // Parse query params from hash if present (e.g. #slideshow?display=123)
      let hashDisplay = null;
      if (hash.includes('?')) {
          const queryString = hash.split('?')[1];
          const urlParams = new URLSearchParams(queryString);
          hashDisplay = urlParams.get('display');
      }

      if (hash.startsWith('#admin')) {
        setCurrentPath(ApiService.getAuth() ? 'admin' : 'login');
      } else if (hashDisplay || hash.startsWith('#slideshow')) {
        setCurrentPath('slideshow');
        if (hashDisplay) {
            setCurrentDisplayId(hashDisplay);
        }
      } else {
        // Default to selector if no specific route
        setCurrentPath('selector');
      }
    };

    window.addEventListener('hashchange', handleHash);
    handleHash();

    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Fetch photos and apply settings when display changes
  useEffect(() => {
    if (currentPath === 'slideshow' || currentPath === 'admin') {
       loadPhotos(currentDisplayId);
    }
    
    // Find settings for this display
    if (displays.length > 0) {
        const display = displays.find(d => d.id === currentDisplayId);
        if (display) {
            setAnimationType(display.settings.animation);
            setDuration(display.settings.duration);
            setProgressPosition(display.settings.position);
        }
    }
  }, [currentDisplayId, displays.length, currentPath]); 

  const loadDisplays = async () => {
    const list = await ApiService.getDisplays();
    if (list.length === 0) {
        // Create default if none
        const id = await ApiService.createDisplay('Default Display');
        const newList = await ApiService.getDisplays();
        setDisplays(newList);
    } else {
        setDisplays(list);
    }
  };

  const loadPhotos = async (displayId: string) => {
    const list = await ApiService.getPhotos(displayId);
    setPhotos(list);
  };

  const handleSelectDisplay = (id: string) => {
    setCurrentDisplayId(id);
    window.location.hash = `#slideshow?display=${id}`;
  };

  const handleCreateDisplay = async (name: string) => {
    const id = await ApiService.createDisplay(name);
    if (id) {
        await loadDisplays();
        setCurrentDisplayId(id);
    }
  };

  const handleDeleteDisplay = async (id: string) => {
    await ApiService.deleteDisplay(id);
    await loadDisplays();
    setCurrentDisplayId('default');
  };

  const updateDisplaySettings = async (updates: Partial<DisplaySettings>) => {
     const display = displays.find(d => d.id === currentDisplayId);
     if (!display) return;

     const newSettings = { ...display.settings, ...updates };
     const newDisplay = { ...display, settings: newSettings };

     // Optimistic update
     setDisplays(prev => prev.map(d => d.id === currentDisplayId ? newDisplay : d));
     
     // Update local state
     if (updates.animation) setAnimationType(updates.animation);
     if (updates.duration) setDuration(updates.duration);
     if (updates.position) setProgressPosition(updates.position);

     // API update
     await ApiService.updateDisplay(newDisplay);
  };

  const handleLogin = () => {
    setIsAuthenticated(true);
    ApiService.setAuth(true);
    setCurrentPath('admin');
    window.location.hash = '#admin';
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    ApiService.setAuth(false);
    setCurrentPath('login');
  };

  const enterAdmin = () => {
    window.location.hash = '#admin';
  };

  return (
    <div className="antialiased">
      {currentPath === 'selector' && (
        <DisplaySelector displays={displays} onSelect={handleSelectDisplay} />
      )}

      {currentPath === 'slideshow' && (
        <Slideshow 
          photos={photos} 
          onEnterAdmin={enterAdmin} 
          animationType={animationType}
          duration={duration}
          progressPosition={progressPosition}
        />
      )}
      
      {currentPath === 'login' && (
        <LoginPage onLogin={handleLogin} />
      )}

      {currentPath === 'admin' && isAuthenticated && (
        <AdminPanel 
          photos={photos} 
          setPhotos={setPhotos} 
          onLogout={handleLogout} 
          animationType={animationType}
          setAnimationType={(t) => updateDisplaySettings({ animation: t })}
          duration={duration}
          setDuration={(d) => updateDisplaySettings({ duration: d })}
          progressPosition={progressPosition}
          setProgressPosition={(p) => updateDisplaySettings({ position: p })}
          displays={displays}
          currentDisplayId={currentDisplayId}
          onChangeDisplay={setCurrentDisplayId}
          onCreateDisplay={handleCreateDisplay}
          onDeleteDisplay={handleDeleteDisplay}
          onUpdateDisplayName={(name) => {
              const display = displays.find(d => d.id === currentDisplayId);
              if (display) {
                  const updated = { ...display, name };
                  setDisplays(prev => prev.map(d => d.id === currentDisplayId ? updated : d));
                  ApiService.updateDisplay(updated);
              }
          }}
          onUpdateSettings={updateDisplaySettings}
        />
      )}
    </div>
  );
};

// --- Initial Render ---
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
