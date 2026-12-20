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
onfetch=e=>{if(e.request.url.startsWith(registration.scope))e.respondWith(caches.match(e.request,{ignoreSearch:true,ignoreVary:true}).then(r=>r||fetch(e.request)))}
`,
        });
      },
    },
  ],
};
