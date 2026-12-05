// Receives the text of a post and sends it to the Discord channel behind the webhook
const hits = new Map(); // simple limit: 10 sends per 10 minutes per visitor

function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 600000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 10;
}

export async function POST(request) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) {
    return Response.json({ error: 'Discord is not set up.' }, { status: 500 });
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
  if (tooMany(ip)) {
    return Response.json({ error: 'Too many sends. Try again later.' }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Bad request.' }, { status: 400 });
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > 2000) {
    return Response.json({ error: 'Post is empty or too long.' }, { status: 400 });
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: text,
      username: 'Drop',
      allowed_mentions: { parse: [] }, // stops @everyone and @role pings
    }),
  });

  if (!res.ok) {
    return Response.json({ error: 'Discord refused the message.' }, { status: 502 });
  }
  return Response.json({ ok: true });
}