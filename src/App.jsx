import { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const RATES = {
  official: { USD: { buy: 134.0, sell: 135.0 }, EUR: { buy: 143.27, sell: 144.70 }, TRY: { buy: 2.60, sell: 2.63 }, SYP: { buy: 1, sell: 1 } },
  black: { USD: { buy: 148.5, sell: 149.5 }, EUR: { buy: 161.5, sell: 164.5 }, TRY: { buy: 2.84, sell: 2.90 }, SYP: { buy: 1, sell: 1 } },
};

const HISTORY_USD_SYP = [
  { date: "12-09", rate: 154.75 }, { date: "12-13", rate: 157.25 }, { date: "12-15", rate: 159.50 },
  { date: "12-19", rate: 158.50 }, { date: "12-20", rate: 158.00 }, { date: "12-21", rate: 150.50 }, { date: "12-22", rate: 149.50 },
];

const CURRENCIES = [
  { code: "USD", label: "دولار أمريكي", flag: "🇺🇸" },
  { code: "EUR", label: "يورو", flag: "🇪🇺" },
  { code: "TRY", label: "ليرة تركية", flag: "🇹🇷" },
  { code: "SYP", label: "ليرة سورية", flag: "🇸🇾" },
];

function convert(amount, from, to, market) {
  const rates = RATES[market];
  return amount * (rates[from].sell / rates[to].buy);
}

export default function App() {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("SYP");
  const [market, setMarket] = useState("black");
 const [dark, setDark] = useState(true);

  const numericAmount = parseFloat(amount) || 0;
  const result = convert(numericAmount, from, to, market);

  const trend = useMemo(() => {
    if (from !== "USD" || to !== "SYP") return null;
    const first = HISTORY_USD_SYP[0].rate;
    const last = HISTORY_USD_SYP[HISTORY_USD_SYP.length - 1].rate;
    const change = ((last - first) / first) * 100;
    return { change, direction: change >= 0 ? "up" : "down" };
  }, [from, to]);

 
  const theme = dark
    ? {
        card: "rgba(15, 23, 42, 0.78)",
        text: "#e2e8f0",
        sub: "#94a3b8",
        border: "rgba(148, 163, 184, 0.22)",
        accent: "#38bdf8",
        green: "#4ade80",
        red: "#f87171",
        inputBg: "rgba(30, 41, 59, 0.85)",
      }
    : {
        card: "rgba(226, 240, 255, 0.55)",
        text: "#0f172a",
        sub: "#334155",
        border: "rgba(255, 255, 255, 0.55)",
        accent: "#1d4ed8",
        green: "#15803d",
        red: "#b91c1c",
        inputBg: "rgba(240, 248, 255, 0.7)",
      };

  return (
    <>
      <div className={`sky-bg ${dark ? "night" : ""}`}>
        <div className="cloud cloud-1" />
        <div className="cloud cloud-2" />
        <div className="cloud cloud-3" />
        <div className="cloud cloud-4" />
      </div>

      <div style={{ minHeight: "100vh", color: theme.text, fontFamily: "system-ui, sans-serif", padding: 20, transition: "all 0.3s", direction: "rtl" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <h1 style={{ fontSize: 24, margin: 0, textShadow: dark ? "0 1px 4px #000" : "0 1px 4px rgba(255,255,255,0.8)" }}>محول العملات</h1>
            <button onClick={() => setDark(!dark)} style={{ background: theme.card, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 14, backdropFilter: "blur(10px)" }}>
              {dark ? "☀️ نهاري" : "🌙 ليلي"}
            </button>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            {[{ key: "official", label: "السعر الرسمي (المصرف المركزي)" }, { key: "black", label: "السوق الموازية (السوداء)" }].map((m) => (
              <button key={m.key} onClick={() => setMarket(m.key)} style={{ flex: 1, padding: "10px 12px", borderRadius: 8, border: `1px solid ${market === m.key ? theme.accent : theme.border}`, background: market === m.key ? theme.accent : theme.card, color: market === m.key ? "#fff" : theme.text, cursor: "pointer", fontSize: 13, fontWeight: market === m.key ? 600 : 400, backdropFilter: "blur(10px)" }}>
                {m.label}
              </button>
            ))}
          </div>

          <div style={{ background: theme.card, borderRadius: 14, padding: 20, border: `1px solid ${theme.border}`, marginBottom: 20, backdropFilter: "blur(14px)", boxShadow: dark ? "0 8px 30px rgba(0,0,0,0.4)" : "0 8px 30px rgba(100,150,200,0.15)" }}>
            <label style={{ display: "block", fontSize: 13, color: theme.sub, marginBottom: 6 }}>المبلغ</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: 8, border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: 18, boxSizing: "border-box", marginBottom: 16 }} />

            <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: "block", fontSize: 13, color: theme.sub, marginBottom: 6 }}>من</label>
                <select value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: 15 }}>
                  {CURRENCIES.map((c) => (<option key={c.code} value={c.code}>{c.flag} {c.label}</option>))}
                </select>
              </div>

              <button onClick={() => { setFrom(to); setTo(from); }} style={{ marginTop: 22, background: theme.inputBg, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: "10px 12px", cursor: "pointer", fontSize: 18 }}>⇄</button>

              <div style={{ flex: 1 }}>
                <label style={{ display: "block", fontSize: 13, color: theme.sub, marginBottom: 6 }}>إلى</label>
                <select value={to} onChange={(e) => setTo(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: 15 }}>
                  {CURRENCIES.map((c) => (<option key={c.code} value={c.code}>{c.flag} {c.label}</option>))}
                </select>
              </div>
            </div>

            <div style={{ background: theme.inputBg, borderRadius: 8, padding: 16, textAlign: "center" }}>
              <div style={{ fontSize: 13, color: theme.sub, marginBottom: 4 }}>{numericAmount.toLocaleString()} {from} =</div>
              <div style={{ fontSize: 30, fontWeight: 700, color: theme.accent }}>{result.toLocaleString(undefined, { maximumFractionDigits: 2 })} {to}</div>
              <div style={{ fontSize: 12, color: theme.sub, marginTop: 6 }}>1 {from} = {(RATES[market][from].sell / RATES[market][to].buy).toFixed(4)} {to} · {market === "official" ? "سعر رسمي" : "سوق موازية"}</div>
            </div>
          </div>

          {trend && (
            <div style={{ background: theme.card, borderRadius: 14, padding: 20, border: `1px solid ${theme.border}`, marginBottom: 20, backdropFilter: "blur(14px)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h2 style={{ fontSize: 16, margin: 0 }}>اتجاه USD/SYP (7 أيام)</h2>
                <span style={{ fontSize: 16, fontWeight: 700, color: trend.direction === "up" ? theme.red : theme.green }}>{trend.direction === "up" ? "▲" : "▼"} {Math.abs(trend.change).toFixed(2)}%</span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={HISTORY_USD_SYP}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: theme.sub }} />
                  <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: theme.sub }} />
                  <Tooltip contentStyle={{ background: theme.card, border: `1px solid ${theme.border}`, borderRadius: 8 }} labelStyle={{ color: theme.text }} />
                  <Line type="monotone" dataKey="rate" stroke={theme.accent} strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
              <div style={{ fontSize: 12, color: theme.sub, marginTop: 8, textAlign: "center" }}>المصدر: السوق الموازية (بيانات تجريبية من تقارير إخبارية)</div>
            </div>
          )}

          <div style={{ background: theme.card, borderRadius: 14, padding: 20, border: `1px solid ${theme.border}`, backdropFilter: "blur(14px)" }}>
            <h2 style={{ fontSize: 16, marginTop: 0, marginBottom: 12 }}>أسعار {market === "official" ? "المصرف المركزي" : "السوق الموازية"} (للسوري)</h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ color: theme.sub, textAlign: "right" }}>
                  <th style={{ padding: "8px 4px", borderBottom: `1px solid ${theme.border}` }}>العملة</th>
                  <th style={{ padding: "8px 4px", borderBottom: `1px solid ${theme.border}` }}>شراء</th>
                  <th style={{ padding: "8px 4px", borderBottom: `1px solid ${theme.border}` }}>مبيع</th>
                </tr>
              </thead>
              <tbody>
                {CURRENCIES.filter((c) => c.code !== "SYP").map((c) => (
                  <tr key={c.code} style={{ textAlign: "right" }}>
                    <td style={{ padding: "10px 4px", borderBottom: `1px solid ${theme.border}` }}>{c.flag} {c.label}</td>
                    <td style={{ padding: "10px 4px", borderBottom: `1px solid ${theme.border}` }}>{RATES[market][c.code].buy.toLocaleString()}</td>
                    <td style={{ padding: "10px 4px", borderBottom: `1px solid ${theme.border}` }}>{RATES[market][c.code].sell.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p style={{ fontSize: 12, color: theme.sub, textAlign: "center", marginTop: 16 }}>الأسعار الرسمية من مصرف سورية المركزي · أسعار السوق الموازية من مصادر إخبارية · للاسترشاد فقط</p>
        </div>
      </div>
    </>
  );
}