import React, { useState } from 'react';
import axios from 'axios';
import OmniverseViewer from './OmniverseViewer';
import { SceneUpdate } from '../types';

const API_BASE = 'http://localhost:5000/api';

interface Collection {
  value: string;
  label: string;
}

interface QuickCommand {
  label: string;
  command: string;
}

const SceneControl: React.FC = () => {
  const [command, setCommand] = useState<string>('');
  const [currentCommand, setCurrentCommand] = useState<string>('');
  const [processing, setProcessing] = useState<boolean>(false);
  const [scenePreview, setScenePreview] = useState<SceneUpdate | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (!command.trim()) return;

    setProcessing(true);
    setCurrentCommand(command);

    try {
      const response = await axios.post<SceneUpdate>(`${API_BASE}/omniverse/scene`, {
        command: command
      });
      
      setScenePreview({
        message: `Command executed: ${command}`,
        success: response.data.success
      });
      
      setCommand('');
    } catch (error) {
      console.error('Error executing command:', error);
      setScenePreview({
        message: 'Failed to execute command',
        success: false
      });
    }
    
    setProcessing(false);
  };

  const handleSceneUpdate = (updateData: SceneUpdate): void => {
    console.log('Scene updated:', updateData);
    setScenePreview({
      message: `Scene updated: ${updateData.command}`,
      success: updateData.success
    });
  };

  const handleQuickCommand = (cmd: string): void => {
    setCommand(cmd);
  };

  const collections: Collection[] = [
    { value: 'appleseed', label: 'Appleseed Collection' },
    { value: 'crestwood', label: 'Crestwood Collection' },
    { value: 'dutchtown', label: 'Dutchtown Collection' },
    { value: 'hazelwood', label: 'Hazelwood Collection' },
    { value: 'maplewood', label: 'Maplewood Collection' },
    { value: 'whitecliff', label: 'Whitecliff Collection' }
  ];

  const quickCommands: QuickCommand[] = [
    { label: 'Move Wool Sofa to Front', command: 'Move the wool sofa to the front of the store near the entrance' },
    { label: 'Place Oak Table Center', command: 'Place the oak dining table in the center of the main floor' },
    { label: 'Arrange Office Chairs Right', command: 'Arrange office chairs on the right side of the display area' },
    { label: 'Display Leather Recliner Left', command: 'Display the leather recliner on the left side near the window' }
  ];

  return (
    <div className="scene-control-container">
      <h2 className="section-title">3D Scene Control - NVIDIA Omniverse</h2>

      <div className="scene-status-bar">
        <div className="status-indicator">
          <span className="status-dot inactive"></span>
          <span>Omniverse Not Connected</span>
        </div>
        <div className="scene-info">
          <span>Status: <strong>Integration Pending</strong></span>
        </div>
      </div>

      {/* Display Builder */}
      <div className="display-builder-section">
        <h3>Build a Display</h3>
        <p className="section-description">
          Select a furniture collection to load a pre-made display scene with matching chair and sofa. 
          Then customize the layout using natural language commands below.
        </p>
        
        <div className="collection-selector">
          <label>Choose Collection:</label>
          <select 
            className="collection-select"
            onChange={(e) => {
              if (e.target.value) {
                const collectionName = e.target.value.charAt(0).toUpperCase() + e.target.value.slice(1);
                alert(`Loading ${collectionName} display scene...\n\nFile: /Projects/FurnitureStore/Displays/${e.target.value}_display.usd\n\nThis scene includes pre-positioned ${collectionName} chair and sofa.\n\nOnce loaded, use natural language commands below to adjust the layout.`);
                setCurrentCommand(`Load ${e.target.value} collection display`);
              }
            }}
            defaultValue=""
          >
            <option value="">-- Select a collection --</option>
            {collections.map(c => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        <div className="display-builder-info">
          <p><strong>How it works:</strong></p>
          <ul>
            <li>Each collection has a pre-made USD file with chair + sofa positioned together</li>
            <li>Files are located in: <code>/Projects/FurnitureStore/Displays/[collection]_display.usd</code></li>
            <li>After loading, use commands below to adjust placement, rotate items, or modify lighting</li>
          </ul>
        </div>
      </div>

      {/* Natural Language Input */}
      <div className="command-input-section">
        <h3>Natural Language Commands</h3>
        <p className="input-description">
          Describe how you want to modify the store layout in plain English. 
          AI will interpret and execute your commands in the 3D scene.
        </p>

        <form onSubmit={handleSubmit} className="command-form">
          <div className="input-with-actions">
            <textarea
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="Example: Move the wool sofa to the front entrance and place it facing the main aisle..."
              className="command-input"
              rows={4}
              disabled={processing}
            />
            <button 
              type="submit" 
              className="action-btn primary large"
              disabled={processing || !command.trim()}
            >
              {processing ? 'Processing...' : 'Execute Command'}
            </button>
          </div>
        </form>

        <div className="quick-commands-section">
          <h4>Quick Commands</h4>
          <div className="quick-commands-grid">
            {quickCommands.map((qc, index) => (
              <button
                key={index}
                className="quick-command-btn"
                onClick={() => handleQuickCommand(qc.command)}
              >
                {qc.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scene Preview */}
      <div className="scene-preview-section">
        <h3>Live 3D Scene View</h3>
        {scenePreview && (
          <div className={`preview-message ${scenePreview.success ? 'success' : 'error'}`}>
            <strong>{scenePreview.message}</strong>
          </div>
        )}
        
        <OmniverseViewer
          currentCommand={currentCommand}
          onSceneUpdate={handleSceneUpdate}
        />
      </div>
    </div>
  );
};

export default SceneControl;
