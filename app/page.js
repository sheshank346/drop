'use client';
import { useEffect, useState } from 'react';

function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function themeFrom(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 27;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 45, 480, 270, 0, 0, 48, 27);
      const px = ctx.getImageData(0, 0, 48, 27).data;

      const weight = new Array(12).fill(0);
      for (let i = 0; i < px.length; i += 4) {
        const [h, s, l] = toHsl(px[i], px[i + 1], px[i + 2]);
        if (l < 0.15 || l > 0.9 || s < 0.2) continue;
        weight[Math.floor(h / 30) % 12] += s;
      }

      const top = Math.max(...weight);
      if (top === 0) return resolve(null);
      const hue = weight.indexOf(top) * 30 + 15;
      resolve({
        paper: 'hsl(' + hue + ' 35% 88%)',
        ink: 'hsl(' + hue + ' 45% 9%)',
      });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function makePosts(r) {
  const link = 'https://youtu.be/' + r.id;

  // If the AI wrote the posts, use them and put the real link in
  if (r.copy) {
    const put = (text) => text.replace('{{LINK}}', link);
    return [
      { name: 'Discord', text: put(r.copy.discord) },
      { name: 'Telegram', text: put(r.copy.telegram) },
      { name: 'X', text: put(r.copy.x) },
    ];
  }

  // Otherwise fall back to the plain templates
  const room = 280 - 23 - 1;
  const short = r.title.length > room ? r.title.slice(0, room - 1) + '…' : r.title;
  return [
    { name: 'Discord', text: '**' + r.title + '**\nNew from ' + r.author + '.\n' + link },
    { name: 'Telegram', text: r.title + '\nNew from ' + r.author + '.\n' + link },
    { name: 'X', text: short + ' ' + link },
  ];
}

function Post({ name, text }) {
  const [copied, setCopied] = useState(false);
  const [sendState, setSendState] = useState(''); // '', 'sending', 'sent', 'failed'

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  async function sendToDiscord() {
    setSendState('sending');
    try {
      const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      setSendState(res.ok ? 'sent' : 'failed');
    } catch {
      setSendState('failed');
    }
    setTimeout(() => setSendState(''), 2500);
  }

  const sendLabel = {
    '': 'Send to Discord',
    sending: 'Sending…',
    sent: 'Sent',
    failed: 'Could not send',
  }[sendState];

  return (
    <div>
      <h3>{name}</h3>
      <pre>{text}</pre>
      <button onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      {name === 'Discord' && (
        <button
          style={{ marginLeft: 20 }}
          onClick={sendToDiscord}
          disabled={sendState === 'sending'}
        >
          {sendLabel}
        </button>
      )}
    </div>
  );
}

function CopyPageLink({ id }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(window.location.origin + '/?v=' + id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return <button onClick={copy}>{copied ? 'Copied' : 'Copy page link'}</button>;
}

export default function Home() {
  const [link, setLink] = useState('');
  const [release, setRelease] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load(url) {
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/drop?url=' + encodeURIComponent(url));
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      const theme = data.thumb ? await themeFrom(data.thumb) : null;
      const root = document.documentElement;
      root.style.setProperty('--paper', theme ? theme.paper : '#ece5d6');
      root.style.setProperty('--ink', theme ? theme.ink : '#16150f');
      setRelease(data);
      // each release gets its own address that can be shared
      window.history.replaceState(null, '', '?v=' + data.id);
    } catch {
      setError('Something went wrong. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    load(link);
  }

  // If the page was opened with ?v=VIDEOID, load that release straight away
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('v');
    if (id && /^[\w-]{11}$/.test(id)) {
      const url = 'https://youtu.be/' + id;
      setLink(url);
      load(url);
    }
  }, []);

  return (
    <main>
      <form onSubmit={handleDrop}>
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Paste a YouTube link"
        />
        <button disabled={busy}>{busy ? 'Dropping…' : 'Drop'}</button>
      </form>

      {error && <p className="error">{error}</p>}

      {release && (
        <article>
          <p>{release.author}</p>
          <h1>{release.title}</h1>
          <iframe
            src={'https://www.youtube-nocookie.com/embed/' + release.id}
            title={release.title}
            allowFullScreen
          />

          <aside className={release.thumb ? 'credits' : 'credits noimg'}>
            {release.thumb && <img src={release.thumb} alt={'Cover of ' + release.title} />}
            <dl>
              <dt>Released by</dt>
              <dd>{release.author}</dd>
              <dt>Watch</dt>
              <dd>
                <a
                  href={'https://youtu.be/' + release.id}
                  target="_blank"
                  rel="noreferrer"
                >
                  On YouTube
                </a>
              </dd>
              <dt>Share</dt>
              <dd>
                <CopyPageLink id={release.id} />
              </dd>
            </dl>
          </aside>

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