import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import FlutedGlassBackground from "./FlutedGlassBackground.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <FlutedGlassBackground />
    <App />
  </React.StrictMode>
);
