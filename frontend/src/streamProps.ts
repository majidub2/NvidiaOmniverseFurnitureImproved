// Conditional import - won't break if library not installed
let StreamType: any = { DIRECT: "DIRECT" };

try {
  const omniverseLib = require("@nvidia/omniverse-webrtc-streaming-library");
  StreamType = omniverseLib.StreamType;
} catch (error) {
  console.warn("Omniverse library not installed - using mock StreamType");
}

export const streamProps: any = {
  streamSource: StreamType.DIRECT || "DIRECT",
  streamConfig: {
    server: "172.16.0.47",          // Kit server IP
    signalingPort: 49100,           // Must match Kit's WebRTC port
    authenticate: false,
    autoLaunch: true,
    videoElementId: "omniverse-video", // MUST match <video> element id
    fps: 30,
    width: 1920, 
    height: 1080,
    onStart: (evt: any) => console.log("Stream started", evt),
    onStop: (evt: any) => console.log("Stream stopped", evt),
    onStreamStats: (stats: any) => console.log("Stream stats", stats),
    onCustomEvent: (msg: any) => console.log("Custom event:", msg),
  },
};
