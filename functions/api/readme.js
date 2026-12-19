export async function onRequestGet({ env }) {
  if (!env.QUADRAT_KV) {
    return new Response("", { status: 404 });
  }
  const md = await env.QUADRAT_KV.get("readme_md");
  if (md === null) {
    return new Response("", { status: 404 });
  }
  return new Response(md, {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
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
  const md = await request.text();
  await env.QUADRAT_KV.put("readme_md", md);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
}
