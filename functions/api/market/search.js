const json = (data, status = 200, cache = "public, max-age=15, s-maxage=20") => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache }
});

const number = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const money = value => {
  const n = number(value);
  if (!n) return "—";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
  return "$" + n.toFixed(2);
};

export async function onRequest({ request }) {
  const url = new URL(request.url);
  const query = String(url.searchParams.get("q") || "").trim().slice(0, 100);
  if (query.length < 2) return json({ error: "Enter at least 2 characters to search DexScreener." }, 400, "no-store");

  try {
    const response = await fetch("https://api.dexscreener.com/latest/dex/search?q=" + encodeURIComponent(query), {
      headers: { Accept: "application/json", "User-Agent": "Remarkable-Radar/1.0" },
      cf: { cacheTtl: 15, cacheEverything: true }
    });
    if (!response.ok) throw new Error("DexScreener HTTP " + response.status);
    const payload = await response.json();
    const pairs = Array.isArray(payload?.pairs) ? payload.pairs : [];
    const best = new Map();

    for (const pair of pairs) {
      const token = pair?.baseToken;
      const address = String(token?.address || "").trim();
      const chain = String(pair?.chainId || "").trim();
      if (!address || !chain || !token?.symbol) continue;
      const key = chain.toLowerCase() + ":" + address.toLowerCase();
      const liquidity = number(pair?.liquidity?.usd);
      if (best.has(key) && number(best.get(key)?.liquidity?.usd) >= liquidity) continue;
      best.set(key, pair);
    }

    const tokens = [...best.values()]
      .sort((a, b) => number(b?.volume?.h24) - number(a?.volume?.h24))
      .slice(0, 30)
      .map((pair, index) => {
        const token = pair.baseToken || {};
        const volume = number(pair.volume?.h24);
        const cap = number(pair.fdv || pair.marketCap);
        const change = pair.priceChange?.h24;
        const image = pair.info?.imageUrl || pair.info?.openGraph || "";
        return {
          id: "dex-search-" + String(pair.chainId) + "-" + String(token.address),
          name: token.name || token.symbol || "Unknown token",
          symbol: String(token.symbol || "TOKEN").replace(/^\\$/, "").toUpperCase(),
          desc: "DexScreener search result",
          chain: String(pair.chainId).toUpperCase(),
          address: String(token.address),
          cap: money(cap),
          vol: money(volume),
          change: change == null ? "—" : (number(change) > 0 ? "+" : "") + number(change).toFixed(2) + "%",
          color: "#b5ff6d",
          icon: image,
          type: "Search",
          registered: false,
          raw: pair,
          pairUrl: pair.url || "",
          liquidityUsd: number(pair.liquidity?.usd),
          priceUsd: pair.priceUsd || null,
          searchRank: index
        };
      });

    return json({ source: "DexScreener", query, count: tokens.length, tokens });
  } catch (error) {
    return json({ error: "DexScreener search is temporarily unavailable", detail: String(error?.message || error) }, 502, "no-store");
  }
}
