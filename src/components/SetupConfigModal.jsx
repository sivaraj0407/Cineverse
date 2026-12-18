import { useState } from 'react';
import { X, KeyRound, Database, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import {
  getActiveFirebaseConfig,
  saveRuntimeFirebaseConfig,
  clearRuntimeFirebaseConfig,
  isFirebaseConfigured,
} from '../services/firebase';
import { getTmdbApiKey, saveRuntimeTmdbKey, isTmdbConfigured } from '../services/tmdb';

export default function SetupConfigModal({ isOpen, onClose }) {
  const activeFb = getActiveFirebaseConfig();
  const [tmdbKey, setTmdbKey] = useState(getTmdbApiKey());
  const [fbConfig, setFbConfig] = useState({
    apiKey: activeFb.apiKey || '',
    authDomain: activeFb.authDomain || '',
    projectId: activeFb.projectId || '',
    storageBucket: activeFb.storageBucket || '',
    messagingSenderId: activeFb.messagingSenderId || '',
    appId: activeFb.appId || '',
  });
  const [savedMsg, setSavedMsg] = useState('');

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    saveRuntimeTmdbKey(tmdbKey);

    if (fbConfig.apiKey.trim() && fbConfig.projectId.trim() && fbConfig.appId.trim()) {
      saveRuntimeFirebaseConfig({
        apiKey: fbConfig.apiKey.trim(),
        authDomain: fbConfig.authDomain.trim() || `${fbConfig.projectId.trim()}.firebaseapp.com`,
        projectId: fbConfig.projectId.trim(),
        storageBucket: fbConfig.storageBucket.trim() || `${fbConfig.projectId.trim()}.appspot.com`,
        messagingSenderId: fbConfig.messagingSenderId.trim(),
        appId: fbConfig.appId.trim(),
      });
    }

    setSavedMsg('Configuration saved! Reloading app to apply connections...');
    setTimeout(() => {
      window.location.reload();
    }, 800);
  };

  const handleResetRuntime = () => {
    saveRuntimeTmdbKey('');
    clearRuntimeFirebaseConfig();
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto cine-glass rounded-2xl p-6 shadow-2xl border border-white/15">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          aria-label="Close configuration modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#7C3AED]/30 to-[#00D4FF]/20 border border-[#00D4FF]/30">
            <KeyRound className="w-6 h-6 text-[#00D4FF]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">API & Firebase Connection Setup</h2>
            <p className="text-xs text-slate-400">
              Configure via <code className="text-[#00D4FF]">.env</code> or paste keys here for instant browser testing.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-4">
          <div
            className={`p-3 rounded-xl border flex items-center gap-2.5 text-sm ${
              isTmdbConfigured()
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {isTmdbConfigured() ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>TMDB API: {isTmdbConfigured() ? 'Connected' : 'Missing Key'}</span>
          </div>
          <div
            className={`p-3 rounded-xl border flex items-center gap-2.5 text-sm ${
              isFirebaseConfigured
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {isFirebaseConfigured ? <Database className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>Firebase: {isFirebaseConfigured ? 'Connected' : 'Missing Config'}</span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-200 mb-1.5">
              TMDB API Key (v3) or Read Access Token
            </label>
            <input
              type="text"
              value={tmdbKey}
              onChange={(e) => setTmdbKey(e.target.value)}
              placeholder="Paste your TMDB API key..."
              className="cine-input text-sm"
            />
          </div>

          <div className="border-t border-white/10 pt-4">
            <h3 className="text-sm font-semibold text-slate-200 mb-3">Firebase Web App Credentials</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={fbConfig.apiKey}
                onChange={(e) => setFbConfig({ ...fbConfig, apiKey: e.target.value })}
                placeholder="Firebase API Key"
                className="cine-input text-sm"
              />
              <input
                type="text"
                value={fbConfig.projectId}
                onChange={(e) => setFbConfig({ ...fbConfig, projectId: e.target.value })}
                placeholder="Project ID"
                className="cine-input text-sm"
              />
              <input
                type="text"
                value={fbConfig.authDomain}
                onChange={(e) => setFbConfig({ ...fbConfig, authDomain: e.target.value })}
                placeholder="Auth Domain (project.firebaseapp.com)"
                className="cine-input text-sm"
              />
              <input
                type="text"
                value={fbConfig.appId}
                onChange={(e) => setFbConfig({ ...fbConfig, appId: e.target.value })}
                placeholder="App ID (1:...:web:...)"
                className="cine-input text-sm"
              />
              <input
                type="text"
                value={fbConfig.storageBucket}
                onChange={(e) => setFbConfig({ ...fbConfig, storageBucket: e.target.value })}
                placeholder="Storage Bucket (optional)"
                className="cine-input text-sm"
              />
              <input
                type="text"
                value={fbConfig.messagingSenderId}
                onChange={(e) => setFbConfig({ ...fbConfig, messagingSenderId: e.target.value })}
                placeholder="Messaging Sender ID (optional)"
                className="cine-input text-sm"
              />
            </div>
          </div>

          {savedMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm">
              {savedMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button type="button" onClick={handleResetRuntime} className="cine-btn-secondary text-xs">
              <RefreshCw className="w-3.5 h-3.5" /> Reset Saved Browser Keys
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="cine-btn-secondary text-sm">
                Cancel
              </button>
              <button type="submit" className="cine-btn-primary text-sm">
                Save & Connect
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
