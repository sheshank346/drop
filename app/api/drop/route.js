async function writeCopy(title, author) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  const system =
    'You write release announcements for an AI film and music studio. ' +
    'Reply with JSON only, with exactly three keys: discord, telegram, x. ' +
    'Each post must contain the text {{LINK}} once, where the video link goes. ' +
    'discord: 2 to 3 short lines, markdown allowed. telegram: 2 short lines, plain text. ' +
    'x: under 200 characters, not counting {{LINK}}. ' +
    'Be specific to the title. Do not invent facts about the video. ' +
    'No words like amazing, epic or game-changer.';

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        temperature: 0.7,
        max_tokens: 1500,
        reasoning_effort: 'low',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: 'Title: ' + title + '\nChannel: ' + author },
        ],
      }),
    });
    if (!res.ok) {
      console.log('Groq error', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    const copy = JSON.parse(data.choices[0].message.content);
    if (!copy.discord || !copy.telegram || !copy.x) return null;
    return copy;
  } catch (err) {
    console.log('Could not write copy:', err.message);
    return null;
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const link = searchParams.get('url') || '';

  const match = link.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/);
  if (!match) {
    return Response.json({ error: 'That is not a YouTube link.' }, { status: 400 });
  }
  const id = match[1];

  const res = await fetch(
    'https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=' + id
  );
  if (!res.ok) {
    return Response.json({ error: 'Could not find that video.' }, { status: 404 });
  }
  const data = await res.json();

  const img = await fetch('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg');
  let thumb = null;
  if (img.ok) {
    const bytes = Buffer.from(await img.arrayBuffer());
    thumb = 'data:image/jpeg;base64,' + bytes.toString('base64');
  }

  const copy = await writeCopy(data.title, data.author_name);

  return Response.json({ id, title: data.title, author: data.author_name, thumb, copy });
}