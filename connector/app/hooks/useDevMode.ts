import React from "react";

let devMode = false;

function toggleDevMode() {
  devMode = !devMode;
  window.dispatchEvent(new Event("devModeChange"));
  return devMode;
}

window["toggleDevMode"] = toggleDevMode;

/**
 * Use this hook to get the current dev mode status.
 * Developer mode is disabled by default. To enable it, call `toggleDevMode()` in the browser console.
 */
export default function useDevMode() {
  const [isDevMode, setisDevMode] = React.useState(devMode);

  React.useEffect(() => {
    const handleDevModeChange = () => setisDevMode(devMode);
    window.addEventListener("devModeChange", handleDevModeChange);
    return () => {
      window.removeEventListener("devModeChange", handleDevModeChange);
    };
  }, []);

  return isDevMode;
}
