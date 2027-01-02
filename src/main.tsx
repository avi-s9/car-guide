import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/overpass/wght.css";
import "@fontsource/overpass-mono/latin-700.css";
import "./index.css";
import "./compare.css";
import "./life.css";
import "./used.css";
import "./taste.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
