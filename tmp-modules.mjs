const API = "https://mini-war-roblox.fandom.com/api.php";
const pages = [
  "Module:BuildingData/Special",
  "Module:BuildingData/BlackMarket",
  "Module:BuildingData",
  "Module:ItemData/Decorations",
  "Module:ItemData/Special",
  "Module:Planner",
  "Module:Building"
];
for (const p of pages) {
  const url = `${API}?action=parse&page=${encodeURIComponent(p)}&prop=wikitext&format=json&formatversion=2`;
  const r = await fetch(url);
  const j = await r.json();
  const t = j.parse?.wikitext || "";
  console.log("=".repeat(20), p, "len", t.length);
  const lines = t.split("\n").filter(l => /statue|size|footprint|cell/i.test(l));
  console.log(lines.slice(0, 40).join("\n").slice(0, 3000));
}
