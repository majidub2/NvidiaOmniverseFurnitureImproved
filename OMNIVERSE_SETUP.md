# NVIDIA Omniverse WebRTC Integration Setup

## Current Status
✅ Code is ready for Omniverse integration
✅ Gracefully handles missing library (shows placeholder)
✅ When library is installed, will automatically connect

## To Enable Live 3D Streaming

### Step 1: Install Omniverse WebRTC Library

```bash
cd frontend
npm install @nvidia/omniverse-webrtc-streaming-library
```

### Step 2: Configure Your Kit Server

Update `frontend/src/streamProps.ts` with your server details:

```typescript
export const streamProps = {
  streamSource: StreamType.DIRECT,
  streamConfig: {
    server: "YOUR_KIT_SERVER_IP",     // Change this to your Kit server IP
    signalingPort: 49100,             // Must match Kit's WebRTC port
    authenticate: false,
    autoLaunch: true,
    videoElementId: "omniverse-video",
    fps: 30,
    width: 1920, 
    height: 1080,
  },
};
```

### Step 3: Start Your Kit Application

Make sure your Omniverse Kit application is running with WebRTC streaming enabled on port 49100.

### Step 4: Restart Frontend

```bash
npm start
```

The 3D Scene tab will now show live streaming from your Kit server!

## Without Library Installed

The app works perfectly without the Omniverse library installed. The 3D Scene tab shows:
- Clean placeholder UI
- Installation instructions
- Grid background
- No errors or crashes

## Architecture

**Files:**
- `streamProps.ts` - Stream configuration (server IP, port, etc.)
- `OmniverseViewer.tsx` - Video streaming component
- `SceneControl.tsx` - UI for natural language commands

**How it works:**
1. User enters natural language command: "Move sofa to left"
2. Backend sends command to Kit server
3. Kit server updates 3D scene
4. Changes stream back to browser via WebRTC
5. User sees real-time 3D updates

## Troubleshooting

### "Library not installed" placeholder shows
- This is expected if library isn't installed
- Install: `npm install @nvidia/omniverse-webrtc-streaming-library`

### "Connection failed" error
- Check Kit server is running
- Verify IP address in streamProps.ts
- Ensure port 49100 is open
- Check network connectivity

### Video shows but is black
- Kit application may not be streaming
- Check Kit console for WebRTC errors
- Verify video codec settings

## For More Details

See OMNIVERSE_INTEGRATION.md for complete integration guide including:
- Creating USD display files
- Backend API endpoints
- Natural language command processing
- Deployment considerations
