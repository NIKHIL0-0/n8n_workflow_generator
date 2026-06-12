import React from 'react';
import { Layers, Trash2, Cpu, Database, Mail, CheckCircle, ArrowRight } from 'lucide-react';
import { NODE_TEMPLATES } from '../services/templates';

export interface WorkflowComponent {
  id: string;
  category: string;
  type: string;
  options: string[];
  selected: string;
  params: Record<string, any>;
}

interface ComponentListProps {
  components: WorkflowComponent[];
  onToggleAlternative: (id: string, selected: string) => void;
  onUpdateParams: (id: string, key: string, value: any) => void;
  onDeleteComponent: (id: string) => void;
  onGenerateWorkflow: () => void;
  isLoading: boolean;
}

export const ComponentList: React.FC<ComponentListProps> = ({
  components,
  onToggleAlternative,
  onUpdateParams,
  onDeleteComponent,
  onGenerateWorkflow,
  isLoading
}) => {
  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'trigger': return <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" className="text-yellow"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>;
      case 'database': return <Database className="text-green" size={18} />;
      case 'ai': return <Cpu className="text-cyan" size={18} />;
      case 'messaging': return <Mail className="text-pink" size={18} />;
      default: return <Layers className="text-blue" size={18} />;
    }
  };

  const getFriendlyNodeName = (type: string) => {
    return NODE_TEMPLATES[type]?.name || type;
  };

  // Render input fields dynamically based on node type
  const renderParamInputs = (comp: WorkflowComponent) => {
    const template = NODE_TEMPLATES[comp.selected];
    if (!template) return null;

    const fields = Object.keys(template.defaultParams);

    return (
      <div className="dynamic-params-grid">
        {fields.map((field) => {
          // Skip complex nested objects for simplicity in UI, unless they are simple string parameters
          const val = comp.params[field] !== undefined ? comp.params[field] : template.defaultParams[field];
          
          if (typeof val === 'object' && val !== null) {
            return null; // Skip rendering complex JSON parameters directly
          }

          // Generate friendly labels
          const label = field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());

          return (
            <div key={field} className="param-field">
              <label>{label}</label>
              <input
                type="text"
                value={typeof val === 'string' ? val : JSON.stringify(val)}
                onChange={(e) => onUpdateParams(comp.id, field, e.target.value)}
                placeholder={String(template.defaultParams[field])}
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="component-list-container glass-card">
      <div className="list-header">
        <CheckCircle className="text-green animate-pulse" size={20} />
        <h2>Verify Workflow Components</h2>
      </div>

      <div className="components-scroll-list">
        {components.map((comp, index) => (
          <div key={comp.id} className="component-card glass-card animate-fade-in">
            <div className="card-top">
              <div className="card-title">
                <span className="step-badge">Step {index + 1}</span>
                <div className="category-icon">{getCategoryIcon(comp.category)}</div>
                <h4>{comp.category}</h4>
              </div>
              <button 
                className="delete-step-btn" 
                onClick={() => onDeleteComponent(comp.id)}
                title="Remove step"
              >
                <Trash2 size={14} />
              </button>
            </div>

            <div className="card-middle">
              <div className="form-group">
                <label>Select Integration</label>
                <select
                  value={comp.selected}
                  onChange={(e) => onToggleAlternative(comp.id, e.target.value)}
                >
                  {comp.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {getFriendlyNodeName(opt)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="card-params">
              {renderParamInputs(comp)}
            </div>
          </div>
        ))}
      </div>

      <div className="list-footer">
        <button 
          className="assemble-btn" 
          onClick={onGenerateWorkflow}
          disabled={components.length === 0 || isLoading}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Assembling Nodes...
            </>
          ) : (
            <>
              Assemble n8n Workflow
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
