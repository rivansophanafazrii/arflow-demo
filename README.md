# arflow.co — landing page

Static site (HTML, CSS, JavaScript). No build step: open `index.html` or upload the folder to any static host.

```
index.html   markup (semantic sections, no inline styles)
style.css    design tokens (:root), base, layout, components, sections, responsive
script.js    config, video frames + loading screen, fullscreen, form → WhatsApp
video/       showreel.mp4, layanan-1..3.mp4, karya-1..3.mp4
images/      foto-profil.jpeg
```

## Configure

- `script.js` → `CONFIG`: WhatsApp number (format `62…`), email, max loading wait.
- `index.html`: replace text in `[brackets]`, the social links in the footer, and the email address.
- Colors, fonts, spacing: edit the tokens at the top of `style.css`.

## Videos

Every element with `data-video="…"` becomes an autoplaying, muted, looping frame with a fullscreen button.
The value can be an MP4 path or a YouTube / Vimeo link. The page opens once all frames are playing
(or after `maxLoadWait`). Missing files fall back to the placeholder shapes.
