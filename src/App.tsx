import { useEffect } from "react";
import { DemoPage } from "./demo/DemoPage";
import { initConsent } from "./demo/tracking";

// The live demo is one page. The old tabs (#builder, #fastTrack) now land on its sections.
function App() {
  useEffect(() => {
    initConsent();
  }, []);
  return <DemoPage />;
}

export default App;
