export async function onRequestGet({ env }) {
  if (!env.QUADRAT_KV) {
    return new Response(JSON.stringify({ error: "KV binding QUADRAT_KV not configured" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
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

export async function onRequestPost({ request, env }) {
  if (!env.QUADRAT_KV) {
    return new Response(JSON.stringify({ error: "KV binding QUADRAT_KV not configured" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
  if (env.SAVE_TOKEN) {
    const token = request.headers.get("X-Save-Token") || "";
    if (token !== env.SAVE_TOKEN) {
      return new Response(JSON.stringify({ error: "Unauthorized: invalid save password" }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  try {
    const text = await request.text();
    const prefix = "window.PROJECT_DATA = ";
    let jsonStr = text.trim();
    if (jsonStr.startsWith(prefix)) {
      jsonStr = jsonStr.slice(prefix.length).trim().replace(/;$/, "");
    }
    JSON.parse(jsonStr); // Validate JSON before writing to KV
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
