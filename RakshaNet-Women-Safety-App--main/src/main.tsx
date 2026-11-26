
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import "leaflet/dist/leaflet.css";

  if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("PWA ServiceWorker registration failed: ", err);
      });
    });
  }

  createRoot(document.getElementById("root")!).render(<App />);
  