import React, { useState } from 'react';
import { Copy, Check, Download, Zap, ExternalLink, AlertTriangle } from 'lucide-react';

interface JSONViewerProps {
  workflowJson: any;
  onDeploySuccess: (id: string) => void;
}

export const JSONViewer: React.FC<JSONViewerProps> = ({ 
  workflowJson,
  onDeploySuccess 
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [deploying, setDeploying] = useState<boolean>(false);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [deployedId, setDeployedId] = useState<string | null>(null);

  const formattedJson = JSON.stringify(workflowJson, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(formattedJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${workflowJson?.name || 'workflow'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeploy = async () => {
    setDeploying(true);
    setDeployError(null);
    setDeployedId(null);

    const n8nUrl = localStorage.getItem('n8n_url') || 'http://localhost:5678';
    const n8nApiKey = localStorage.getItem('n8n_api_key');

    if (!n8nApiKey) {
      setDeployError('n8n API Key is missing. Open settings (top right) to configure it.');
      setDeploying(false);
      return;
    }

    try {
      const response = await fetch('/api/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflow: workflowJson,
          n8nUrl,
          n8nApiKey
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to deploy to n8n instance.');
      }

      setDeployedId(data.workflowId);
      onDeploySuccess(data.workflowId);
    } catch (err: any) {
      console.error(err);
      setDeployError(err.message || 'Connection failed. Verify your URL and API key.');
    } finally {
      setDeploying(false);
    }
  };

  const getN8nWorkflowLink = () => {
    const url = localStorage.getItem('n8n_url') || 'http://localhost:5678';
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url;
    return `${cleanUrl}/workflow/${deployedId}`;
  };

  return (
    <div className="json-viewer-container glass-card">
      <div className="viewer-header">
        <h3>n8n Workflow JSON</h3>
        
        <div className="viewer-actions">
          <button className="text-btn tooltip" onClick={handleCopy} title="Copy JSON">
            {copied ? <Check size={14} className="text-green" /> : <Copy size={14} />}
            <span>Copy</span>
          </button>
          
          <button className="text-btn tooltip" onClick={handleDownload} title="Download .json file">
            <Download size={14} />
            <span>Download</span>
          </button>
        </div>
      </div>

      <div className="code-display">
        <pre><code>{formattedJson}</code></pre>
      </div>

      <div className="deployment-panel">
        {deployedId ? (
          <div className="deploy-banner success-banner animate-slide-up">
            <div className="banner-content">
              <Zap size={18} className="text-green animate-bounce" />
              <div>
                <h4>Successfully Deployed to n8n!</h4>
                <p>Workflow has been created inside your instance.</p>
              </div>
            </div>
            <a 
              href={getN8nWorkflowLink()} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="open-n8n-btn"
            >
              Open Workflow
              <ExternalLink size={14} />
            </a>
          </div>
        ) : (
          <div className="deploy-action-row">
            {deployError && (
              <div className="deploy-banner error-banner animate-slide-up">
                <AlertTriangle size={18} className="text-red" />
                <p>{deployError}</p>
              </div>
            )}

            <button 
              className="deploy-btn" 
              onClick={handleDeploy}
              disabled={deploying || !workflowJson}
            >
              {deploying ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Deploying to n8n...
                </>
              ) : (
                <>
                  <Zap size={16} />
                  Deploy Directly to n8n
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
