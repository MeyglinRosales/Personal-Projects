import { useEffect, useMemo, useRef, useState } from "react";
import "./Calculator.css";

const buttons = [
  { t: "C", a: "clear", cls: "op", keyId: "C" },
  { t: "⌫", a: "back", cls: "op", keyId: "Backspace" },
  { t: "%", a: "percent", cls: "op", keyId: "%" },
  { t: "÷", op: "÷", cls: "op", keyId: "/" },

  { t: "7", n: "7", keyId: "7" }, { t: "8", n: "8", keyId: "8" }, { t: "9", n: "9", keyId: "9" }, { t: "×", op: "×", cls: "op", keyId: "*" },

  { t: "4", n: "4", keyId: "4" }, { t: "5", n: "5", keyId: "5" }, { t: "6", n: "6", keyId: "6" }, { t: "-", op: "-", cls: "op", keyId: "-" },

  { t: "1", n: "1", keyId: "1" }, { t: "2", n: "2", keyId: "2" }, { t: "3", n: "3", keyId: "3" }, { t: "+", op: "+", cls: "op", keyId: "+" },

  { t: "0", n: "0", cls: "wide", keyId: "0" },
  { t: ".", n: ".", keyId: "." },
  { t: "=", a: "equals", cls: "eq", keyId: "Enter" },
];

function normalizeKey(k) {
  if (k === "=") return "Enter";
  return k;
}

export default function Calculator() {
  const [curr, setCurr] = useState("0");
  const [prev, setPrev] = useState("");
  const [op, setOp] = useState(null);

  // ✅ tema
  const [theme, setTheme] = useState("dark"); // "dark" | "light"

  // ✅ animación del gatito al "="
  const [catPulse, setCatPulse] = useState(false);
  const catTimer = useRef(null);

  // ✅ tecla activa (glow)
  const [activeKey, setActiveKey] = useState(null);
  const activeTimer = useRef(null);

  // ✅ sonido
  const [soundOn, setSoundOn] = useState(true);
  const audioCtxRef = useRef(null);

  const prettyPrev = useMemo(() => prev, [prev]);

  const [showHistory, setShowHistory] = useState(false);


  // Aplica tema al root
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  function flashKey(keyId) {
    const id = normalizeKey(keyId);
    setActiveKey(id);
    if (activeTimer.current) clearTimeout(activeTimer.current);
    activeTimer.current = setTimeout(() => setActiveKey(null), 120);
  }

  function pulseCat() {
    setCatPulse(true);
    if (catTimer.current) clearTimeout(catTimer.current);
    catTimer.current = setTimeout(() => setCatPulse(false), 420);
  }

  function popSound() {
    if (!soundOn) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      const o = ctx.createOscillator();
      const g = ctx.createGain();

      o.type = "triangle";
      o.frequency.setValueAtTime(640, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.06);

      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);

      o.connect(g);
      g.connect(ctx.destination);

      o.start();
      o.stop(ctx.currentTime + 0.09);
    } catch {}
  }

  function inputNum(x) {
    setCurr((c) => {
      if (c === "Error") return x === "." ? "0." : x;
      if (x === "." && c.includes(".")) return c;
      if (c === "0" && x !== ".") return x;
      return c + x;
    });
  }

  function clearAll() {
    setCurr("0");
    setPrev("");
    setOp(null);
  }

  function backspace() {
    setCurr((c) => {
      if (c === "Error") return "0";
      if (c.length <= 1) return "0";
      return c.slice(0, -1);
    });
  }

  function percent() {
    setCurr((c) => {
      const n = parseFloat(c);
      if (Number.isNaN(n)) return c;
      return String(n / 100);
    });
  }

  function compute(a, b, oper) {
    if (oper === "+") return a + b;
    if (oper === "-") return a - b;
    if (oper === "×") return a * b;
    if (oper === "÷") return b === 0 ? NaN : a / b;
    return b;
  }

  function doEquals() {
    if (!op || !prev) return;

    const a = parseFloat(prev.split(" ")[0]);
    const b = parseFloat(curr);
    const oper = op;

    const r = compute(a, b, oper);

    setPrev("");
    setOp(null);

    if (Number.isNaN(r)) {
      setCurr("Error");
      pulseCat();
      return;
    }

    const result = String(Math.round(r * 1e9) / 1e9);
    setCurr(result);


    // ✅ animación gatito
    pulseCat();
  }

  function setOperation(nextOp) {
    if (curr === "Error") return;

    if (op && prev) {
      const a = parseFloat(prev.split(" ")[0]);
      const b = parseFloat(curr);
      const r = compute(a, b, op);

      if (Number.isNaN(r)) {
        setCurr("Error");
        setPrev("");
        setOp(null);
        pulseCat();
        return;
      }

      setPrev(`${r} ${nextOp}`);
      setOp(nextOp);
      setCurr("0");
      return;
    }

    setOp(nextOp);
    setPrev(`${curr} ${nextOp}`);
    setCurr("0");
  }

  function onPress(btn) {
    popSound();
    flashKey(btn.keyId || btn.t);

    if (btn.n) inputNum(btn.n);
    if (btn.op) setOperation(btn.op);

    if (btn.a === "clear") clearAll();
    if (btn.a === "back") backspace();
    if (btn.a === "percent") percent();
    if (btn.a === "equals") doEquals();
  }

  // ⌨️ teclado
  useEffect(() => {
    function onKeyDown(e) {
      const k = e.key;
      flashKey(k);

      const relevant =
        /^[0-9]$/.test(k) || ["+", "-", "*", "/", ".", "Enter", "Backspace", "Escape", "%", "="].includes(k);
      if (relevant) popSound();

      if (/^[0-9]$/.test(k)) return inputNum(k);
      if (k === ".") return inputNum(".");
      if (k === "+") return setOperation("+");
      if (k === "-") return setOperation("-");
      if (k === "*") return setOperation("×");
      if (k === "/") return setOperation("÷");
      if (k === "%") return percent();
      if (k === "Enter" || k === "=") return doEquals();
      if (k === "Backspace") return backspace();
      if (k === "Escape") return clearAll();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundOn, curr, prev, op]);

  useEffect(() => {
    return () => {
      if (activeTimer.current) clearTimeout(activeTimer.current);
      if (catTimer.current) clearTimeout(catTimer.current);
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close(); } catch {}
      }
    };
  }, []);

  return (
    <section className="calc cat">
      {/* Orejitas */}
      <div className="ears" aria-hidden="true">
        <div className="ear"></div>
        <div className="ear"></div>
      </div>

      <header className="top">
        <div className={`sticker ${catPulse ? "pulse" : ""}`} aria-hidden="true">🐱</div>

        <div className="title">
          <h1>CatCalc</h1>
          <p>Calculadora Gatito</p>
        </div>

        {/* Botón tema */}
        <button
          className="chip"
          type="button"
          onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          title="Cambiar tema"
        >
          {theme === "dark" ? "🌙" : "🌞"}
        </button>

        {/* Botón sonido */}
        <button
          className={`sound ${soundOn ? "on" : "off"}`}
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          title={soundOn ? "Pop: ON" : "Pop: OFF"}
        >
          {soundOn ? "🐾" : "🙀"}
        </button>
      </header>

      <div className="screen">
        <div className="prev">{prettyPrev}</div>
        <div className="curr">{curr}</div>
      </div>

      <div className="keys">
        {buttons.map((b, i) => {
          const isActive = activeKey && normalizeKey(b.keyId) === normalizeKey(activeKey);
          return (
            <button
              key={i}
              className={`key ${b.cls || ""} ${isActive ? "active" : ""}`}
              onClick={() => onPress(b)}
              type="button"
              aria-label={b.t}
            >
              {b.t}
            </button>
          );
        })}
      </div>
      <footer className="hint">
        Tip: teclado + pop 🐾 (Esc limpia) — click en un resultado del historial
      </footer>
    </section>
  );
}
