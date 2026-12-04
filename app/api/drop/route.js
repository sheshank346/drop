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

  return Response.json({ id, title: data.title, author: data.author_name, thumb });
}