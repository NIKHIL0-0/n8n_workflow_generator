import { useState, useEffect } from 'react';
import { ChatPanel, type ChatMessage } from './components/ChatPanel';
import { ComponentList, type WorkflowComponent } from './components/ComponentList';
import { WorkflowCanvas } from './components/WorkflowCanvas';
import { JSONViewer } from './components/JSONViewer';
import { SettingsPanel } from './components/Settings';
import { TemplateGallery, type WorkflowPreset } from './components/TemplateGallery';
import { LLMService, type LLMConfig } from './services/llm';
import { NODE_TEMPLATES } from './services/templates';
import { Settings, Sparkles, Layers, ArrowLeft, Database } from 'lucide-react';

export default function App() {
  const [viewStage, setViewStage] = useState<0 | 1 | 2>(0);
  const [prompt, setPrompt] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [components, setComponents] = useState<WorkflowComponent[]>([]);
  const [workflow, setWorkflow] = useState<any>(null);
  const [templates, setTemplates] = useState<WorkflowPreset[]>([]);
  
  // Settings States
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [configVersion, setConfigVersion] = useState<number>(0);

  // Simulation States
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationStep, setSimulationStep] = useState<number>(-1);
  const [simulationLogs, setSimulationLogs] = useState<Record<string, any>>({});
  const [simTimer, setSimTimer] = useState<any>(null);

  // Fetch templates on load
  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const res = await fetch('/api/templates');
      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
      }
    } catch (err) {
      console.warn("Failed to load templates from local database", err);
    }
  };

  // Get active LLM configuration from localStorage
  const getLLMConfig = (): LLMConfig => {
    return {
      provider: (localStorage.getItem('llm_provider') as any) || 'mock',
      apiKey: localStorage.getItem('llm_api_key') || undefined,
      url: localStorage.getItem('llm_url') || 'http://localhost:11434',
      model: localStorage.getItem('llm_model') || 'qwen2.5-coder:7b'
    };
  };

  // Stage 1: Call LLM to identify abstract components
  const handleSendPrompt = async (userInput: string) => {
    setPrompt(userInput);
    setIsLoading(true);
    setViewStage(1);

    const newMessages: ChatMessage[] = [
      ...messages,
      { id: `u_${Date.now()}`, sender: 'user', text: userInput, timestamp: new Date() }
    ];
    setMessages(newMessages);

    try {
      const config = getLLMConfig();
      const llm = new LLMService(config);

      const result = await llm.identifyComponents(userInput);
      
      // Map return components into structured interface
      const mappedComponents: WorkflowComponent[] = (result.components || []).map((comp: any) => ({
        id: comp.id || `comp_${Math.random().toString(36).substr(2, 9)}`,
        category: comp.category || 'Core',
        type: comp.type || 'code',
        options: comp.options || [comp.type || 'code'],
        selected: comp.selected || comp.type || 'code',
        params: comp.params || {}
      }));

      setComponents(mappedComponents);
      setMessages([
        ...newMessages,
        { 
          id: `a_${Date.now()}`, 
          sender: 'assistant', 
          text: `I've mapped out the components for your automation: "${result.summary || 'Custom Flow'}". Please review the pipeline steps, choose any alternative third-party integrations, and customize their key properties.`, 
          timestamp: new Date() 
        }
      ]);
    } catch (err: any) {
      console.error(err);
      setMessages([
        ...newMessages,
        { id: `a_${Date.now()}`, sender: 'assistant', text: `Error: ${err.message || 'Something went wrong.'}`, timestamp: new Date() }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Stage 2: Generate n8n workflow JSON schema
  const handleGenerateWorkflow = async () => {
    setIsLoading(true);

    try {
      const config = getLLMConfig();
      const llm = new LLMService(config);

      const variableOverrides = components.reduce((acc, comp) => {
        acc[comp.id] = comp.params;
        return acc;
      }, {} as Record<string, any>);

      const result = await llm.generateWorkflowSchema(prompt, components, variableOverrides);
      
      setWorkflow(result);
      setViewStage(2);
      
      setMessages([
        ...messages,
        { 
          id: `a_${Date.now()}`, 
          sender: 'assistant', 
          text: `Your n8n Workflow JSON is successfully assembled and visualized! You can now test it with a simulation run, tweak the schema using natural language, or deploy it directly to your running n8n instance.`, 
          timestamp: new Date() 
        }
      ]);
    } catch (err: any) {
      console.error(err);
      setMessages([
        ...messages,
        { id: `a_${Date.now()}`, sender: 'assistant', text: `Failed to build workflow: ${err.message}`, timestamp: new Date() }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Stage 2 Refinement: Request modifications through Chat sidebar
  const handleSendRefinement = async (refinementText: string) => {
    setIsLoading(true);

    const newMessages: ChatMessage[] = [
      ...messages,
      { id: `u_${Date.now()}`, sender: 'user', text: refinementText, timestamp: new Date() }
    ];
    setMessages(newMessages);

    try {
      const config = getLLMConfig();
      const llm = new LLMService(config);

      const result = await llm.refineWorkflowSchema(prompt, workflow, refinementText);
      setWorkflow(result);
      
      setMessages([
        ...newMessages,
        { 
          id: `a_${Date.now()}`, 
          sender: 'assistant', 
          text: `I have updated your workflow schema according to your request: "${refinementText}". The visual canvas and code blocks are updated!`, 
          timestamp: new Date() 
        }
      ]);
    } catch (err: any) {
      console.error(err);
      setMessages([
        ...newMessages,
        { id: `a_${Date.now()}`, sender: 'assistant', text: `Refinement error: ${err.message}`, timestamp: new Date() }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Deploy Save handler: Saves successfully deployed workflows to templates list
  const handleDeploySuccess = async (workflowId: string) => {
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: workflow.name || 'AI Generated Automation',
          prompt,
          description: `Automatically created on ${new Date().toLocaleDateString()}. Includes trigger and node processes.`,
          components: components.map(c => c.selected),
          workflow
        })
      });

      if (res.ok) {
        fetchTemplates(); // Refresh templates gallery
      }
    } catch (err) {
      console.warn("Failed to persist template in local db", err);
    }
  };

  // Component actions
  const handleToggleAlternative = (id: string, selectedType: string) => {
    setComponents(prev => prev.map(comp => {
      if (comp.id === id) {
        const defaultParams = NODE_TEMPLATES[selectedType]?.defaultParams || {};
        return {
          ...comp,
          selected: selectedType,
          type: selectedType,
          params: { ...defaultParams }
        };
      }
      return comp;
    }));
  };

  const handleUpdateParams = (id: string, key: string, value: any) => {
    setComponents(prev => prev.map(comp => {
      if (comp.id === id) {
        return {
          ...comp,
          params: {
            ...comp.params,
            [key]: value
          }
        };
      }
      return comp;
    }));
  };

  const handleDeleteComponent = (id: string) => {
    setComponents(prev => prev.filter(c => c.id !== id));
  };

  // Node Drag Position Update
  const handleUpdateNodePosition = (nodeName: string, newPosition: [number, number]) => {
    setWorkflow((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        nodes: prev.nodes.map((n: any) => {
          if (n.name === nodeName) {
            return { ...n, position: newPosition };
          }
          return n;
        })
      };
    });
  };

  // Select preset template handler
  const handleSelectTemplate = (preset: WorkflowPreset) => {
    setPrompt(preset.prompt);
    setWorkflow(preset.workflow);
    
    // Deconstruct preset modules to fill Stage 1 lists
    const componentsFromTemplate = (preset.workflow.nodes || []).map((node: any, idx: number) => {
      const rawType = node.type.replace('n8n-nodes-base.', '');
      const typeKey = Object.keys(NODE_TEMPLATES).find(k => NODE_TEMPLATES[k].type === node.type) || rawType;
      
      const category = NODE_TEMPLATES[typeKey]?.category || 'Core';
      const options = NODE_TEMPLATES[typeKey]?.alternatives || [typeKey];
      if (!options.includes(typeKey)) options.unshift(typeKey);

      return {
        id: `step_${idx + 1}`,
        category,
        type: typeKey,
        options,
        selected: typeKey,
        params: node.parameters || {}
      };
    });

    setComponents(componentsFromTemplate);
    setViewStage(2);
    setMessages([
      { 
        id: `tpl_${Date.now()}`, 
        sender: 'assistant', 
        text: `Loaded Template Preset: "${preset.name}". You can immediately test the simulation, tweak coordinates, customize API fields, or deploy to n8n!`, 
        timestamp: new Date() 
      }
    ]);
  };

  // Reset Workspace
  const handleClearWorkspace = () => {
    setViewStage(0);
    setPrompt('');
    setWorkflow(null);
    setComponents([]);
    setMessages([]);
    onStopSimulation();
  };

  // Simulation Engine (Dry Run)
  const onStartSimulation = () => {
    if (!workflow || !workflow.nodes || workflow.nodes.length === 0) return;
    
    onStopSimulation();
    setIsSimulating(true);
    setSimulationStep(0);
    setSimulationLogs({});

    runSimStep(0);
  };

  const runSimStep = (stepIdx: number) => {
    const nodesList = workflow.nodes;
    if (stepIdx >= nodesList.length) {
      setIsSimulating(false);
      setSimulationStep(-1);
      return;
    }

    const node = nodesList[stepIdx];
    
    // Inject mock logs based on node types
    let mockResult = { json: { status: "Success", timestamp: new Date().toISOString() } };
    if (node.type.includes('schedule')) {
      mockResult.json = { triggerTime: new Date().toISOString(), source: "Cron scheduler", interval: "daily" };
    } else if (node.type.includes('webhook')) {
      mockResult.json = { method: "POST", host: "localhost", body: { event: "lead_incoming", user: "Alexander" } };
    } else if (node.type.includes('googleCalendar')) {
      mockResult.json = { calendarId: "primary", eventStatus: "confirmed", summary: "Project Sprint Alignment", attendees: ["developer@example.com"] };
    } else if (node.type.includes('openAi') || node.type.includes('Gemini')) {
      mockResult.json = { text: "AI Response: Content processed and summarized successfully. Sentiment check: POSITIVE.", tokensUsed: 142 };
    } else if (node.type.includes('gmail')) {
      mockResult.json = { messageSent: true, messageId: `msg_${Math.random().toString(36).substr(2, 9)}`, recipient: "recipient@example.com" };
    } else if (node.type.includes('telegram')) {
      mockResult.json = { status: "message_delivered", chatId: "2948194", message: "Sent Telegram Notification" };
    } else if (node.type.includes('slack')) {
      mockResult.json = { ok: true, channel: "#general", text: "Posted update details to channel" };
    } else if (node.type.includes('code')) {
      mockResult.json = { transformedData: { value: 42, formatted: "$42.00" }, executionTimeMs: 4 };
    } else if (node.type.includes('googleSheets')) {
      mockResult.json = { operation: "appendRow", spreadsheetId: "SPREADSHEET_ID", updatedRange: "Sheet1!A2:E2" };
    }

    setSimulationLogs(prev => ({
      ...prev,
      [node.name]: mockResult
    }));

    // Trigger next step after 1.2s delay to show the visualization pulse
    const nextTimer = setTimeout(() => {
      setSimulationStep(prev => {
        const next = prev + 1;
        runSimStep(next);
        return next;
      });
    }, 1500);

    setSimTimer(nextTimer);
  };

  const onStopSimulation = () => {
    if (simTimer) clearTimeout(simTimer);
    setIsSimulating(false);
    setSimulationStep(-1);
    setSimulationLogs({});
  };

  // Hybrid Canvas: Hover Insert Node Handler
  const onInsertUtilityNode = (sourceNodeName: string, targetNodeName: string, newNodeType: string) => {
    if (!workflow) return;

    const sourceNode = workflow.nodes.find((n: any) => n.name === sourceNodeName);
    const targetNode = workflow.nodes.find((n: any) => n.name === targetNodeName);
    if (!sourceNode || !targetNode) return;

    // Create the new node details
    const template = NODE_TEMPLATES[newNodeType];
    if (!template) return;

    const nodeIndex = workflow.nodes.length + 1;
    const newNodeName = `${template.name} ${nodeIndex}`;
    
    // Position it in between source and target
    const midX = Math.round(((sourceNode.position[0] + targetNode.position[0]) / 2) / 10) * 10;
    const midY = Math.round(((sourceNode.position[1] + targetNode.position[1]) / 2) / 10) * 10;

    const newNode = {
      id: `node-${nodeIndex}`,
      name: newNodeName,
      type: template.type,
      typeVersion: 1,
      position: [midX, midY],
      parameters: { ...template.defaultParams }
    };

    // Construct the copy
    const updatedWorkflow = JSON.parse(JSON.stringify(workflow));

    // Append node
    updatedWorkflow.nodes.push(newNode);

    // Reroute connections: 
    // Remove link from source to target
    if (updatedWorkflow.connections[sourceNodeName] && updatedWorkflow.connections[sourceNodeName].main) {
      const outputs = updatedWorkflow.connections[sourceNodeName].main[0] || [];
      updatedWorkflow.connections[sourceNodeName].main[0] = outputs.filter((c: any) => c.node !== targetNodeName);
    }

    // Connect source to new Node
    if (!updatedWorkflow.connections[sourceNodeName]) {
      updatedWorkflow.connections[sourceNodeName] = { main: [[]] };
    }
    updatedWorkflow.connections[sourceNodeName].main[0].push({
      node: newNodeName,
      type: "main",
      index: 0
    });

    // Connect new Node to target
    updatedWorkflow.connections[newNodeName] = {
      main: [
        [
          {
            node: targetNodeName,
            type: "main",
            index: 0
          }
        ]
      ]
    };

    setWorkflow(updatedWorkflow);

    // Map new component into the verification list (so variables sync up)
    const newCompItem: WorkflowComponent = {
      id: `step_${nodeIndex}`,
      category: template.category,
      type: newNodeType,
      options: [newNodeType],
      selected: newNodeType,
      params: { ...template.defaultParams }
    };
    setComponents(prev => [...prev, newCompItem]);

    setMessages(prev => [
      ...prev,
      {
        id: `insert_${Date.now()}`,
        sender: 'assistant',
        text: `Manually inserted the "${template.name}" node in between "${sourceNodeName}" and "${targetNodeName}". Updated the connections!`,
        timestamp: new Date()
      }
    ]);
  };

  return (
    <div className="app-container">
      {/* HEADER BAR */}
      <header className="app-header glass-card">
        <div className="header-logo" onClick={handleClearWorkspace}>
          <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2.5" fill="none" className="logo-spark animate-pulse text-cyan"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
          <div className="logo-text">
            <h1>n8n</h1>
            <span>Generator</span>
          </div>
        </div>

        <div className="header-nav">
          {viewStage > 0 && (
            <button className="nav-back-btn" onClick={handleClearWorkspace}>
              <ArrowLeft size={14} />
              Reset Workspace
            </button>
          )}
          <span className="api-badge">
            Engine: <strong className="text-cyan">{getLLMConfig().provider.toUpperCase()}</strong>
          </span>
          <button className="settings-btn tooltip" onClick={() => setIsSettingsOpen(true)} title="Open Settings">
            <Settings size={16} />
            <span>Settings</span>
          </button>
        </div>
      </header>

      {/* DASHBOARD LAYOUT */}
      <main className="app-content">
        {/* Left Side: Sidebar Assistant Panel */}
        <ChatPanel
          messages={messages}
          onSendPrompt={handleSendPrompt}
          onSendRefinement={handleSendRefinement}
          onClear={handleClearWorkspace}
          onOpenSettings={() => setIsSettingsOpen(true)}
          isLoading={isLoading}
          hasActiveWorkflow={viewStage === 2}
        />

        {/* Right Side: Dynamic Workspace Area */}
        <div className="workspace-area">
          {viewStage === 0 && (
            <div className="dashboard-initial animate-fade-in">
              <div className="hero-banner">
                <Sparkles size={32} className="text-cyan animate-pulse" />
                <h2>AI-Powered n8n Workflow Architect</h2>
                <p>Type your automation concept in the chat on the left to analyze requirements, suggest triggers/actions, verify integrations, simulate executions, and deploy directly into n8n!</p>
              </div>

              <TemplateGallery
                onSelectTemplate={handleSelectTemplate}
                searchTerm={prompt}
                templates={templates}
              />
            </div>
          )}

          {viewStage === 1 && (
            <ComponentList
              components={components}
              onToggleAlternative={handleToggleAlternative}
              onUpdateParams={handleUpdateParams}
              onDeleteComponent={handleDeleteComponent}
              onGenerateWorkflow={handleGenerateWorkflow}
              isLoading={isLoading}
            />
          )}

          {viewStage === 2 && (
            <div className="canvas-split-view animate-fade-in">
              <WorkflowCanvas
                workflow={workflow}
                isSimulating={isSimulating}
                simulationStep={simulationStep}
                simulationLogs={simulationLogs}
                onStartSimulation={onStartSimulation}
                onStopSimulation={onStopSimulation}
                onInsertUtilityNode={onInsertUtilityNode}
                onUpdateNodePosition={handleUpdateNodePosition}
              />
              
              <JSONViewer
                workflowJson={workflow}
                onDeploySuccess={handleDeploySuccess}
              />
            </div>
          )}
        </div>
      </main>

      {/* Settings Modal Overlay */}
      {isSettingsOpen && (
        <SettingsPanel
          onClose={() => setIsSettingsOpen(false)}
          onSave={() => setConfigVersion(prev => prev + 1)}
        />
      )}
    </div>
  );
}
