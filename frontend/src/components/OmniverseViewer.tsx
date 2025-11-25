import React, { useEffect, useRef, useState } from 'react';
import { SceneUpdate } from '../types';

interface OmniverseViewerProps {
  currentCommand: string;
  onSceneUpdate: (update: SceneUpdate) => void;
}

const OmniverseViewer: React.FC<OmniverseViewerProps> = ({ currentCommand, onSceneUpdate }) => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [sceneState, setSceneState] = useState<any>(null);

  useEffect(() => {
    // Simulate initialization (not actually connected)
    setTimeout(() => {
      setIsLoading(false);
      // Keep isConnected as false until actual Omniverse integration
    }, 1000);
  }, []);

  useEffect(() => {
    if (currentCommand && isConnected) {
      handleCommand(currentCommand);
    }
  }, [currentCommand, isConnected]);

  const handleCommand = (command: string): void => {
    setSceneState({ lastCommand: command, timestamp: Date.now() });
    onSceneUpdate({
      success: true,
      message: `Command processed: ${command}`,
      command: command
    });
  };

  return (
    <div className="omniverse-viewer">
      {isLoading && <div className="loading-overlay">Initializing Omniverse...</div>}
      
      <div ref={viewerRef} className="omniverse-placeholder">
        <div className="placeholder-content">
          <div className="nvidia-branding">
            <h2>NVIDIA Omniverse</h2>
            <p className="status-disconnected">Integration Pending</p>
          </div>
          
          <div className="scene-info">
            <p><strong>Status:</strong> Awaiting Omniverse connection</p>
            {sceneState && (
              <p><strong>Last Command:</strong> {sceneState.lastCommand}</p>
            )}
          </div>

          <div className="placeholder-viewport">
            <div className="grid-overlay"></div>
            <div className="placeholder-text">
              <p>3D Scene View</p>
              <p className="placeholder-subtitle">Omniverse viewer will render here</p>
            </div>
          </div>

          <div className="integration-notice">
            <h4>Developer Integration Point</h4>
            <p>This placeholder will be replaced with the Omniverse viewport.</p>
            <p><strong>To integrate:</strong> Connect OmniverseViewer component to your Omniverse Kit instance.</p>
            <p>See OMNIVERSE_INTEGRATION.md for implementation details.</p>
          </div>
        </div>
      </div>

      {/* Control Overlay - Only show when actually connected */}
      {isConnected && (
        <div className="omniverse-controls-overlay">
          <div className="control-item">
            <span className="control-label">Connection:</span>
            <span className="control-value success">Active</span>
          </div>
          <div className="control-item">
            <span className="control-label">FPS:</span>
            <span className="control-value">60</span>
          </div>
          <div className="control-item">
            <span className="control-label">Latency:</span>
            <span className="control-value">12ms</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default OmniverseViewer;
