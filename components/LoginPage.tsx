import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { ApiService } from '../ApiService';

const LoginPage = ({ onLogin }: { onLogin: () => void }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Database credentials check
    const res = await ApiService.login(username, password);
    if (res.success) {
      onLogin();
    } else {
      setError(res.message || 'Invalid credentials');
    }
  };
  
  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6 selection:bg-white selection:text-black">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-12">
          <div className="inline-flex p-4 rounded-3xl bg-zinc-900 border border-zinc-800 mb-6">
            <Lock className="text-zinc-400" size={32} />
          </div>
          <h1 className="text-3xl font-light tracking-tight text-white mb-2">Secure Access</h1>
          <p className="text-zinc-500 uppercase text-[10px] tracking-[0.3em]">Administrator Authentication</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-widest text-zinc-500 ml-1">Username</label>
            <input 
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-zinc-500 transition-all placeholder:text-zinc-700"
              placeholder="Enter username"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-widest text-zinc-500 ml-1">Password</label>
            <input 
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-zinc-500 transition-all placeholder:text-zinc-700"
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p className="text-red-500 text-xs text-center font-medium mt-2">{error}</p>}

          <button 
            type="submit"
            className="w-full mt-6 bg-white text-black font-semibold py-4 rounded-xl hover:bg-zinc-200 transition-all active:scale-[0.98]"
          >
            Enter Dashboard
          </button>
        </form>

        <p className="mt-8 text-center text-zinc-600 text-[10px] uppercase tracking-widest">
          Authorized personnel only
        </p>
      </motion.div>
    </div>
  );
};
export default LoginPage;
