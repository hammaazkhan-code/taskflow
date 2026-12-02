import { useEffect, useRef, useState } from "react";

export default function RequestNotice() {
  const [showNotice, setShowNotice] = useState(false);
  const activeRequests = useRef(0);
  const timer = useRef(null);

  useEffect(() => {
    function startRequest() {
      if (activeRequests.current === 0) {
        timer.current = window.setTimeout(() => setShowNotice(true), 5000);
      }
      activeRequests.current += 1;
    }
    function endRequest() {
      activeRequests.current = Math.max(0, activeRequests.current - 1);
      if (activeRequests.current === 0) {
        window.clearTimeout(timer.current);
        setShowNotice(false);
      }
    }

    window.addEventListener("taskflow:request-start", startRequest);
    window.addEventListener("taskflow:request-end", endRequest);
    return () => {
      window.removeEventListener("taskflow:request-start", startRequest);
      window.removeEventListener("taskflow:request-end", endRequest);
      window.clearTimeout(timer.current);
    };
  }, []);

  if (!showNotice) return null;
  return (
    <aside className="request-notice" role="status">
      The free server may take about 50 seconds to wake up. Thanks for your patience.
    </aside>
  );
}
