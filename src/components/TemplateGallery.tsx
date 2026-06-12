import React from 'react';
import { Cpu, Database, Mail, ArrowRight, Layers } from 'lucide-react';

export interface WorkflowPreset {
  id: string;
  name: string;
  prompt: string;
  description: string;
  components: any[];
  workflow: any;
  category: 'AI' | 'Sync' | 'Alerts';
}

interface TemplateGalleryProps {
  onSelectTemplate: (preset: WorkflowPreset) => void;
  searchTerm?: string;
  templates: WorkflowPreset[];
}

export const TemplateGallery: React.FC<TemplateGalleryProps> = ({ 
  onSelectTemplate, 
  searchTerm = '',
  templates
}) => {
  // Filter templates if a search term is typed
  const filteredTemplates = templates.filter(tpl => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      tpl.name.toLowerCase().includes(term) ||
      tpl.prompt.toLowerCase().includes(term) ||
      tpl.description.toLowerCase().includes(term)
    );
  });

  const getIcon = (category: string) => {
    switch (category) {
      case 'AI': return <Cpu className="text-cyan" size={18} />;
      case 'Sync': return <Database className="text-green" size={18} />;
      case 'Alerts': return <Mail className="text-pink" size={18} />;
      default: return <Layers className="text-blue" size={18} />;
    }
  };

  if (filteredTemplates.length === 0) {
    return null;
  }

  return (
    <div className="template-gallery-container animate-fade-in">
      <div className="section-header">
        <Layers className="text-cyan pulse-glow" size={16} />
        <h3>{searchTerm ? "Suggested Matching Templates" : "Workflow Starter Templates"}</h3>
      </div>
      
      <div className="template-grid">
        {filteredTemplates.map((tpl) => (
          <div 
            key={tpl.id} 
            className="template-card glass-card hover-glow"
            onClick={() => onSelectTemplate(tpl)}
          >
            <div className="card-header">
              <div className="category-icon-wrapper">
                {getIcon(tpl.category)}
              </div>
              <span className="category-badge">{tpl.category}</span>
            </div>
            
            <div className="card-body">
              <h4>{tpl.name}</h4>
              <p>{tpl.description}</p>
            </div>

            <div className="card-footer">
              <span className="preset-prompt">"{tpl.prompt.substring(0, 45)}..."</span>
              <div className="arrow-btn">
                <ArrowRight size={14} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
