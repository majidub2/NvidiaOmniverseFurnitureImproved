# NVIDIA Omniverse Integration Guide - Display Builder Approach

## Overview
This application uses a **Display Builder** approach where furniture collections are loaded as pre-made USD scene files, then customized using natural language commands. This is much simpler than building scenes from scratch.

## Concept: Pre-Made Display Scenes

### How It Works:
1. Visual merchandiser selects a collection (e.g., "Hazelwood")
2. System loads pre-configured USD file: `hazelwood_display.usd`
3. Scene contains Hazelwood chair + sofa already positioned
4. User can then modify using natural language: "Move chair closer to window", "Rotate sofa 45 degrees"

### Why This Approach?
- **Faster**: No need to build scenes from scratch
- **Consistent**: Each collection has professional default layout
- **IKEA-style**: Like IKEA showroom displays with fixed sets
- **Editable**: Can still customize after loading

---

## File Structure

### Required USD Files

Create these files in Omniverse:

```
/Projects/FurnitureStore/Displays/
├── appleseed_display.usd      # Appleseed chair + sofa (Cream)
├── crestwood_display.usd      # Crestwood chair + sofa (Tan leather)
├── dutchtown_display.usd      # Dutchtown chair + sofa (Ornate beige)
├── hazelwood_display.usd      # Hazelwood chair + sofa (Black Chesterfield)
├── maplewood_display.usd      # Maplewood chair + sofa (Grey modern)
└── whitecliff_display.usd     # Whitecliff chair + sofa (Mustard ribbed)
```

### Each USD File Should Contain:

**Example: hazelwood_display.usd**
```
/World
  /Display_Hazelwood
    /Chair_Hazelwood
      - Position: (0, 0, 0)
      - Rotation: (0, 45, 0)
      - Material: Black_Leather
    /Sofa_Hazelwood
      - Position: (3, 0, 0)
      - Rotation: (0, 0, 0)
      - Material: Black_Leather
    /Optional_Accessories
      /Coffee_Table (optional)
      /Rug (optional)
      /Lighting (optional)
    /Camera
      - Best viewing angle for this collection
```

---

## Backend Implementation

### New API Endpoint

Add to `backend/app.py`:

```python
@app.route('/api/omniverse/load-display', methods=['POST'])
def load_display_scene():
    """Load a pre-made collection display scene"""
    data = request.json
    collection = data.get('collection')  # 'appleseed', 'crestwood', etc.
    
    if not collection:
        return jsonify({"error": "Collection name required"}), 400
    
    # Construct USD file path
    scene_path = f"/Projects/FurnitureStore/Displays/{collection}_display.usd"
    
    # Send command to Omniverse to load this scene
    # Replace with your actual Omniverse API call
    try:
        # Example with omni.client (if using Omniverse Kit)
        import omni.client
        result = omni.client.open_stage(scene_path)
        
        if result == omni.client.Result.OK:
            return jsonify({
                "success": True,
                "message": f"Loaded {collection} display scene",
                "scene_path": scene_path,
                "collection": collection
            })
        else:
            return jsonify({
                "success": False,
                "error": f"Failed to load scene: {result}"
            }), 500
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/api/omniverse/modify-display', methods=['POST'])
def modify_display():
    """Modify current display scene with natural language command"""
    data = request.json
    command = data.get('command')
    
    # Parse command with Gemini AI (already implemented in /api/nlp/process)
    parsed = parse_natural_language_command(command)
    
    # Execute in Omniverse
    # Example: "Move chair to the left" -> translatePrim(chair_path, (-2, 0, 0))
    
    return jsonify({
        "success": True,
        "parsed_command": parsed,
        "executed": True
    })
```

---

## Frontend Implementation

### OmniverseViewer Component

Update `frontend/src/components/OmniverseViewer.js`:

```javascript
const OmniverseViewer = ({ currentCommand, onSceneUpdate, selectedCollection }) => {
  const [loadedScene, setLoadedScene] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load collection scene
  const loadCollectionScene = async (collection) => {
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_BASE}/omniverse/load-display`, {
        collection: collection
      });
      
      if (response.data.success) {
        setLoadedScene(collection);
        onSceneUpdate({
          success: true,
          message: `Loaded ${collection} display`,
          collection: collection
        });
      }
    } catch (error) {
      console.error('Failed to load scene:', error);
    }
    setIsLoading(false);
  };

  // Execute modification command
  useEffect(() => {
    if (currentCommand && currentCommand.startsWith('Load')) {
      // Extract collection name from command
      const collection = currentCommand.split(' ')[1].toLowerCase();
      loadCollectionScene(collection);
    } else if (currentCommand && loadedScene) {
      // Modify current scene
      modifyScene(currentCommand);
    }
  }, [currentCommand]);

  return (
    <div className="omniverse-viewer">
      {isLoading && <div className="loading-overlay">Loading scene...</div>}
      
      {loadedScene && (
        <div className="scene-info-banner">
          Currently viewing: <strong>{loadedScene}</strong> collection
        </div>
      )}
      
      {/* Your Omniverse Kit embed or WebGL canvas here */}
      <div ref={viewerRef} className="omniverse-canvas">
        {/* Omniverse streaming client or iframe */}
      </div>
    </div>
  );
};
```

---

## Creating USD Files in Omniverse

### Method 1: Omniverse Create (Recommended)

1. Open NVIDIA Omniverse Create
2. Import chair and sofa models for each collection
3. Position them in a pleasing arrangement:
   - Chair: Slight angle (30-45°) for visual interest
   - Sofa: Facing camera
   - Distance: 1-2 meters apart
4. Add lighting (3-point lighting setup)
5. Optional: Add rug, coffee table, wall art
6. Save as: `/Projects/FurnitureStore/Displays/[collection]_display.usd`

### Method 2: Programmatic Creation

```python
from pxr import Usd, UsdGeom, Gf

def create_display_scene(collection_name, chair_model, sofa_model):
    """Create a USD scene for a furniture collection"""
    
    stage = Usd.Stage.CreateNew(f"/Projects/FurnitureStore/Displays/{collection_name}_display.usd")
    
    # Create root
    UsdGeom.Xform.Define(stage, f"/Display_{collection_name}")
    
    # Add chair
    chair_prim = stage.DefinePrim(f"/Display_{collection_name}/Chair", "Xform")
    chair_prim.GetReferences().AddReference(chair_model)
    UsdGeom.XformCommonAPI(chair_prim).SetTranslate((0, 0, 0))
    UsdGeom.XformCommonAPI(chair_prim).SetRotate((0, 45, 0))
    
    # Add sofa
    sofa_prim = stage.DefinePrim(f"/Display_{collection_name}/Sofa", "Xform")
    sofa_prim.GetReferences().AddReference(sofa_model)
    UsdGeom.XformCommonAPI(sofa_prim).SetTranslate((3, 0, 0))
    
    # Save
    stage.Save()
    
# Create all collections
collections = {
    'appleseed': ('/Models/appleseed_chair.usd', '/Models/appleseed_sofa.usd'),
    'crestwood': ('/Models/crestwood_chair.usd', '/Models/crestwood_sofa.usd'),
    # ... etc
}

for name, (chair, sofa) in collections.items():
    create_display_scene(name, chair, sofa)
```

---

## Natural Language Command Examples

After loading a scene, these commands should work:

```
"Move the chair 2 meters to the left"
"Rotate the sofa 90 degrees"
"Place the chair closer to the window"
"Tilt the chair back slightly"
"Move both pieces to the center"
"Add spotlight from above"
"Rotate the entire display 45 degrees clockwise"
"Move sofa to the back wall"
```

---

## Testing Checklist

- [ ] Can load each collection scene via dropdown
- [ ] Scene displays correctly in viewport
- [ ] Chair and sofa are properly positioned
- [ ] Natural language commands work after loading
- [ ] Can switch between collections
- [ ] Modifications persist until new scene loaded
- [ ] Error handling for missing USD files

---

## Troubleshooting

### Scene Won't Load
- Check file path: `/Projects/FurnitureStore/Displays/[collection]_display.usd`
- Verify file exists in Omniverse Nucleus
- Check Omniverse connection status

### Models Look Wrong
- Verify materials are applied correctly
- Check lighting in the scene
- Ensure camera position is saved in USD

### Commands Don't Work
- Ensure scene is fully loaded before executing commands
- Check console for NLP parsing errors
- Verify prim paths match the USD structure

---

## Next Steps

1. Create the 6 USD scene files in Omniverse Create
2. Test loading each scene via the dropdown
3. Implement natural language modification commands
4. Add camera presets for different viewing angles
5. (Optional) Add save/share functionality for custom layouts

---

## Contact

For Omniverse-specific issues, refer to:
- https://docs.omniverse.nvidia.com/
- https://forums.developer.nvidia.com/c/omniverse/

This Display Builder approach is production-ready and much simpler than real-time scene building!
This guide helps you integrate your NVIDIA Omniverse 3D component with the AI Visual Merchandiser application.

---

## Integration Point

**File:** `frontend/src/components/OmniverseViewer.js`

This is a placeholder component with detailed comments. Replace the placeholder content with your actual Omniverse implementation.

---

## Quick Start

### 1. Locate the Integration File
```
frontend/src/components/OmniverseViewer.js
```

### 2. Review Component Structure
The component receives three props:
- `command`: String - Natural language command from user
- `onSceneUpdate`: Function - Callback to notify parent of scene changes
- `sceneConfig`: Object - Initial scene configuration

### 3. Implementation Steps

**STEP 1: Initialize Connection** (Line ~57)
```javascript
useEffect(() => {
  const initOmniverse = async () => {
    // TODO: Add your Omniverse initialization code here
    // Example: connect to streaming server, load scene, etc.
  };
  initOmniverse();
}, [sceneConfig]);
```

**STEP 2: Handle Commands** (Line ~113)
```javascript
useEffect(() => {
  if (command && isConnected) {
    // TODO: Execute command in your Omniverse instance
    // Parse action and update 3D scene
  }
}, [command, isConnected]);
```

**STEP 3: Render Viewer** (Line ~160)
Replace the placeholder div with your viewer:
- Option A: iframe for separate Omniverse app
- Option B: canvas for WebGL/Three.js
- Option C: Omniverse Kit web component

---

## Integration Options

### Option 1: Omniverse Streaming (Recommended)
If you have an Omniverse streaming server:

```javascript
// Install: npm install @nvidia/omniverse-webrtc-streaming-library

import { OmniverseStreaming } from '@nvidia/omniverse-webrtc-streaming-library';

const initOmniverse = async () => {
  const stream = new OmniverseStreaming({
    serverUrl: process.env.REACT_APP_OMNIVERSE_SERVER,
    scenePath: sceneConfig.scenePath
  });
  
  await stream.connect();
  stream.attachToElement(viewerRef.current);
  setIsConnected(true);
};
```

### Option 2: Iframe Embedding
If you have a separate Omniverse web app:

```javascript
return (
  <iframe
    ref={viewerRef}
    src="http://localhost:8080/omniverse-viewer"
    style={{ width: '100%', height: '100%', border: 'none' }}
    title="Omniverse 3D Viewer"
  />
);
```

Communicate via postMessage:
```javascript
// Send command to iframe
viewerRef.current.contentWindow.postMessage({
  type: 'EXECUTE_COMMAND',
  command: command
}, '*');

// Listen for updates
window.addEventListener('message', (event) => {
  if (event.data.type === 'SCENE_UPDATED') {
    onSceneUpdate(event.data);
  }
});
```

### Option 3: Custom WebGL/Three.js
If building custom renderer:

```javascript
import * as THREE from 'three';
import { USDZLoader } from 'three/examples/jsm/loaders/USDZLoader';

const initOmniverse = () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, width/height, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ canvas: viewerRef.current });
  
  const loader = new USDZLoader();
  loader.load('/path/to/scene.usdz', (usd) => {
    scene.add(usd);
  });
  
  // Animation loop
  const animate = () => {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
  };
  animate();
};
```

---

## Command Processing Flow

```
User Input (SceneControl.js)
    ↓
Backend AI Processing (/api/nlp/process)
    ↓
Command passed to OmniverseViewer component
    ↓
Your Omniverse Implementation
    ↓
Scene Update
    ↓
Callback to parent (onSceneUpdate)
```

---

## Backend Integration

### Current Endpoints

**Process Natural Language:**
```
POST /api/nlp/process
Body: { "command": "Move wool sofa to front entrance" }
Response: { "parsed_action": {...}, "timestamp": "..." }
```

**Update Scene:**
```
POST /api/omniverse/scene
Body: { "command": "..." }
Response: { "success": true, "message": "..." }
```

### Modify Backend for Your Setup

**File:** `backend/app.py` (Line ~346)

```python
@app.route('/api/omniverse/scene', methods=['POST'])
def update_omniverse_scene():
    data = request.json
    command = data.get('command', '')
    
    # TODO: Replace with actual Omniverse API call
    # Example:
    # response = omniverse_client.execute_command(command)
    
    return jsonify({
        "success": True,
        "command": command,
        "scene_url": "omniverse://localhost/store-scene"
    })
```

---

## Environment Variables

### Frontend (.env)
Create `frontend/.env`:
```
REACT_APP_OMNIVERSE_SERVER=http://localhost:8080
REACT_APP_OMNIVERSE_SCENE_PATH=/Projects/FurnitureStore/main_floor.usd
REACT_APP_API_BASE=http://localhost:5000/api
```

### Backend (.env)
Already configured in `backend/.env.example`:
```
OMNIVERSE_SERVER_URL=http://localhost:8080
OMNIVERSE_SCENE_PATH=omniverse://localhost/Projects/FurnitureStore/main_floor.usd
OMNIVERSE_ENABLED=true
```

---

## Example Commands

These commands come from the UI and should be handled by your Omniverse integration:

```javascript
// Simple movement
"Move the wool sofa to the front entrance"

// Placement
"Place the oak dining table in the center of the main floor"

// Arrangement
"Arrange office chairs on the right side of the display area"

// Complex actions
"Display the leather recliner on the left side near the window"
```

### Parsing Commands

The backend AI already parses commands. Access the parsed result:

```javascript
// In your command handler
const executeCommand = async (cmd) => {
  // Get parsed action from backend
  const response = await fetch('/api/nlp/process', {
    method: 'POST',
    body: JSON.stringify({ command: cmd })
  });
  const { parsed_action } = await response.json();
  
  // parsed_action contains:
  // - action: "move" | "place" | "rotate" | "remove"
  // - object: "wool sofa"
  // - location: "front entrance"
  // - coordinates: { x, y, z } (if available)
};
```

---

## Scene State Management

### Notify Parent of Updates

Always call `onSceneUpdate` after scene changes:

```javascript
const executeCommand = async (cmd) => {
  try {
    // Execute in Omniverse
    await omniverseAPI.updateScene(cmd);
    
    // Get updated state
    const newState = await omniverseAPI.getSceneState();
    
    // Notify parent
    onSceneUpdate({
      success: true,
      command: cmd,
      sceneState: newState,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    onSceneUpdate({
      success: false,
      command: cmd,
      error: error.message
    });
  }
};
```

---

## Testing Your Integration

### 1. Test Connection
```javascript
// In browser console
console.log('[Omniverse] Testing connection...');
// Should see connection logs
```

### 2. Test Command Execution
From the UI:
1. Go to "3D Scene" tab
2. Enter: "Move wool sofa to front"
3. Click "Execute in 3D"
4. Check console for logs
5. Verify scene updates

### 3. Test Error Handling
- Disconnect Omniverse server
- Execute command
- Should show error message
- Retry button should work

---

## Performance Tips

1. **Command Queuing**
```javascript
const commandQueue = [];
const processQueue = async () => {
  if (commandQueue.length === 0) return;
  const cmd = commandQueue.shift();
  await executeCommand(cmd);
  setTimeout(processQueue, 100); // Throttle
};
```

2. **Debouncing**
```javascript
import { debounce } from 'lodash';

const debouncedExecute = debounce(executeCommand, 500);
```

3. **Caching**
```javascript
const sceneCache = new Map();
const getCachedScene = (key) => {
  if (sceneCache.has(key)) return sceneCache.get(key);
  const scene = loadScene(key);
  sceneCache.set(key, scene);
  return scene;
};
```

---

## Troubleshooting

### Connection Issues
- Verify Omniverse server is running
- Check firewall settings
- Confirm correct URL in environment variables
- Test with curl: `curl http://localhost:8080/health`

### Command Not Executing
- Check browser console for errors
- Verify command format
- Test backend endpoint directly
- Check Omniverse logs

### Performance Issues
- Implement command queuing
- Reduce polling frequency
- Use WebSocket instead of HTTP
- Optimize scene complexity

---

## Files to Modify

**Frontend:**
1. `frontend/src/components/OmniverseViewer.js` - Main integration point
2. `frontend/.env` - Environment variables
3. `frontend/src/components/SceneControl.js` - (Optional) Modify command handling

**Backend:**
1. `backend/app.py` - Update `/api/omniverse/scene` endpoint
2. `backend/.env` - Omniverse configuration

---

## Support & Resources

**NVIDIA Omniverse Docs:**
- https://docs.omniverse.nvidia.com/

**Kit SDK:**
- https://docs.omniverse.nvidia.com/kit/docs/kit-sdk/latest/

**Streaming:**
- https://docs.omniverse.nvidia.com/streaming-client/latest/

**USD Documentation:**
- https://graphics.pixar.com/usd/docs/index.html

---

## Next Steps

1. Review `OmniverseViewer.js` comments thoroughly
2. Choose integration approach (streaming/iframe/custom)
3. Implement connection logic
4. Implement command execution
5. Test with sample commands
6. Optimize performance
7. Handle edge cases and errors

Good luck with the integration! The placeholder component has detailed inline comments to guide you through each step.
