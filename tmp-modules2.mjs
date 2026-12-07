const API = "https://mini-war-roblox.fandom.com/api.php";
async function wt(p) {
  const url = `${API}?action=parse&page=${encodeURIComponent(p)}&prop=wikitext&format=json&formatversion=2`;
  const r = await fetch(url);
  const j = await r.json();
  return j.parse?.wikitext || "";
}
const dec = await wt("Module:ItemData/Decorations");
console.log("=== Decorations ===");
console.log(dec.slice(0, 2600));
const spec = await wt("Module:BuildingData/Special");
const i = spec.indexOf('name = "Soldier Statue"');
console.log("=== Special sample ===");
console.log(spec.slice(Math.max(0, i - 400), i + 900));
