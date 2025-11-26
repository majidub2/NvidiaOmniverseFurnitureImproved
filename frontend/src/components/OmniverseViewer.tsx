import React, { useEffect, useState } from "react";

// Conditional import handling
let AppStreamer: any = null;

try {
  const omniverseLib = require("@nvidia/omniverse-webrtc-streaming-library");
  AppStreamer = omniverseLib.AppStreamer;
} catch (error) {
  console.warn("Omniverse WebRTC library not installed - using placeholder mode");
}

interface Props {
  streamProps?: any;
}

const OmniverseViewer: React.FC<Props> = ({ streamProps }) => {
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLibraryAvailable] = useState(AppStreamer !== null);

  useEffect(() => {
    if (!isLibraryAvailable || !streamProps) {
      console.log("Omniverse library not available or streamProps missing - running in placeholder mode");
      return;
    }

    const run = async () => {
      try {
        await AppStreamer.connect(streamProps);
        console.log("Connected to stream");
        setConnected(true);
      } catch (err) {
        console.error("Connection failed", err);
        setError((err as any)?.info ?? "Stream connection failed");
      }
    };
    run();

    return () => {
      if (AppStreamer && AppStreamer.terminate) {
        AppStreamer.terminate();
      }
    };
  }, [streamProps, isLibraryAvailable]);

  // Placeholder mode when library is not available
  if (!isLibraryAvailable) {
    return (
      <div style={{ width: "100%", height: "600px", position: "relative", background: "#111827", borderRadius: "8px" }}>
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          textAlign: "center",
          color: "#9ca3af"
        }}>
          <h3 style={{ fontSize: "1.5rem", marginBottom: "1rem", color: "#d1d5db" }}>
            NVIDIA Omniverse Viewer
          </h3>
          <p style={{ marginBottom: "0.5rem" }}>Integration Ready - Library Required</p>
          <p style={{ fontSize: "0.875rem", color: "#6b7280" }}>
            Install: npm install @nvidia/omniverse-webrtc-streaming-library
          </p>
          <div style={{ 
            marginTop: "2rem", 
            padding: "1rem", 
            background: "#374151", 
            borderRadius: "8px",
            maxWidth: "500px",
            margin: "2rem auto"
          }}>
            <p style={{ fontSize: "0.875rem", lineHeight: "1.6" }}>
              To enable live 3D streaming, install the Omniverse WebRTC library and configure your Kit streaming server.
            </p>
          </div>
        </div>
        <div style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "linear-gradient(rgba(79, 70, 229, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(79, 70, 229, 0.1) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
          opacity: 0.5
        }} />
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "600px", position: "relative" }}>
      <video
        id="omniverse-video"
        autoPlay
        playsInline
        muted
        style={{ width: "100%", height: "100%", background: "black", borderRadius: "8px" }}
      />
      {error && <div style={{
        position: "absolute", inset: 0,
        background: "rgba(255,0,0,0.7)", color: "white",
        display: "flex", justifyContent: "center", alignItems: "center",
        borderRadius: "8px"
      }}>
        {error}
      </div>}
      {connected && <div style={{
        position: "absolute", bottom: 10, left: 10,
        background: "rgba(16, 185, 129, 0.9)", color: "white",
        padding: "6px 12px", borderRadius: 6,
        fontWeight: 600,
        fontSize: "0.875rem"
      }}>● Connected</div>}
    </div>
  );
};

export default OmniverseViewer;
