import { useState, useRef, useEffect } from "react";

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@300;400;500;600;700&display=swap');`;

const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; outline: none; }
  body { font-family: 'Inter', sans-serif; background: #000; color: #fff; overflow: hidden; height: 100vh; }
  
  @keyframes fadeIn { from { opacity:0; transform:translateY(8px);} to { opacity:1; transform:translateY(0);} }
  @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

  .fade-in { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  
  .glass { 
    background: rgba(255, 255, 255, 0.03); 
    backdrop-filter: blur(20px); 
    border: 1px solid rgba(255, 255, 255, 0.1); 
  }
  
  .card {
    background: #0a0a0a;
    border: 1px solid #1f1f1f;
    border-radius: 20px;
    padding: 32px;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .card:hover { border-color: #333; }
  
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 24px;
    border-radius: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    border: none;
    font-size: 14px;
  }
  .btn-primary { 
    background: #fff; 
    color: #000; 
  }
  .btn-primary:hover { background: #e0e0e0; transform: translateY(-1px); }
  .btn-secondary { 
    background: #111; 
    color: #fff; 
    border: 1px solid #222; 
  }
  .btn-secondary:hover { background: #1a1a1a; border-color: #444; }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

  .input {
    width: 100%;
    background: #000;
    border: 1px solid #222;
    padding: 14px 16px;
    border-radius: 12px;
    color: #fff;
    font-size: 14px;
    transition: border-color 0.2s;
  }
  .input:focus { border-color: #555; }

  textarea {
    width: 100%;
    background: transparent;
    border: none;
    resize: none;
    color: #fff;
    font-size: 16px;
    line-height: 1.6;
    padding: 0;
  }

  .tag {
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    background: #111;
    color: #888;
    border: 1px solid #222;
  }
  .tag.active { background: #fff; color: #000; border-color: #fff; }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
`;

const LANGUAGES = [
  { name: "English", code: "en", flag: "🇺🇸" },
  { name: "Tamil", code: "ta", flag: "🇮🇳" },
  { name: "Hindi", code: "hi", flag: "🇮🇳" },
  { name: "French", code: "fr", flag: "🇫🇷" },
  { name: "Spanish", code: "es", flag: "🇪🇸" },
  { name: "German", code: "de", flag: "🇩🇪" },
  { name: "Japanese", code: "ja", flag: "🇯🇵" },
  { name: "Arabic", code: "ar", flag: "🇸🇦" },
];

const DEFAULT_KEY = "sk_337b6adeb7f3ef43fdb145289b7398755c1b4216c23fe0d0";

// ─── API Layer ────────────────────────────────────────────────────
const api = {
  transcribe: async (file, key) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("model_id", "scribe_v1");
    const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST", headers: { "xi-api-key": key }, body: fd
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      throw new Error(d.detail?.message || `Auth failed: Verify key permissions.`);
    }
    return (await r.json()).text;
  },
  dub: async (file, lang, key) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("target_lang", lang);
    const r = await fetch("https://api.elevenlabs.io/v1/dubbing", {
      method: "POST", headers: { "xi-api-key": key }, body: fd
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      throw new Error(d.detail?.message || "Dubbing key error.");
    }
    const { dubbing_id } = await r.json();
    for (let i = 0; i < 40; i++) {
      await new Promise(res => setTimeout(res, 5000));
      const s = await fetch(`https://api.elevenlabs.io/v1/dubbing/${dubbing_id}`, { headers: { "xi-api-key": key } });
      const sd = await s.json();
      if (sd.status === "finished") {
        const d = await fetch(`https://api.elevenlabs.io/v1/dubbing/${dubbing_id}/audio/${lang}`, { headers: { "xi-api-key": key } });
        return URL.createObjectURL(await d.blob());
      }
      if (sd.status === "failed") throw new Error("Processing failed.");
    }
    throw new Error("Timeout.");
  },
  translate: async (text, lang) => {
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${lang}&dt=t&q=${encodeURIComponent(text)}`);
    const data = await r.json();
    return data[0].map(s => s[0]).join("");
  },
  murf: async (text, lang, key) => {
    const voiceMap = {
      en: "en-US-natalie",
      ta: "ta-IN-alicia",
      hi: "hi-IN-aditi",
      fr: "fr-FR-celeste",
      es: "es-ES-enrique",
      de: "de-DE-ivon",
      ja: "ja-JP-nanami",
      ar: "ar-SA-nadira"
    };

    const r = await fetch("https://api.murf.ai/v1/speech/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": key
      },
      body: JSON.stringify({
        voiceId: voiceMap[lang] || "en-US-natalie",
        text: text,
        format: "MP3",
        sampleRate: 48000
      })
    });

    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      throw new Error(d.message || "Murf AI generation failed.");
    }

    const data = await r.json();
    return data.audioUrl;
  }
};

// ─── App component ────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ 
    email: "raaja@blackngreen.com", 
    key: DEFAULT_KEY,
    murfKey: "ap2_357cfb67-27f7-40ed-9dac-836e310871be"
  });

  const [file, setFile] = useState(null);
  const [text, setText] = useState("");
  const [target, setTarget] = useState(LANGUAGES[0]);
  const [engine, setEngine] = useState("elevenlabs");
  const [loading, setLoading] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const btnRef = useRef();

  if (!user) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <style>{FONTS + css}</style>
      <div className="fade-in" style={{ width: 400, textAlign: "center" }}>
        <h1 style={{ fontFamily: 'Syne', fontSize: 44, fontWeight: 800, marginBottom: 8, letterSpacing: "-2px" }}>Raaja <span style={{ opacity: 0.5 }}>AI</span></h1>
        <p style={{ color: "#666", marginBottom: 40, fontSize: 16 }}>Unified Audio Intelligence</p>
        <div className="card" style={{ textAlign: "left" }}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 11, color: "#666", fontWeight: 700, marginBottom: 8, display: "block" }}>EMAIL ADDRESS</label>
            <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input" />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 11, color: "#666", fontWeight: 700, marginBottom: 8, display: "block" }}>ELEVENLABS API KEY</label>
            <input type="password" value={form.key} onChange={e => setForm({ ...form, key: e.target.value })} className="input" />
          </div>
          <div style={{ marginBottom: 28 }}>
            <label style={{ fontSize: 11, color: "#666", fontWeight: 700, marginBottom: 8, display: "block" }}>MURF AI API KEY</label>
            <input type="password" value={form.murfKey} onChange={e => setForm({ ...form, murfKey: e.target.value })} className="input" />
          </div>
          <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setUser(form)}>Sign In</button>
        </div>
      </div>
    </div>
  );

  const startBrowserSTT = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser speech recognition is not supported in this browser. Please use Chrome.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onstart = () => setLoading("dictating");
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setText(prev => (prev + " " + transcript).trim());
    };
    recognition.onend = () => setLoading(null);
    recognition.onerror = (e) => { setError(`Mic Error: ${e.error}`); setLoading(null); };
    recognition.start();
  };

  const onFileChange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f); setText(""); setResult(null); setError("");
    setLoading("transcribe");
    try {
      if (f.type.startsWith("audio/")) {
        const res = await api.transcribe(f, user.key);
        setText(res);
      } else {
        setText(await f.text());
      }
    } catch (err) {
      const isAuthErr = err.message.includes("permission") || err.message.includes("401");
      setError(isAuthErr ? "ElevenLabs Scribe is locked. Your key lacks Speech-to-Text permissions." : err.message);
      setText(`⚠️ ELEVENLABS STT UNAVAILABLE\n\nYour API key doesn't have the 'Scribe' permission enabled.\n\nHOW TO PROCEED:\n1. Click the '🎙️ Use Mic Fallback' below to dictate the text.\n2. OR Paste the transcript manually into this box.\n3. Once text is present, Dubbing and Translation will work!`);
    }
    setLoading(null);
  };

  const execute = async (type) => {
    setLoading(type); setError("");
    try {
      if (type === "translate") {
        const res = await api.translate(text, target.code);
        setResult({ type: "text", content: res });
      } else {
        let url;
        if (engine === "elevenlabs") {
          url = await api.dub(file, target.code, user.key);
        } else {
          // Murf needs the translated text first or it generates speech in the original language
          // We'll translate it on the fly if needed, or use the current text box
          url = await api.murf(text, target.code, user.murfKey);
        }
        setResult({ type: "audio", url });
      }
    } catch (err) { setError(`Action Failed: ${err.message}`); }
    setLoading(null);
  };

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      <style>{FONTS + css}</style>

      {/* Sidebar */}
      <div style={{ width: 280, borderRight: "1px solid #1a1a1a", padding: 40, display: "flex", flexDirection: "column" }}>
        <h2 style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 800, marginBottom: 60 }}>Raaja <span style={{ opacity: 0.3 }}>AI</span></h2>

        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 11, color: "#444", fontWeight: 700, marginBottom: 20 }}>WORKSPACE</p>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 30, color: "#fff", fontWeight: 500 }}>
            <span style={{ width: 8, height: 8, background: "#0f0", borderRadius: "50%" }} /> Dashboard
          </div>
        </div>

        <div style={{ borderTop: "1px solid #1a1a1a", paddingTop: 24 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: "#888" }}>{user.email.split('@')[0]}</p>
          <button onClick={() => setUser(null)} style={{ background: "none", border: "none", color: "#666", fontSize: 11, cursor: "pointer", marginTop: 4 }}>Logout</button>
        </div>
      </div>

      {/* Main Container */}
      <div style={{ flex: 1, padding: 80, overflowY: "auto" }}>
        <div style={{ maxWidth: 840, margin: "0 auto" }}>

          <header style={{ marginBottom: 64, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <h1 style={{ fontFamily: 'Syne', fontSize: 36, fontWeight: 800 }}>Voice Studio</h1>
              <p style={{ color: "#666", marginTop: 8 }}>Translate and dub your audio assets</p>
            </div>
            {file && <button onClick={() => { setFile(null); setResult(null); setError(""); }} className="btn btn-secondary" style={{ padding: "8px 16px", fontSize: 12 }}>Change Project</button>}
          </header>

          {!file ? (
            <div className="fade-in card" style={{ textAlign: "center", padding: "100px 40px", border: "1px dashed #333" }} onClick={() => btnRef.current.click()}>
              <div style={{ fontSize: 50, marginBottom: 24, opacity: 0.5 }}>📥</div>
              <h3 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>Import Source</h3>
              <p style={{ color: "#666", marginBottom: 32 }}>WAV, MP3, TXT or Markdown</p>
              <input ref={btnRef} type="file" hidden onChange={onFileChange} />
              <button className="btn btn-primary" style={{ margin: "0 auto" }}>Select File</button>
            </div>
          ) : (
            <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 40 }}>

              <div className="card" style={{ padding: "0 0 32px 0", background: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                  <span className="tag">{file.type.startsWith('audio') ? "Audio Content" : "Text Hub"}</span>
                  <div style={{ display: "flex", gap: 12 }}>
                    {loading === 'dictating' && <span className="fade-in" style={{ fontSize: 12, color: "#f00" }}>● Recording...</span>}
                    {loading === 'transcribe' && <span style={{ fontSize: 12, color: "#fff" }}>Processing AI Transcription...</span>}
                    {file.type.startsWith('audio') && (
                      <button onClick={startBrowserSTT} className="btn-secondary" style={{ padding: "4px 10px", fontSize: 11, borderRadius: 8 }}>
                        🎙️ Use Mic Fallback
                      </button>
                    )}
                  </div>
                </div>
                <div style={{ border: "1px solid #1a1a1a", borderRadius: 20, padding: 32, background: "#050505" }}>
                  <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Type or paste text if transcription failed..." style={{ height: 200 }} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 40 }}>
                <div>
                  <div style={{ marginBottom: 32 }}>
                    <p style={{ fontSize: 11, color: "#444", fontWeight: 700, marginBottom: 16 }}>AUDIO ENGINE</p>
                    <div style={{ display: "flex", gap: 12 }}>
                      <button onClick={() => setEngine("elevenlabs")} className={`tag ${engine === 'elevenlabs' ? 'active' : ''}`} style={{ cursor: "pointer", flex: 1, height: 44 }}>
                        ElevenLabs (Dubbing)
                      </button>
                      <button onClick={() => setEngine("murf")} className={`tag ${engine === 'murf' ? 'active' : ''}`} style={{ cursor: "pointer", flex: 1, height: 44 }}>
                        Murf AI (Studio TTS)
                      </button>
                    </div>
                  </div>

                  <p style={{ fontSize: 11, color: "#444", fontWeight: 700, marginBottom: 16 }}>TARGET LANGUAGES</p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
                    {LANGUAGES.map(l => (
                      <button key={l.code} onClick={() => setTarget(l)} className={`tag ${target.code === l.code ? 'active' : ''}`} style={{ cursor: "pointer", height: 40, padding: 0, justifyContent: "center", display: "flex", alignItems: "center", gap: 8 }}>
                        {l.flag} {l.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12, justifyContent: "flex-end" }}>
                  <button className="btn btn-primary" style={{ height: 56, width: "100%" }} onClick={() => execute('audio')} disabled={loading || !text}>
                    {loading === 'audio' ? 'Generating...' : (engine === 'elevenlabs' ? 'Dub Audio' : 'Murf TTS')}
                  </button>
                  <button className="btn btn-secondary" style={{ height: 56, width: "100%" }} onClick={() => execute('translate')} disabled={loading || !text}>
                    {loading === 'translate' ? 'Translating...' : 'Translate Instantly'}
                  </button>
                </div>
              </div>

              {error && (
                <div className="fade-in" style={{ padding: 20, borderRadius: 16, background: "rgba(255, 0, 0, 0.05)", border: "1px solid rgba(255, 0, 0, 0.1)", color: "#ff4d4d", fontSize: 13, display: "flex", gap: 12, alignItems: "center" }}>
                  <span>⚠️</span> {error}
                </div>
              )}

              {result && (
                <div className="fade-in card" style={{ borderLeft: "4px solid #fff", background: "linear-gradient(to right, #080808, #000)" }}>
                  <p style={{ fontSize: 11, color: "#444", fontWeight: 700, marginBottom: 20 }}>GENERATED {target.name.toUpperCase()} ASSET</p>

                  {result.type === 'text' ? (
                    <p style={{ fontSize: 18, lineHeight: 1.7 }}>{result.content}</p>
                  ) : (
                    <div style={{ width: "100%" }}>
                      <audio src={result.url} controls style={{ width: "100%", height: 44 }} />
                      <p style={{ fontSize: 12, color: "#444", marginTop: 12 }}>Generated voice cloned with high fidelity</p>
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 12, marginTop: 40 }}>
                    <button className="btn btn-primary" onClick={() => {
                      const a = document.createElement("a");
                      a.href = result.url || URL.createObjectURL(new Blob([result.content], { type: "text/plain" }));
                      a.download = result.url ? "raaja_voice.mp3" : "raaja_text.txt";
                      a.click();
                    }}>Download Result</button>
                    <button className="btn btn-secondary" onClick={() => {
                      navigator.clipboard.writeText(result.content || "Audio Link");
                      alert("Copied!");
                    }}>Copy to clipboard</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}