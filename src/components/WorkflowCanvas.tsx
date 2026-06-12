import React, { useState, useRef } from 'react';
import { Play, RotateCcw, Plus, ZoomIn, ZoomOut, Check, HelpCircle, Eye, Code } from 'lucide-react';
import { NODE_TEMPLATES } from '../services/templates';

interface WorkflowCanvasProps {
  workflow: any;
  isSimulating: boolean;
  simulationStep: number;
  simulationLogs: Record<string, any>;
  onStartSimulation: () => void;
  onStopSimulation: () => void;
  onInsertUtilityNode: (sourceNodeName: string, targetNodeName: string, newNodeType: string) => void;
  onUpdateNodePosition: (nodeName: string, newPosition: [number, number]) => void;
}

export const WorkflowCanvas: React.FC<WorkflowCanvasProps> = ({
  workflow,
  isSimulating,
  simulationStep,
  simulationLogs,
  onStartSimulation,
  onStopSimulation,
  onInsertUtilityNode,
  onUpdateNodePosition
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeWireMenu, setActiveWireMenu] = useState<{ source: string; target: string; x: number; y: number } | null>(null);
  const [selectedNodeLogs, setSelectedNodeLogs] = useState<{ name: string; logs: any } | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const draggingNodeRef = useRef<{ name: string; startX: number; startY: number } | null>(null);

  const nodes = workflow?.nodes || [];
  const connections = workflow?.connections || {};

  // Handlers for Canvas panning
  const handleMouseDown = (e: React.MouseEvent) => {
    // If clicking a node or button, don't pan the canvas
    const target = e.target as HTMLElement;
    if (target.closest('.node-card') || target.closest('.canvas-btn') || target.closest('.wire-menu')) {
      return;
    }

    setIsPanning(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    } else if (draggingNodeRef.current) {
      // Handle node dragging
      const { name, startX, startY } = draggingNodeRef.current;
      const dx = (e.clientX - startX) / zoom;
      const dy = (e.clientY - startY) / zoom;
      
      const node = nodes.find((n: any) => n.name === name);
      if (node) {
        const currentPos = node.position || [250, 300];
        const newPos: [number, number] = [
          Math.round((currentPos[0] + dx) / 10) * 10,
          Math.round((currentPos[1] + dy) / 10) * 10
        ];
        onUpdateNodePosition(name, newPos);
        draggingNodeRef.current = { name, startX: e.clientX, startY: e.clientY };
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    draggingNodeRef.current = null;
  };

  // Node Drag Trigger
  const handleNodeDragStart = (e: React.MouseEvent, nodeName: string) => {
    e.stopPropagation();
    draggingNodeRef.current = {
      name: nodeName,
      startX: e.clientX,
      startY: e.clientY
    };
  };

  const getNodeCoordinates = (nodeName: string) => {
    const node = nodes.find((n: any) => n.name === nodeName);
    if (!node) return { x: 0, y: 0 };
    return {
      x: node.position?.[0] || 250,
      y: node.position?.[1] || 300
    };
  };

  // Generate curves between nodes
  const renderConnectionPaths = () => {
    const paths: React.ReactNode[] = [];

    Object.keys(connections).forEach((sourceName) => {
      const sourceOutputs = connections[sourceName];
      const sourceCoord = getNodeCoordinates(sourceName);
      
      // Node dimensions: 180 width, 70 height
      // Output connector is at X + 180, Y + 35
      const startX = sourceCoord.x + 190;
      const startY = sourceCoord.y + 40;

      // Iterate through main outputs
      if (sourceOutputs.main && sourceOutputs.main[0]) {
        sourceOutputs.main[0].forEach((conn: any, connIdx: number) => {
          const targetName = conn.node;
          const targetCoord = getNodeCoordinates(targetName);
          
          // Input connector is at X - 10, Y + 35
          const endX = targetCoord.x - 10;
          const endY = targetCoord.y + 40;

          // Compute Bezier Curve points
          const controlOffset = Math.abs(endX - startX) * 0.4;
          const pathD = `M ${startX} ${startY} C ${startX + controlOffset} ${startY}, ${endX - controlOffset} ${endY}, ${endX} ${endY}`;

          // Midpoint of curve to render hover trigger
          const midX = (startX + endX) / 2;
          const midY = (startY + endY) / 2;

          // Determine if this connection is currently active in the simulation
          const sourceIdx = nodes.findIndex((n: any) => n.name === sourceName);
          const isWireActive = isSimulating && sourceIdx < simulationStep;

          paths.push(
            <g key={`wire-${sourceName}-${targetName}-${connIdx}`} className="wire-group">
              {/* Invisible wide interactive hover buffer line */}
              <path
                d={pathD}
                fill="none"
                stroke="transparent"
                strokeWidth={15}
                className="wire-hover-buffer"
                onMouseEnter={(e) => {
                  // Don't show wire menu during active simulations
                  if (isSimulating) return;
                  // Position the overlay near cursor/midpoint
                  setActiveWireMenu({
                    source: sourceName,
                    target: targetName,
                    x: midX,
                    y: midY
                  });
                }}
              />
              
              {/* Display wire path */}
              <path
                d={pathD}
                fill="none"
                stroke={isWireActive ? "var(--color-cyan)" : "var(--color-border-glow)"}
                strokeWidth={2}
                className={`wire-path ${isWireActive ? 'wire-pulse' : ''}`}
              />

              {/* Glowing active wire effect */}
              {isWireActive && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="var(--color-cyan)"
                  strokeWidth={4}
                  className="wire-glow-overlay"
                />
              )}
            </g>
          );
        });
      }
    });

    return paths;
  };

  const getFriendlyIconName = (type: string) => {
    if (type.includes('schedule')) return '⏰';
    if (type.includes('webhook')) return '⚓';
    if (type.includes('googleCalendar')) return '📅';
    if (type.includes('gmail')) return '✉️';
    if (type.includes('Sheets')) return '📊';
    if (type.includes('openAi')) return '🤖';
    if (type.includes('googleGemini')) return '💡';
    if (type.includes('telegram')) return '✈️';
    if (type.includes('slack')) return '💬';
    if (type.includes('code')) return '⚙️';
    if (type.includes('if')) return '❓';
    return '🔌';
  };

  const handleZoom = (direction: 'in' | 'out') => {
    setZoom((prev) => {
      const step = direction === 'in' ? 0.1 : -0.1;
      return Math.min(Math.max(prev + step, 0.5), 1.5);
    });
  };

  const resetCanvas = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onStopSimulation();
    setSelectedNodeLogs(null);
  };

  const handleInsertNode = (type: string) => {
    if (activeWireMenu) {
      onInsertUtilityNode(activeWireMenu.source, activeWireMenu.target, type);
      setActiveWireMenu(null);
    }
  };

  return (
    <div className="canvas-wrapper glass-card">
      <div className="canvas-header">
        <div className="canvas-title">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" className="text-cyan"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>
          <h3>Automation Design Board</h3>
        </div>

        <div className="canvas-controls">
          <button className="canvas-btn tooltip" onClick={() => handleZoom('out')} title="Zoom Out">
            <ZoomOut size={16} />
          </button>
          <span className="zoom-indicator">{Math.round(zoom * 100)}%</span>
          <button className="canvas-btn tooltip" onClick={() => handleZoom('in')} title="Zoom In">
            <ZoomIn size={16} />
          </button>
          <button className="canvas-btn tooltip" onClick={resetCanvas} title="Reset view">
            <RotateCcw size={16} />
          </button>
          
          <div className="vertical-divider"></div>
          
          {isSimulating ? (
            <button className="simulation-btn stop-sim-btn" onClick={onStopSimulation}>
              <RotateCcw className="animate-spin" size={14} />
              Reset Run
            </button>
          ) : (
            <button 
              className="simulation-btn start-sim-btn" 
              onClick={onStartSimulation}
              disabled={nodes.length === 0}
            >
              <Play size={14} />
              Simulate Run
            </button>
          )}
        </div>
      </div>

      <div 
        ref={canvasRef}
        className="canvas-body"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div 
          className="canvas-transform-layer"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0'
          }}
        >
          {/* SVG Wires Layer */}
          <svg className="svg-connections-layer" style={{ width: 2500, height: 2000 }}>
            {renderConnectionPaths()}
          </svg>

          {/* SVG Hover Interception overlay for + node menus */}
          {activeWireMenu && (
            <div 
              className="wire-menu animate-fade-in"
              style={{ 
                left: activeWireMenu.x - 35, 
                top: activeWireMenu.y - 18
              }}
              onMouseLeave={() => setActiveWireMenu(null)}
            >
              <button className="wire-plus-trigger">
                <Plus size={14} className="text-cyan animate-pulse" />
              </button>
              
              <div className="wire-menu-flyout">
                <span className="flyout-title">Insert Utility:</span>
                <button onClick={() => handleInsertNode('if')}>
                  <HelpCircle size={12} className="text-yellow" />
                  IF Filter
                </button>
                <button onClick={() => handleInsertNode('set')}>
                  <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" strokeWidth="2" fill="none" className="text-green"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><line x1="21" y1="9" x2="3" y2="9" /><line x1="21" y1="15" x2="3" y2="15" /><line x1="12" y1="3" x2="12" y2="21" /></svg>
                  Set Var
                </button>
                <button onClick={() => handleInsertNode('code')}>
                  <Code size={12} className="text-blue" />
                  Code Node
                </button>
              </div>
            </div>
          )}

          {/* Node Cards Layer */}
          {nodes.map((node: any, idx: number) => {
            const isNodeActive = isSimulating && idx === simulationStep;
            const isNodeCompleted = isSimulating && idx < simulationStep;
            const hasLogs = simulationLogs[node.name] !== undefined;

            return (
              <div
                key={node.name}
                className={`node-card glass-card hover-glow ${
                  isNodeActive ? 'node-active' : ''
                } ${isNodeCompleted ? 'node-completed' : ''}`}
                style={{
                  left: node.position?.[0] || 250,
                  top: node.position?.[1] || 300
                }}
                onMouseDown={(e) => handleNodeDragStart(e, node.name)}
              >
                {/* Node Status Rings */}
                {isNodeActive && <div className="active-glow-ring"></div>}
                
                <div className="node-icon-area">
                  {getFriendlyIconName(node.type)}
                </div>

                <div className="node-info">
                  <h5>{node.name}</h5>
                  <span>{node.type.replace('n8n-nodes-base.', '')}</span>
                </div>

                <div className="node-status">
                  {isNodeCompleted && (
                    <div className="status-badge success-badge">
                      <Check size={10} />
                    </div>
                  )}
                  {isNodeActive && (
                    <div className="status-badge active-badge">
                      <div className="spinner"></div>
                    </div>
                  )}
                  {hasLogs && !isNodeActive && (
                    <button 
                      className="inspect-log-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeLogs({
                          name: node.name,
                          logs: simulationLogs[node.name]
                        });
                      }}
                      title="Inspect payload"
                    >
                      <Eye size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Popover overlay for node payload inspections */}
      {selectedNodeLogs && (
        <div className="payload-popover glass-card animate-slide-up">
          <div className="popover-header">
            <h4>Payload Inspect: {selectedNodeLogs.name}</h4>
            <button className="close-btn" onClick={() => setSelectedNodeLogs(null)}>
              <RotateCcw size={14} />
              Reset
            </button>
          </div>
          <div className="popover-body">
            <pre><code>{JSON.stringify(selectedNodeLogs.logs, null, 2)}</code></pre>
          </div>
        </div>
      )}
    </div>
  );
};
