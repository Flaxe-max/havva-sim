// Fetches CLEAN UTF-8 OpenStreetMap Polatlı Geography covering ALL central & western/eastern neighborhoods:
// Şehitlik Mah., Fatih Mah., Kurtuluş Mah., Zafer Mah., Cumhuriyet Mah., Gazi Mah., Yeni Mah., Esentepe, Sanayi, Kartaltepe!
const fs = require('fs')
;(async () => {
  const q = `[out:json][timeout:60];
(
  way["highway"~"trunk|primary|secondary|tertiary|residential|unclassified"](39.572,32.118,39.595,32.164);
  way["railway"="rail"](39.570,32.115,39.596,32.168);
  way["building"](39.573,32.120,39.593,32.162);
  way["leisure"~"park|garden|pitch"](39.572,32.118,39.595,32.164);
  node["name"]["place"](39.570,32.115,39.598,32.168);
  node["name"]["amenity"~"hospital|clinic|pharmacy|school|townhall|bus_station|cafe|restaurant|fast_food|fuel|bank|mosque|marketplace"](39.572,32.118,39.595,32.164);
  node["name"]["shop"](39.572,32.118,39.595,32.164);
);
out geom;`
  const r = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'User-Agent': 'HavvaSimPolatli/6.0', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(q)
  })
  const txt = await r.text()
  const out = 'C:/Users/flaxe/.gemini/antigravity/brain/7788478b-7382-4f0d-92de-477fd0ce9b1b/scratch/polatli_utf8.json'
  fs.writeFileSync(out, txt, 'utf8')
  const j = JSON.parse(txt)
  const highways = j.elements.filter(e => e.tags?.highway).length
  const bldgs = j.elements.filter(e => e.tags?.building).length
  const places = j.elements.filter(e => e.tags?.place && e.tags?.name).map(e => `${e.tags.name}(${e.tags.place})`)
  const shops = j.elements.filter(e => (e.tags?.shop || e.tags?.amenity) && e.tags?.name).length
  console.log('Clean UTF-8 Polatlı V6 OSM:', { total: j.elements.length, highways, bldgs, shops })
  console.log('Places:', places.slice(0, 25).join(', '))
  const streetNames = [...new Set(j.elements.filter(e => e.tags?.highway && e.tags?.name).map(e => e.tags.name))]
  console.log('Has Şehitlikkaşı:', streetNames.filter(n => /şehitlik|fatih|13 eylül|atatürk|inönü|battal|bıyık/i.test(n)).join(', '))
})()
