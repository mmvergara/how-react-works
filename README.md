<div align="center">

<img src="./public/brand/logo-mark-white.svg" width="120" alt="How React Works logo" />

# How React Works

**See what React does under the hood.**<br />
Animated, step-by-step lessons on rendering, reconciliation, state and effects, with the code beside every step.

[![Live site](https://img.shields.io/badge/live-learn--how--react--works.vercel.app-0a7ea4)](https://learn-how-react-works.vercel.app)
[![License: MIT](https://img.shields.io/github/license/mmvergara/how-react-works?color=0a7ea4)](./LICENSE)
[![Stars](https://img.shields.io/github/stars/mmvergara/how-react-works?style=flat&color=0a7ea4)](https://github.com/mmvergara/how-react-works/stargazers)

<a href="https://learn-how-react-works.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/screens/lesson-dark.png" />
    <img src="./public/screens/lesson-light.png" width="840" alt="The How a render works Lesson: a Step guide on the left, the animated Stage in the middle and the code panel on the right" />
  </picture>
</a>

[Open the course](https://learn-how-react-works.vercel.app) · [Development](#development)

</div>

Most React explanations are walls of text about trees you have to picture in your head. Here you watch it happen: a component renders into an Element tree, React compares it with the last one, and only the DOM node that changed lights up.

Each Lesson follows one idea from code to pixels, a Step at a time. There are no accounts and nothing to install.

<!-- Demo video: drag the .mp4 here in GitHub's editor. -->

## Development

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm check   # lint, typecheck, test, build
```

## License

[MIT](./LICENSE)
