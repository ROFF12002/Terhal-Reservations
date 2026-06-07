import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import ErrorBoundary from "./components/ErrorBoundary.tsx";
import "@fontsource/cairo/300.css";
import "@fontsource/cairo/400.css";
import "@fontsource/cairo/500.css";
import "@fontsource/cairo/600.css";
import "@fontsource/cairo/700.css";
import "@fontsource/cairo/800.css";
import "./index.css";

// Remove error suppression and let exceptions throw naturally
// window.alert = () => {};
// window.confirm = () => true;

// window.addEventListener('error', (event) => {
//   event.preventDefault();
// });

// window.addEventListener('unhandledrejection', (event) => {
//   event.preventDefault();
// });

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
