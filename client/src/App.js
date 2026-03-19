import { useEffect, useState, useCallback } from "react";
import Quill from "quill";
import "quill/dist/quill.snow.css";
import { io } from "socket.io-client";

const SAVE_INTERVAL = 2000;

function App() {
  const [socket, setSocket] = useState(null);
  const [quill, setQuill] = useState(null);
  const [docId, setDocId] = useState(null);

  // Get new document ID
  useEffect(() => {
    fetch("http://localhost:5000/new")
      .then((res) => res.text())
      .then((id) => setDocId(id));
  }, []);

  // Connect to backend
  useEffect(() => {
    const s = io("http://localhost:5000");
    setSocket(s);
    return () => s.disconnect();
  }, []);

  // Load document
  useEffect(() => {
    if (!socket || !quill || !docId) return;

    socket.once("load-document", (data) => {
      quill.setContents(data);
      quill.enable();
    });

    socket.emit("get-document", docId);
  }, [socket, quill, docId]);

  // Receive changes
  useEffect(() => {
    if (!socket || !quill) return;

    const handler = (delta) => {
      quill.updateContents(delta);
    };

    socket.on("receive-changes", handler);
    return () => socket.off("receive-changes", handler);
  }, [socket, quill]);

  // Send changes
  useEffect(() => {
    if (!socket || !quill) return;

    const handler = (delta, oldDelta, source) => {
      if (source !== "user") return;
      socket.emit("send-changes", delta);
    };

    quill.on("text-change", handler);
    return () => quill.off("text-change", handler);
  }, [socket, quill]);

  // Auto save
  useEffect(() => {
    if (!socket || !quill) return;

    const interval = setInterval(() => {
      socket.emit("save-document", quill.getContents());
    }, SAVE_INTERVAL);

    return () => clearInterval(interval);
  }, [socket, quill]);

  // Editor setup
  const wrapperRef = useCallback((wrapper) => {
    if (!wrapper) return;

    wrapper.innerHTML = "";
    const editor = document.createElement("div");
    wrapper.append(editor);

    const q = new Quill(editor, { theme: "snow" });
    q.disable();
    q.setText("Loading...");
    setQuill(q);
  }, []);

  return (
    <div>
      <h2>Real-Time Collaborative Editor</h2>
      <p>Document ID: {docId}</p>
      <div ref={wrapperRef}></div>
    </div>
  );
}

export default App;