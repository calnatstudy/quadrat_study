function checkAuthorizedUser(request, env) {
  // Parse AUTH_USERS JSON secret (e.g. {"admin":"secret1","collab":"secret2"})
  if (!env.AUTH_USERS && !env.SAVE_TOKEN) {
    return { ok: true, user: "local" };
  }

  const authUser = (request.headers.get("X-Auth-User") || "").trim();
  const authPass = request.headers.get("X-Auth-Pass") || "";

  if (env.AUTH_USERS) {
    try {
      const users = JSON.parse(env.AUTH_USERS);
      if (authUser && Object.prototype.hasOwnProperty.call(users, authUser) && users[authUser] === authPass) {
        return { ok: true, user: authUser };
      }
    } catch (e) {
      return { ok: false, error: "Invalid AUTH_USERS JSON format in Cloudflare secret" };
    }
  }

  if (env.SAVE_TOKEN && authPass === env.SAVE_TOKEN) {
    return { ok: true, user: authUser || "admin" };
  }

  return { ok: false, error: "Invalid username or password" };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Login Endpoint (/api/login) — verifies username + password once per session
    if (url.pathname === "/api/login" && request.method === "POST") {
      const auth = checkAuthorizedUser(request, env);
      if (!auth.ok) {
        return new Response(JSON.stringify({ ok: false, error: auth.error }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response(JSON.stringify({ ok: true, user: auth.user }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }

    // 2. Project Data API (/api/data) — Public GET, Authorized POST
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
        const auth = checkAuthorizedUser(request, env);
        if (!auth.ok) {
          return new Response(JSON.stringify({ error: auth.error }), {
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
          return new Response(JSON.stringify({ ok: true, savedBy: auth.user }), {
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

    // 3. README Documentation API (/api/readme) — Public GET, Authorized POST
    if (url.pathname === "/api/readme") {
      if (!env.QUADRAT_KV) return new Response("", { status: 404 });
      if (request.method === "GET") {
        const md = await env.QUADRAT_KV.get("readme_md");
        if (md === null) return new Response("", { status: 404 });
        return new Response(md, {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
        });
      }
      if (request.method === "POST") {
        const auth = checkAuthorizedUser(request, env);
        if (!auth.ok) {
          return new Response(JSON.stringify({ error: auth.error }), {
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

    // 4. Serve all static HTML, JS, CSS, and web_photos/ assets
    return env.ASSETS.fetch(request);
  }
};
