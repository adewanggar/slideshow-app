import React from 'react';
import { Monitor } from 'lucide-react';
import { Display } from '../types';

interface DisplaySelectorProps {
  displays: Display[];
  onSelect: (id: string) => void;
}

const DisplaySelector = ({ displays, onSelect }: DisplaySelectorProps) => {
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 selection:bg-white selection:text-black">
      <div className="w-full max-w-4xl">
        <h1 className="text-3xl font-light tracking-tight text-white mb-12 text-center flex items-center justify-center gap-3">
          <Monitor className="text-zinc-500" />
          Select Display
        </h1>
        
        {displays.length === 0 ? (
           <div className="text-center text-zinc-500">
             <p>No displays configured.</p>
             <p className="text-sm mt-2">Please login to Admin Panel to create displays.</p>
           </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {displays.map(display => (
              <button
                key={display.id}
                onClick={() => onSelect(display.id)}
                className="aspect-square bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col items-center justify-center gap-4 hover:bg-zinc-800 hover:border-zinc-600 transition-all group"
              >
                <div className="p-4 rounded-full bg-black/50 group-hover:bg-black group-hover:scale-110 transition-all">
                  <Monitor size={32} className="text-zinc-400 group-hover:text-white" />
                </div>
                <span className="text-zinc-300 font-medium group-hover:text-white">{display.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DisplaySelector;
