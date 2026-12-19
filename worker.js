export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Project Data API (/api/data) backed by Cloudflare KV
    if (url.pathname === "/api/data") {
      if (!env.QUADRAT_KV) {
        return new Response(JSON.stringify({ error: "QUADRAT_KV binding missing" }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (request.method === "GET") {
        const saved = await env.QUADRAT_KV.get("project_data");
        if (!saved) {
          return new Response(JSON.stringify({ empty: true }), {
            status: 404,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
          });
        }
        return new Response(saved, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
        });
      }
      if (request.method === "POST") {
        if (env.SAVE_TOKEN && (request.headers.get("X-Save-Token") || "") !== env.SAVE_TOKEN) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" }
          });
        }
        try {
          const text = await request.text();
          if (text.length > 2 * 1024 * 1024) {
            return new Response(JSON.stringify({ error: "Payload exceeds 2 MB KV limit" }), {
              status: 413,
              headers: { "Content-Type": "application/json" }
            });
          }
          const prefix = "window.PROJECT_DATA = ";
          let jsonStr = text.trim();
          if (jsonStr.startsWith(prefix)) {
            jsonStr = jsonStr.slice(prefix.length).trim().replace(/;$/, "");
          }
          JSON.parse(jsonStr);
          await env.QUADRAT_KV.put("project_data", jsonStr);
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        } catch (err) {
          return new Response(JSON.stringify({ error: err.message }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
    }

    // 2. README Documentation API (/api/readme) backed by Cloudflare KV
    if (url.pathname === "/api/readme") {
      if (!env.QUADRAT_KV) {
        return new Response("", { status: 404 });
      }
      if (request.method === "GET") {
        const md = await env.QUADRAT_KV.get("readme_md");
        if (md === null) return new Response("", { status: 404 });
        return new Response(md, {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
        });
      }
      if (request.method === "POST") {
        if (env.SAVE_TOKEN && (request.headers.get("X-Save-Token") || "") !== env.SAVE_TOKEN) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" }
          });
        }
        const md = await request.text();
        await env.QUADRAT_KV.put("readme_md", md);
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    // 3. Serve all static HTML, JS, CSS, and web_photos/ assets
    return env.ASSETS.fetch(request);
  }
};
