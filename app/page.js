'use client';
import { useState } from 'react';

// Builds the three posts from the release data
function makePosts(r) {
  const link = 'https://youtu.be/' + r.id;
  const room = 280 - 23 - 1; // X allows 280 characters and counts any link as 23
  const short = r.title.length > room ? r.title.slice(0, room - 1) + '…' : r.title;
  return [
    { name: 'Discord', text: '**' + r.title + '**\nNew from ' + r.author + '.\n' + link },
    { name: 'Telegram', text: r.title + '\nNew from ' + r.author + '.\n' + link },
    { name: 'X', text: short + ' ' + link },
  ];
}

function Post({ name, text }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div>
      <h3>{name}</h3>
      <pre>{text}</pre>
      <button onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

export default function Home() {
  const [link, setLink] = useState('');
  const [release, setRelease] = useState(null);
  const [error, setError] = useState('');

  async function handleDrop(e) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/drop?url=' + encodeURIComponent(link));
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setRelease(data);
  }

  return (
    <main>
      <form onSubmit={handleDrop}>
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Paste a YouTube link"
        />
        <button>Drop</button>
      </form>

      {error && <p>{error}</p>}

      {release && (
        <article>
          <p>{release.author}</p>
          <h1>{release.title}</h1>
          <iframe
            src={'https://www.youtube-nocookie.com/embed/' + release.id}
            title={release.title}
            width="640"
            height="360"
            allowFullScreen
          />

          <section>
            <h2>Announce it</h2>
            {makePosts(release).map((p) => (
              <Post key={p.name} name={p.name} text={p.text} />
            ))}
          </section>
        </article>
      )}
    </main>
  );
}