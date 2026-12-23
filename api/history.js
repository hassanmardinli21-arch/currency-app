export default async function handler(req, res) {
  try {
    const today = new Date();
    const dates = [];
    for (let i = 0; i < 10; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      // تخطَّ عطلة نهاية الأسبوع (السبت=6، الأحد=0)
      if (d.getDay() !== 0 && d.getDay() !== 6) dates.push(d);
      if (dates.length === 7) break;
    }

    const results = [];
    for (const d of dates.reverse()) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const url = `https://www.tcmb.gov.tr/kurlar/${yyyy}${mm}/${dd}${mm}${yyyy}.xml`;
      try {
        const r = await fetch(url);
        if (!r.ok) continue;
        const xml = await r.text();
        const getRate = (code) => {
          const regex = new RegExp(
            `<Currency[^>]*Kod="${code}"[^>]*>[\\s\\S]*?<ForexBuying>([\\d.]+)<\\/ForexBuying>[\\s\\S]*?<ForexSelling>([\\d.]+)<\\/ForexSelling>`,
            "i"
          );
          const m = xml.match(regex);
          if (!m) return null;
          return parseFloat(m[1]);
        };
        const usd = getRate("USD");
        const eur = getRate("EUR");
        if (usd && eur) {
          results.push({ date: `${dd}-${mm}`, usdTry: usd, eurTry: eur });
        }
      } catch {}
    }

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json({ updatedAt: new Date().toISOString(), history: results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}