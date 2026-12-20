import tailwindcss from "@tailwindcss/vite";
export default {
  base: "/homunga-bay/",
  plugins: [
    tailwindcss(),
    {
      name: "offline",
      generateBundle(_, files) {
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `
const key='homunga-${Date.now()}', assets=${JSON.stringify(["./", "index.html", "coast.jpg", "icon.svg", "app.webmanifest", ...Object.keys(files).filter((x) => x.startsWith("assets/"))])}
oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets)).then(()=>skipWaiting()))
onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('homunga-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
onfetch=e=>{
  const req=e.request
  if(req.method!=='GET'||!req.url.startsWith(registration.scope))return
  const cached=()=>caches.open(key).then(cache=>cache.match(req,{ignoreSearch:true,ignoreVary:true}))
  // Prefer the newest published forecast on navigation, even before SW activation.
  if(req.mode==='navigate'){
    e.respondWith(fetch(req,{cache:'no-cache'}).then(async r=>r.ok?r:(await cached())||r).catch(cached))
  }else{
    e.respondWith(cached().then(r=>r||fetch(req)))
  }
}
`,
        });
      },
    },
  ],
};
