# karthiksurkanti.in

Source of [karthiksurkanti.in](https://karthiksurkanti.in): Karthik Surkanti's portfolio. It leads with seven projects, each shown twice: the simple version and the fix. One canvas of 1,110 dots acts out the measured numbers as you scroll. Then experience, achievements and a short tour of what runs on his home server.

Built with [Astro](https://astro.build) as a static site, served by nginx from a container on a home k3s cluster. A push to `main` builds and attests the image; the cluster picks it up within about five minutes.

## Run it

Requires Node.js 22+.

```sh
npm install
npm run dev                   # http://localhost:4321
npm run build                 # static site in dist/ (runs check:confidential first)
npm run check:confidential    # blocks home-server details from being published
```

## Layout

```text
src/content/work/   one Markdown file per case study (frontmatter = the numbers;
                    `featured: true` puts it on the home page)
src/data/scenes.ts  what the dots show for each featured project, and the numbers
src/scripts/dots.ts the dots: layouts, motion, switches
src/data/home.ts    intro, experience, achievements, other projects, /run apps
src/pages/          home, /work/<slug>, /run, 404
src/styles/         one stylesheet
public/media/       demo recordings and charts, from each project's repo or drawn
                    from the numbers in its README
public/fonts/       Archivo (variable weight and width), self-hosted (SIL Open Font License)
```

Rules for contributors are in [CLAUDE.md](CLAUDE.md).
