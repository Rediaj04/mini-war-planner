const u = "https://static.wikia.nocookie.net/mini-war-roblox/images/4/4e/Roblox_asset_106706971138183.png/revision/latest/scale-to-width-down/256?cb=20260818093111";
const r = await fetch(u, { headers: {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Referer": "https://mini-war-roblox.fandom.com/",
  "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"
}});
console.log(r.status, r.headers.get("content-type"), r.headers.get("content-length"));
const b = Buffer.from(await r.arrayBuffer());
console.log("bytes", b.length, b.subarray(0,4).toString("hex"));
