import { useState, useMemo, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const FALLBACK_RATES = {
  official: {
    USD: { buy: 134.0, sell: 135.0 },
    EUR: { buy: 143.27, sell: 144.70 },
    TRY: { buy: 2.60, sell: 2.63 },
    SYP: { buy: 1, sell: 1 },
  },
  black: {
    USD: { buy: 148.5, sell: 149.5 },
    EUR: { buy: 161.5, sell: 164.5 },
    TRY: { buy: 2.84, sell: 2.90 },
    SYP: { buy: 1, sell: 1 },
  },
};

const HISTORY_USD_SYP = [
  { date: "12-09", rate: 154.75 },
  { date: "12-13", rate: 157.25 },
  { date: "12-15", rate: 159.50 },
  { date: "12-19", rate: 158.50 },
  { date: "12-20", rate: 158.00 },
  { date: "12-21", rate: 150.50 },
  { date: "12-22", rate: 149.50 },
];

const CURRENCIES = [
  { code: "USD", label: "دولار أمريكي", flag: "🇺🇸" },
  { code: "EUR", label: "يورو", flag: "🇪🇺" },
  { code: "TRY", label: "ليرة تركية", flag: "🇹🇷" },
  { code: "SYP", label: "ليرة سورية", flag: "🇸🇾" },
];

function convert(amount, from, to, market, rates, tcmbRates) {
  const tcmbCodes = ["USD", "EUR", "TRY"];
  if (tcmbCodes.includes(from) && tcmbCodes.includes(to) && tcmbRates) {
    if (from === to) return amount;
    if (from === "TRY") {
      const r = to === "USD" ? tcmbRates.USD.buy : to === "EUR" ? tcmbRates.EUR.buy : 1;
      return amount * r;
    }
    if (to === "TRY") {
      const r = from === "USD" ? 1 / tcmbRates.USD.sell : from === "EUR" ? 1 / tcmbRates.EUR.sell : 1;
      return amount * r;
    }
    const fromTry = from === "USD" ? 1 / tcmbRates.USD.sell : 1 / tcmbRates.EUR.sell;
    const toTry = to === "USD" ? 1 / tcmbRates.USD.sell : 1 / tcmbRates.EUR.sell;
    return amount * (fromTry / toTry);
  }
  const r = rates[market];
  if (!r || !r[from] || !r[to]) return 0;
  return amount * (r[from].sell / r[to].buy);
}

function buildChartData(from, to, market, rates, tcmbHistory) {
  if (from === to) return [];
  if (from === "USD" && to === "SYP") return HISTORY_USD_SYP.map((p) => ({ date: p.date, rate: p.rate }));
  if (from === "SYP" && to === "USD") return HISTORY_USD_SYP.map((p) => ({ date: p.date, rate: 1 / p.rate }));

  const key = (c) => (c === "USD" ? "usdTry" : c === "EUR" ? "eurTry" : null);

  if ((from === "USD" || from === "EUR") && to === "TRY" && tcmbHistory?.length) {
    return tcmbHistory.map((h) => ({ date: h.date, rate: h[key(from)] }));
  }
  if (from === "TRY" && (to === "USD" || to === "EUR") && tcmbHistory?.length) {
    return tcmbHistory.map((h) => ({ date: h.date, rate: 1 / h[key(to)] }));
  }
  if ((from === "USD" || from === "EUR") && (to === "USD" || to === "EUR") && tcmbHistory?.length) {
    return tcmbHistory.map((h) => ({ date: h.date, rate: h[key(from)] / h[key(to)] }));
  }

  const current = rates[market];
  if (!current[from] || !current[to]) return [];
  const currentCross = current[from].sell / current[to].buy;
  const base = HISTORY_USD_SYP[0].rate;
  return HISTORY_USD_SYP.map((p) => ({
    date: p.date,
    rate: currentCross * (p.rate / base),
    estimated: true,
  }));
}

function describePair(from, to) {
  const names = {
    USD: { one: "دولار أمريكي", by: "بالدولار الأمريكي" },
    EUR: { one: "يورو", by: "باليورو" },
    TRY: { one: "ليرة تركية", by: "بالليرة التركية" },
    SYP: { one: "ليرة سورية", by: "بالليرة السورية" },
  };
  const a = names[from];
  const b = names[to];
  if (!a || !b) return "";
  return `سعر 1 ${a.one} ${b.by}`;
}

export default function App() {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("SYP");
  const [market, setMarket] = useState("black");
  const [dark, setDark] = useState(true);
  const [rates, setRates] = useState(FALLBACK_RATES);
  const [tcmbRates, setTcmbRates] = useState(null);
  const [apiUpdated, setApiUpdated] = useState(null);
  const [tcmbHistory, setTcmbHistory] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function loadRates() {
      try {
        const res = await fetch("/api/rates");
        const data = await res.json();
        if (!mounted || !data.rates) return;
        setTcmbRates(data.rates);
        setApiUpdated(data.updatedAt);
      } catch (e) {
        console.warn("Failed /api/rates", e);
      }
    }
    async function loadHistory() {
      try {
        const res = await fetch("/api/history");
        const data = await res.json();
        if (mounted && data.history) setTcmbHistory(data.history);
      } catch (e) {
        console.warn("Failed /api/history", e);
      }
    }
    loadRates();
    loadHistory();
    const id = setInterval(loadRates, 60 * 60 * 1000);
    return () => { mounted = false; clearInterval(id); };
  }, []);

  const numericAmount = parseFloat(amount) || 0;
  const result = convert(numericAmount, from, to, market, rates, tcmbRates);

  const chartData = useMemo(
    () => buildChartData(from, to, market, rates, tcmbHistory),
    [from, to, market, rates, tcmbHistory]
  );

  const trend = useMemo(() => {
    if (!chartData.length) return null;
    const first = chartData[0].rate;
    const last = chartData[chartData.length - 1].rate;
    const change = ((last - first) / first) * 100;
    return { change, direction: change >= 0 ? "up" : "down" };
  }, [chartData]);

  const isEstimated = chartData.some((p) => p.estimated);
  const chartTitle = describePair(from, to);

  const theme = dark
    ? { card: "rgba(15, 23, 42, 0.72)", text: "#e2e8f0", sub: "#94a3b8", border: "rgba(148, 163, 184, 0.22)", accent: "#38bdf8", green: "#4ade80", red: "#f87171", inputBg: "rgba(30, 41, 59, 0.85)" }
    : { card: "rgba(226, 240, 255, 0.55)", text: "#0f172a", sub: "#334155", border: "rgba(255, 255, 255, 0.55)", accent: "#1d4ed8", green: "#15803d", red: "#b91c1c", inputBg: "rgba(240, 248, 255, 0.7)" };

  return (
    <>
      <div className={`sky-bg ${dark ? "night" : ""}`}>
        <div className="cloud cloud-1" />
        <div className="cloud cloud-2" />
        <div className="cloud cloud-3" />
        <div className="cloud cloud-4" />
        <div className="cloud cloud-5" />
      </div>

      <div className="app-content" style={{ minHeight: "100vh", color: theme.text, fontFamily: "system-ui, sans-serif", padding: "16px", transition: "all 0.3s", direction: "rtl" }}>
        <div style={{ maxWidth: 720, margin: "0 auto", width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, gap: 10, flexWrap: "wrap" }}>
            <h1 style={{ fontSize: 24, margin: 0, textShadow: dark ? "0 1px 6px #000" : "0 1px 4px rgba(255,255,255,0.8)" }}>محول العملات</h1>
            <button onClick={() => setDark(!dark)} style={{ background: theme.card, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: "10px 16px", cursor: "pointer", fontSize: 15, backdropFilter: "blur(10px)", minHeight: 44 }}>
              {dark ? "☀️ نهاري" : "🌙 ليلي"}
            </button>
          </div>

          {apiUpdated && (
            <div style={{ fontSize: 12, color: theme.sub, marginBottom: 12, textAlign: "center" }}>
              آخر تحديث لأسعار TCMB: {new Date(apiUpdated).toLocaleString("ar-EG")}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
            {[{ key: "official", label: "السعر الرسمي (المصرف المركزي)" }, { key: "black", label: "السوق الموازية (السوداء)" }].map((m) => (
              <button key={m.key} onClick={() => setMarket(m.key)} style={{ flex: "1 1 160px", padding: "12px 12px", borderRadius: 10, border: `1px solid ${market === m.key ? theme.accent : theme.border}`, background: market === m.key ? theme.accent : theme.card, color: market === m.key ? "#fff" : theme.text, cursor: "pointer", fontSize: 14, fontWeight: market === m.key ? 600 : 400, backdropFilter: "blur(10px)", minHeight: 44 }}>
                {m.label}
              </button>
            ))}
          </div>

          <div style={{ background: theme.card, borderRadius: 16, padding: "18px", border: `1px solid ${theme.border}`, marginBottom: 18, backdropFilter: "blur(14px)", boxShadow: dark ? "0 8px 30px rgba(0,0,0,0.4)" : "0 8px 30px rgba(100,150,200,0.15)" }}>
            <label style={{ display: "block", fontSize: 14, color: theme.sub, marginBottom: 6 }}>المبلغ</label>
            <input type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ width: "100%", padding: "14px", borderRadius: 10, border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: 20, boxSizing: "border-box", marginBottom: 16, minHeight: 52 }} />

            <div style={{ display: "flex", gap: 10, alignItems: "flex-end", marginBottom: 16, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 130px", minWidth: 120 }}>
                <label style={{ display: "block", fontSize: 14, color: theme.sub, marginBottom: 6 }}>من</label>
                <select value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: "100%", padding: "12px", borderRadius: 10, border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: 16, minHeight: 48 }}>
                  {CURRENCIES.map((c) => (<option key={c.code} value={c.code}>{c.flag} {c.label}</option>))}
                </select>
              </div>

              <button onClick={() => { setFrom(to); setTo(from); }} style={{ background: theme.inputBg, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 10, padding: "12px 14px", cursor: "pointer", fontSize: 20, minHeight: 48 }}>⇄</button>

              <div style={{ flex: "1 1 130px", minWidth: 120 }}>
                <label style={{ display: "block", fontSize: 14, color: theme.sub, marginBottom: 6 }}>إلى</label>
                <select value={to} onChange={(e) => setTo(e.target.value)} style={{ width: "100%", padding: "12px", borderRadius: 10, border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: 16, minHeight: 48 }}>
                  {CURRENCIES.map((c) => (<option key={c.code} value={c.code}>{c.flag} {c.label}</option>))}
                </select>
              </div>
            </div>

            <div style={{ background: theme.inputBg, borderRadius: 10, padding: "16px", textAlign: "center" }}>
              <div style={{ fontSize: 14, color: theme.sub, marginBottom: 4 }}>{numericAmount.toLocaleString()} {from} =</div>
              <div style={{ fontSize: 30, fontWeight: 700, color: theme.accent, wordBreak: "break-word" }}>{result.toLocaleString(undefined, { maximumFractionDigits: 2 })} {to}</div>
              <div style={{ fontSize: 13, color: theme.sub, marginTop: 6 }}>
                1 {from} = {from === to ? "1.0000" : ((() => {
                  const tcmbCodes = ["USD", "EUR", "TRY"];
                  if (tcmbCodes.includes(from) && tcmbCodes.includes(to) && tcmbRates) {
                    return convert(1, from, to, market, rates, tcmbRates).toFixed(4);
                  }
                  return (rates[market][from].sell / rates[market][to].buy).toFixed(4);
                })())} {to} · {market === "official" ? "سعر رسمي" : "سوق موازية"}
              </div>
            </div>
          </div>

          {trend && chartData.length > 0 && (
            <div style={{ background: theme.card, borderRadius: 16, padding: "18px", border: `1px solid ${theme.border}`, marginBottom: 18, backdropFilter: "blur(14px)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 8, flexWrap: "wrap" }}>
                <div>
                  <h2 style={{ fontSize: 17, margin: 0 }}>اتجاه {from}/{to} (7 أيام)</h2>
                  <div style={{ fontSize: 12, color: theme.sub, marginTop: 2 }}>{chartTitle}</div>
                </div>
                <span style={{ fontSize: 17, fontWeight: 700, color: trend.direction === "up" ? theme.red : theme.green }}>{trend.direction === "up" ? "▲" : "▼"} {Math.abs(trend.change).toFixed(2)}%</span>
              </div>
              <ResponsiveContainer width="100%" height={210}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: theme.sub }} />
                  <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: theme.sub }} />
                  <Tooltip
                    contentStyle={{ background: theme.card, border: `1px solid ${theme.border}`, borderRadius: 8 }}
                    labelStyle={{ color: theme.text }}
                    formatter={(value) => [value.toFixed(4), "السعر"]}
                  />
                  <Line type="monotone" dataKey="rate" stroke={theme.accent} strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
              <div style={{ fontSize: 12, color: theme.sub, marginTop: 8, textAlign: "center" }}>
                {isEstimated ? "بيانات تقديرية مبنية على حركة الدولار/الليرة السورية" : "المصدر: TCMB أو السوق الموازية"}
              </div>
            </div>
          )}

          <div style={{ background: theme.card, borderRadius: 16, padding: "18px", border: `1px solid ${theme.border}`, backdropFilter: "blur(14px)", overflowX: "auto" }}>
            <h2 style={{ fontSize: 17, marginTop: 0, marginBottom: 12 }}>أسعار {market === "official" ? "المصرف المركزي" : "السوق الموازية"} (للسوري)</h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15, minWidth: 260 }}>
              <thead>
                <tr style={{ color: theme.sub, textAlign: "right" }}>
                  <th style={{ padding: "8px 4px", borderBottom: `1px solid ${theme.border}` }}>العملة</th>
                  <th style={{ padding: "8px 4px", borderBottom: `1px solid ${theme.border}` }}>شراء</th>
                  <th style={{ padding: "8px 4px", borderBottom: `1px solid ${theme.border}` }}>مبيع</th>
                </tr>
              </thead>
              <tbody>
                {CURRENCIES.filter((c) => c.code !== "SYP" && c.code !== "TRY").map((c) => {
                  let buy = rates[market][c.code]?.buy;
                  let sell = rates[market][c.code]?.sell;
                  return (
                    <tr key={c.code} style={{ textAlign: "right" }}>
                      <td style={{ padding: "12px 4px", borderBottom: `1px solid ${theme.border}` }}>{c.flag} {c.label}</td>
                      <td style={{ padding: "12px 4px", borderBottom: `1px solid ${theme.border}` }}>{buy?.toLocaleString() ?? "—"}</td>
                      <td style={{ padding: "12px 4px", borderBottom: `1px solid ${theme.border}` }}>{sell?.toLocaleString() ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p style={{ fontSize: 12, color: theme.sub, textAlign: "center", marginTop: 16, paddingBottom: 10 }}>الأسعار الرسمية من مصرف سورية المركزي · أسعار السوق الموازية من مصادر إخبارية · للاسترشاد فقط</p>
        </div>
      </div>
    </>
  );
}