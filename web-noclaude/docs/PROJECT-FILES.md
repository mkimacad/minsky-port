# Project files

What each file is and how they fit together. The app is plain JavaScript in ES modules, with no framework.

## Top level

| File | What it is |
|---|---|
| `minsky-web.html` | The finished app in one file. This is all a user needs |
| `README.md` | Overview and how to start |
| `LICENSE` | GNU General Public License, version 3 |
| `NOTICE.md` | Credits and the licences of the parts |
| `docs/USER-GUIDE.md` | How to use the app |
| `docs/PROJECT-FILES.md` | This file |
| `src/` | The source code |
| `fonts/`, `licenses/` | The two typefaces and their licences |
| `tests/run.mjs` | Checks of the engine, file formats and solver |
| `build.mjs`, `package.json` | Turn `src/` into `minsky-web.html` |

## Source files

### Page and screens

| File | What it does |
|---|---|
| `index.html` | The page: header, tabs, time bar |
| `app.css` | All styling, light and dark |
| `fonts.css` | Declares the bundled typefaces |
| `app.js` | Starting point. Menus, files, undo, charts, and the Diagram, Money flows, Accounts and Equations tabs |
| `flowmap.js` | Draws payments as pipes between boxes |
| `loops-view.js` | Loops tab |
| `data-view.js` | Data tab and table import |
| `dsge-view.js` | DSGE tab |
| `recent-view.js` | Recent tab and model cards |

### Engine

| File | What it does |
|---|---|
| `engine.js` | Reads formulas, builds the equations, and runs them (adaptive, Runge–Kutta, Euler, implicit) |
| `tensor.js` | Tables of values with named axes, and reading `.csv` |
| `dates.js` | Reads, sorts and groups dates |
| `units.js` | Works out and checks units |
| `loops.js` | Finds feedback loops and measures them |
| `recent.js` | Stores recent models |

### DSGE

| File | What it does |
|---|---|
| `dsge.js` | Reads Dynare text, finds the steady state, and solves to first order or in full |
| `audit.js` | Checks a model, as printed, for stock-flow problems |
| `foc.js` | First-order conditions, budget constraints, where each comes from, and the payments table |
| `readings.js` | The three built-in models and the ways of filling their gaps |

### File formats

| File | What it does |
|---|---|
| `mky.js` | Desktop Minsky files, LaTeX, MATLAB and Python |
| `mdl.js` | Vensim |
| `xmile.js` | XMILE and Stella |
| `sdfun.js` | Delays, smooths and other functions shared by Vensim and XMILE |
| `code.js` | R, C++ and Modelica |

### Models

| File | What it is |
|---|---|
| `starter.js` | The debt cycle shown first |
| `examples.js` | Seven examples converted from the Minsky project |

## How a model is stored

A saved model is one JSON object:

- `vars`: each variable, with its `kind` (`param`, `flow` or `stock`), formula or starting value, units and position
- `tables`: the Godley tables, with columns and rows
- `plots`, `groups`, `lookup`: plots, groups and lookup tables
- `sim`: start, end, step and method
- `blobs`: imported tables of data, if any

Accounts named in a Godley table are stocks, so they are not listed again in `vars`.

A saved DSGE file has `"type": "minsky-dsge"` and the model text in `text`. It may also hold `reading` (ways of filling the gaps) and `foc` (first-order conditions).

## Change the app

1. Install Node.js 18 or later.
2. Run `npm install` once.
3. Edit files in `src/`.
4. Run `npm test`, then `npm run build` to make a new `minsky-web.html`.

To try changes without building, run `npm start` and open http://localhost:8765/src/. This needs Python 3.

To add an example, save a model as `.json` and add it to the examples and to the list named `EX` in `app.js`.
