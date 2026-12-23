export default async function handler(req, res) {
  try {
    const response = await fetch("https://www.tcmb.gov.tr/kurlar/today.xml");
    const xml = await response.text();

    const getRate = (code) => {
      const regex = new RegExp(
        `<Currency[^>]*Kod="${code}"[^>]*>[\\s\\S]*?<ForexBuying>([\\d.]+)<\\/ForexBuying>[\\s\\S]*?<ForexSelling>([\\d.]+)<\\/ForexSelling>`,
        "i"
      );
      const match = xml.match(regex);
      if (!match) return null;
      return { buy: parseFloat(match[1]), sell: parseFloat(match[2]) };
    };

    const usd = getRate("USD");
    const eur = getRate("EUR");

    const rates = {
      TRY: { buy: 1, sell: 1 },
      USD: usd ? { buy: 1 / usd.sell, sell: 1 / usd.buy } : null,
      EUR: eur ? { buy: 1 / eur.sell, sell: 1 / eur.buy } : null,
    };

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json({ updatedAt: new Date().toISOString(), rates });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}