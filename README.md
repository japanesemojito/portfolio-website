# neerajprabhu.com

Hand-coded rebuild of the Framer site. Plain HTML, CSS and a little JavaScript.
No build step, no framework, nothing to install.

## Folder layout

```
index.html                     Home (hero, projects grid, about, footer)
archives/index.html            Experiments
gallery/index.html             Phone photo reels
work/<project>/index.html      One folder per case study (same URLs as on Framer)
404.html                       "Page not found"
assets/css/site.css            All styling: colours, fonts, layout, light/dark mode
assets/js/site.js              Menu, theme switch, scroll bar, reveal animations
assets/js/gate.js              Password screen for the NDA projects (off until you set a password)
assets/img, assets/video       All images (converted to WebP) and videos
assets/fonts                   Geist, Geist Pixel and Inter (open-source fonts, self-hosted)
```

## Preview on your computer

Double-clicking index.html works for a quick look, but links between pages work best through
a small local server. From this folder:

```
python -m http.server 8000
```

then open http://localhost:8000

## Editing

- Text: open the page's `index.html` in any editor (VS Code is free) and change the words.
- Images: drop a new file into `assets/img/` and point the `src="..."` at it.
  Keep images around 2000 px wide and save as WebP or JPG to stay fast.
- Colours and fonts: the variables at the top of `assets/css/site.css` (`--bg`, `--fg`, `--accent`, `--green` ...).
- New project: copy a folder in `work/`, rename it, edit it, and add a card for it in the
  `<section class="projects">` block of `index.html`.

## Password-protected projects

`work/breakthrough`, `work/senti` and `work/ceiling-fans` load `assets/js/gate.js`, which shows the same password
screen Framer did. It is switched off until you put the SHA-256 hash of your password in that file
(instructions are inside it). Like Framer's, it only hides the page in the browser. For real
protection, host on Cloudflare Pages and add Cloudflare Access (free for up to 50 people) on
`/work/breakthrough/*` and `/work/senti/*`.

## Hosting for free

Any static host works. Recommended: **Cloudflare Pages** (free, fast in India, unlimited bandwidth).

1. Create a free GitHub account and a new repository, upload this whole folder.
2. In Cloudflare: Workers & Pages → Create → Pages → Connect to Git → pick the repository.
   Framework preset: None. Build command: empty. Output directory: `/`.
3. You get a `*.pages.dev` address. Check the site there.
4. Custom domains → add `neerajprabhu.com` and `www.neerajprabhu.com`.

Alternatives: Netlify (drag-and-drop the folder at app.netlify.com/drop) or GitHub Pages.

## Moving the domain off Framer

1. In Framer: Site settings → Domains, note how the domain is connected
   (Framer usually has you point DNS records at it; the domain itself stays with your registrar).
2. At your domain registrar (where you bought neerajprabhu.com), replace Framer's DNS records
   with the ones Cloudflare / Netlify shows you. Easiest is moving the domain's nameservers to
   Cloudflare, which then sets the records for you.
3. Wait until the new site loads on neerajprabhu.com (minutes to a few hours), check every page,
   then cancel the Framer plan and unpublish the Framer project.

## After changing CSS or JS

Browsers keep `site.css`, `site.js` and `gate.js` for a while. Each page links them with `?v=<number>`;
change that number (on every page) when you edit those files so visitors get the new version straight away.
