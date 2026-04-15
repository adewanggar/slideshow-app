export interface Photo {
  id: string;
  url: string;
  isActive: boolean;
  order: number;
  uploadedAt: number;
  size: number;
  name: string;
  displayId?: string;
  type?: 'image' | 'video';
  rotation?: 0 | 90 | 180 | 270;
  isMuted?: boolean; // per-video mute (only relevant for type='video')
}

export interface AudioTrack {
  id: string;
  url: string;
  isActive: boolean;
  order: number;
  uploadedAt: number;
  size: number;
  name: string;
  displayId?: string;
}

export type AnimationType = 'fade' | 'slide-left' | 'slide-right' | 'slide-up' | 'slide-down' | 'zoom';
export type ProgressPosition = 'top' | 'bottom' | 'left' | 'right';

export interface DisplaySettings {
  animation: AnimationType;
  duration: number;
  position: ProgressPosition;
  audioEnabled?: boolean;
  audioVolume?: number;
}

export interface Display {
  id: string;
  name: string;
  settings: DisplaySettings;
}

export interface AppState {
  photos: Photo[];
  isAuthenticated: boolean;
  currentPath: 'slideshow' | 'admin' | 'login';
}
