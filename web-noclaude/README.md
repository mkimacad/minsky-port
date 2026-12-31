# Minsky web

Build and run economic models with money and debt in your browser. This is a browser port of [Minsky](https://github.com/highperformancecoder/minsky) by Steve Keen and Russell Standish, with a workbench for DSGE models added.

## Start

Open **`minsky-web.html`** in a current browser. That's all. It works offline, installs nothing and sends nothing anywhere.

## What it does

- Builds stock-flow consistent models with Godley tables, formulas, sliders and plots
- Shows who pays whom, feedback loops, balance sheets and equations
- Checks that every payment has a payer and a receiver, and that units agree
- Opens Minsky, Vensim, XMILE, Stella, Modelica and Dynare files, and tables of data
- Saves to Minsky, XMILE, Modelica, Python, R, C++, MATLAB and LaTeX
- Solves DSGE models, shows where their accounts break, fills in wages and profits from first-order conditions, and says which parts come from the model and which were deduced

## Read more

- [User guide](docs/USER-GUIDE.md): how to use it
- [Project files](docs/PROJECT-FILES.md): what each file is and how to change the app
- [Notice](NOTICE.md): credits and licences

## Build it yourself

`minsky-web.html` is made from `src/`. With Node.js 18 or later:

```
npm install
npm test
npm run build
```

## Licence

Copyright 2026 Minseong Kim. The code was written with Claude, Anthropic's AI model. Minsky itself is by Steve Keen and Russell Standish. See [NOTICE.md](NOTICE.md).

GNU General Public License, version 3 or later, like the original. See [LICENSE](LICENSE). You may use, change and share it, and anything you share must stay under the same licence with its source.
