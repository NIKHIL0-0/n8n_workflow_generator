import React, { useState, useEffect } from 'react';
import { Settings, X, Save, ShieldAlert, Cpu } from 'lucide-react';

interface SettingsProps {
  onClose: () => void;
  onSave: () => void;
}

export const SettingsPanel: React.FC<SettingsProps> = ({ onClose, onSave }) => {
  const [provider, setProvider] = useState<string>('mock');
  const [apiKey, setApiKey] = useState<string>('');
  const [url, setUrl] = useState<string>('http://localhost:11434');
  const [model, setModel] = useState<string>('qwen2.5-coder:7b');
  const [n8nUrl, setN8nUrl] = useState<string>('http://localhost:5678');
  const [n8nApiKey, setN8nApiKey] = useState<string>('');
  const [saved, setSaved] = useState<boolean>(false);

  useEffect(() => {
    // Load config from localStorage
    setProvider(localStorage.getItem('llm_provider') || 'mock');
    setApiKey(localStorage.getItem('llm_api_key') || '');
    setUrl(localStorage.getItem('llm_url') || 'http://localhost:11434');
    setModel(localStorage.getItem('llm_model') || 'qwen2.5-coder:7b');
    setN8nUrl(localStorage.getItem('n8n_url') || 'http://localhost:5678');
    setN8nApiKey(localStorage.getItem('n8n_api_key') || '');
  }, []);

  const handleSave = () => {
    localStorage.setItem('llm_provider', provider);
    localStorage.setItem('llm_api_key', apiKey);
    localStorage.setItem('llm_url', url);
    localStorage.setItem('llm_model', model);
    localStorage.setItem('n8n_url', n8nUrl);
    localStorage.setItem('n8n_api_key', n8nApiKey);

    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onSave();
      onClose();
    }, 800);
  };

  return (
    <div className="modal-backdrop">
      <div className="settings-panel glass-card animate-slide-up">
        <div className="panel-header">
          <div className="title-with-icon">
            <Settings className="text-cyan pulse-glow" size={22} />
            <h2>System Configurations</h2>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="panel-body">
          {/* LLM PROVIDER SECTION */}
          <div className="section-title">
            <Cpu size={16} className="text-blue" />
            <h3>LLM Generation Engine</h3>
          </div>

          <div className="form-group">
            <label>Provider</label>
            <select 
              value={provider} 
              onChange={(e) => {
                const val = e.target.value;
                setProvider(val);
                if (val === 'ollama') {
                  setUrl('http://localhost:11434');
                  setModel('qwen2.5-coder:7b');
                } else if (val === 'gemini') {
                  setModel('gemini-1.5-flash');
                } else if (val === 'openai') {
                  setModel('gpt-4o-mini');
                }
              }}
            >
              <option value="mock">Simulated Mode (No Keys Required)</option>
              <option value="ollama">Ollama (Local Open Source)</option>
              <option value="gemini">Google Gemini API</option>
              <option value="openai">OpenAI API</option>
            </select>
          </div>

          {provider !== 'mock' && (
            <>
              {provider === 'ollama' ? (
                <div className="form-row">
                  <div className="form-group flex-2">
                    <label>Ollama Endpoint URL</label>
                    <input 
                      type="text" 
                      value={url} 
                      onChange={(e) => setUrl(e.target.value)} 
                      placeholder="http://localhost:11434"
                    />
                  </div>
                  <div className="form-group flex-1">
                    <label>Model Tag</label>
                    <input 
                      type="text" 
                      value={model} 
                      onChange={(e) => setModel(e.target.value)} 
                      placeholder="qwen2.5-coder:7b"
                    />
                  </div>
                </div>
              ) : (
                <div className="form-row">
                  <div className="form-group flex-2">
                    <label>API Key</label>
                    <input 
                      type="password" 
                      value={apiKey} 
                      onChange={(e) => setApiKey(e.target.value)} 
                      placeholder={`Enter your ${provider === 'gemini' ? 'Gemini' : 'OpenAI'} API key`}
                    />
                  </div>
                  <div className="form-group flex-1">
                    <label>Model ID</label>
                    <input 
                      type="text" 
                      value={model} 
                      onChange={(e) => setModel(e.target.value)} 
                      placeholder={provider === 'gemini' ? 'gemini-1.5-flash' : 'gpt-4o-mini'}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {provider === 'mock' && (
            <div className="info-banner">
              <ShieldAlert className="text-yellow" size={16} />
              <p>Mock Mode generates realistic pipeline responses and workflow schemas for rapid testing without LLM costs or local setup.</p>
            </div>
          )}

          <hr className="divider" />

          {/* n8n INSTANCE SETTINGS */}
          <div className="section-title">
            <svg 
              viewBox="0 0 24 24" 
              width="16" 
              height="16" 
              stroke="currentColor" 
              strokeWidth="2" 
              fill="none" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="text-green"
            >
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            <h3>n8n Deployment Server</h3>
          </div>

          <div className="form-row">
            <div className="form-group flex-2">
              <label>n8n Host URL</label>
              <input 
                type="text" 
                value={n8nUrl} 
                onChange={(e) => setN8nUrl(e.target.value)} 
                placeholder="http://localhost:5678"
              />
            </div>
            <div className="form-group flex-1">
              <label>n8n API Key</label>
              <input 
                type="password" 
                value={n8nApiKey} 
                onChange={(e) => setN8nApiKey(e.target.value)} 
                placeholder="Paste X-N8N-API-KEY"
              />
            </div>
          </div>
          <div className="help-text">
            For local n8n instances, you can obtain your API key by logging into n8n and going to <strong>Settings &gt; Personal API keys</strong>.
          </div>
        </div>

        <div className="panel-footer">
          <button className="secondary-btn" onClick={onClose}>
            Cancel
          </button>
          <button className="primary-btn" onClick={handleSave} disabled={saved}>
            {saved ? (
              <>
                <Save size={16} className="animate-ping" />
                Configurations Saved!
              </>
            ) : (
              <>
                <Save size={16} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
