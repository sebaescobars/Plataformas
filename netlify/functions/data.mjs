// Historial compartido del Portal de devoluciones, guardado en Netlify Blobs
// (almacenamiento incluido en Netlify, no necesita configuración extra).
import { getStore } from "@netlify/blobs";

const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

function clean(rec) {
  if (!rec || !rec.cab || !Array.isArray(rec.prods) || rec.prods.length < 1 || rec.prods.length > 100) return null;
  const c = rec.cab;
  return {
    cab: { id: str(c.id, 20), fecha: str(c.fecha, 20), rut: str(c.rut, 15), nombre: str(c.nombre, 200), vendedor: str(c.vendedor, 100), factura: str(c.factura, 6), fechaFact: str(c.fechaFact, 10), motivo: str(c.motivo, 2000), total: num(c.total) },
    prods: rec.prods.map((p) => ({ cod: str(p.cod, 60), qty: num(p.qty), prc: num(p.prc), sub: num(p.sub) })),
  };
}

async function nextId(store) {
  for (let i = 0; i < 30; i++) {
    const cur = await store.getWithMetadata("meta/contador", { type: "json" });
    const n = (cur ? +cur.data : 0) + 1;
    const r = cur ? await store.setJSON("meta/contador", n, { onlyIfMatch: cur.etag }) : await store.setJSON("meta/contador", n, { onlyIfNew: true });
    if (r.modified) return "DEV-" + String(n).padStart(4, "0");
  }
  throw new Error("contador");
}

export function makeHandler(getS) {
  return async (req) => {
    try {
      const store = getS();
      if (req.method === "GET") {
        const [s, v] = await Promise.all([store.list({ prefix: "sol/" }), store.list({ prefix: "vend/" })]);
        const sols = (await Promise.all(s.blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
        sols.sort((a, b) => b.cab.id.localeCompare(a.cab.id));
        const vv = (await Promise.all(v.blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
        vv.sort((a, b) => a.t - b.t);
        return json({ sols, vend: vv.map((x) => x.name) });
      }
      if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
      const b = await req.json();
      if (b.action === "add") {
        const rec = clean(b.rec); if (!rec) return json({ error: "Datos inválidos" }, 400);
        rec.cab.id = await nextId(store);
        await store.setJSON("sol/" + rec.cab.id, rec);
        return json({ rec });
      }
      if (b.action === "update") {
        const rec = clean(b.rec); if (!rec || !/^DEV-\d+$/.test(rec.cab.id)) return json({ error: "Datos inválidos" }, 400);
        if (!(await store.get("sol/" + rec.cab.id))) return json({ error: "No existe" }, 404);
        await store.setJSON("sol/" + rec.cab.id, rec);
        return json({ rec });
      }
      if (b.action === "delete") {
        if (!/^DEV-\d+$/.test(str(b.id, 20))) return json({ error: "Datos inválidos" }, 400);
        await store.delete("sol/" + b.id);
        return json({ ok: true });
      }
      if (b.action === "vend_add") {
        const n = str(b.name, 100).trim(); if (!n) return json({ error: "Datos inválidos" }, 400);
        await store.setJSON("vend/" + encodeURIComponent(n), { name: n, t: Date.now() }, { onlyIfNew: true });
        return json({ ok: true });
      }
      if (b.action === "vend_del") {
        await store.delete("vend/" + encodeURIComponent(str(b.name, 100)));
        return json({ ok: true });
      }
      return json({ error: "Acción desconocida" }, 400);
    } catch (e) {
      return json({ error: "Error de base de datos" }, 500);
    }
  };
}

export default makeHandler(() => getStore({ name: "devoluciones", consistency: "strong" }));
export const config = { path: "/api/data" };
