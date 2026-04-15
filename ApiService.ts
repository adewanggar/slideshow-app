import { Display, Photo } from './types';

const API_URL = 'api/photos.php';
const DISPLAYS_API_URL = 'api/displays.php';
const AUTH_KEY = 'slideshow_admin_auth';

export const ApiService = {
  getDisplays: async (): Promise<Display[]> => {
    try {
      const res = await fetch(DISPLAYS_API_URL);
      if (!res.ok) throw new Error('Failed to fetch displays');
      return await res.json();
    } catch (e) {
      console.error('Failed to load displays', e);
      return [];
    }
  },
  createDisplay: async (name: string): Promise<string | null> => {
    const res = await fetch(DISPLAYS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', name })
    });
    const data = await res.json();
    return data.id || null;
  },
  updateDisplay: async (display: Display) => {
    await fetch(DISPLAYS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', id: display.id, name: display.name, settings: display.settings })
    });
  },
  deleteDisplay: async (id: string) => {
    await fetch(DISPLAYS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id })
    });
  },
  getPhotos: async (displayId: string = 'default'): Promise<Photo[]> => {
    try {
      const res = await fetch(`${API_URL}?display_id=${displayId}`);
      if (!res.ok) throw new Error('Failed to fetch');
      return await res.json();
    } catch (e) {
      console.error('Failed to load photos', e);
      return [];
    }
  },
  uploadPhoto: async (file: File): Promise<{ url: string; type: 'image' | 'video' }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(API_URL, { method: 'POST', body: formData });
    if (!res.ok) throw new Error('Upload failed');
    const data = await res.json();
    return { url: data.url, type: data.type || 'image' };
  },
  createPhoto: async (photo: Photo) => {
    await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', photo })
    });
  },
  deletePhoto: async (id: string) => {
    await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id })
    });
  },
  updatePhoto: async (photo: Photo) => {
    await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', photo })
    });
  },
  rotatePhoto: async (id: string, rotation: 0 | 90 | 180 | 270) => {
    await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'rotate', id, rotation })
    });
  },
  mutePhoto: async (id: string, isMuted: boolean) => {
    await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mute', id, isMuted })
    });
  },
  saveOrder: async (photos: Photo[]) => {
    const orderData = photos.map(p => ({ id: p.id, order: p.order }));
    await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reorder', photos: orderData })
    });
  },
  
  // Audio Methods
  getAudioTracks: async (displayId: string = 'default'): Promise<any[]> => {
      try {
          const res = await fetch(`api/audio.php?display_id=${displayId}`);
          if (!res.ok) throw new Error('Failed to fetch audio');
          return await res.json();
      } catch (e) {
          console.error('Failed to load audio', e);
          return [];
      }
  },
  uploadAudio: async (file: File): Promise<string> => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('api/audio.php', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      return data.url;
  },
  createAudioTrack: async (track: any) => {
      await fetch('api/audio.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'create', track })
      });
  },
  deleteAudioTrack: async (id: string) => {
      await fetch('api/audio.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete', id })
      });
  },
  updateAudioTrack: async (track: any) => {
      await fetch('api/audio.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update', track })
      });
  },
  reorderAudioTracks: async (tracks: any[]) => {
      const orderData = tracks.map(t => ({ id: t.id, order: t.order }));
      await fetch('api/audio.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'reorder', tracks: orderData })
      });
  },

  setAuth: (val: boolean) => localStorage.setItem(AUTH_KEY, val ? 'true' : 'false'),
  getAuth: () => localStorage.getItem(AUTH_KEY) === 'true',
  login: async (username, password) => {
    try {
        const res = await fetch('api/auth.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'login', username, password })
        });
        return await res.json();
    } catch (e) {
        return { success: false, message: 'Network error' };
    }
  }
};
