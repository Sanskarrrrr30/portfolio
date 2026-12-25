# Sanskar Dewangan: portfolio

A scroll-driven portfolio. Hundreds of 3D marbles rebuild themselves into a new object for each section: an abacus for a bill splitter, a person who stops mid-step for a project on Parkinson's, a ship, a graduation cap and more.

### [Open the live site](https://sanskar-dewangan.vercel.app)

![The first screen, with the avatar between the words Sanskar and Dewangan](docs/home.jpg)

## What it does

- A 3D-style avatar that changes expression and follows the cursor with its eyes
- Marbles that flow from one object to the next as you scroll
- Layouts that fit phones, tablets, laptops and ultra-wide screens
- Works with reduced motion turned on, and without 3D support

**Built with:** JavaScript, Three.js, Lenis, Motion and Vite. Hosted on Vercel.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```
git clone https://github.com/Sanskarrrrr30/portfolio.git
cd portfolio
npm install
npm run dev
```

Then open http://127.0.0.1:4181.

## Where things are

| File | What it holds |
|---|---|
| `index.html` | All the words and links |
| `src/main.js` | Scrolling, colours, the marbles and the page's animations |
| `src/shapes.js` | The objects the marbles build |
| `src/avatar.js` | The avatar's expressions, eyes and wobble |
| `src/style.css` | Layout and colours |

The avatar images, resume and writing are personal. Please don't reuse them.
