# Minsky web

Build and run economic models with money and debt in your browser. This is an unofficial port of [Minsky](https://github.com/highperformancecoder/minsky) by Steve Keen and Russell Standish, with a workbench for DSGE models added.

**Use it now: https://mkimacad.github.io/minsky-port/**

![The Diagram tab, with stocks as red tanks, three balance sheets, and plots](images/diagram.webp)

## Two versions

| Folder | What it is | Start with |
|---|---|---|
| [`web-noclaude`](web-noclaude) | The browser version. One HTML file that works offline, with nothing to install | [README](web-noclaude/README.md), [user guide](web-noclaude/docs/USER-GUIDE.md) |
| [`claude-artifact`](claude-artifact) | The version for claude.ai, where Claude can build, change and explain models | [README](claude-artifact/README.md), [user guide](claude-artifact/docs/USER-GUIDE.md) |

Both have the same modelling tools. To use the browser version without the website, download [`minsky-web.html`](web-noclaude/minsky-web.html) and double-click it.

## What it does

- Builds stock-flow consistent models with Godley tables, formulas, sliders and plots
- Shows who pays whom, feedback loops, balance sheets and equations
- Opens Minsky, Vensim, XMILE, Stella, Modelica and Dynare files, and tables of data
- Saves to Minsky, XMILE, Modelica, Python, R, C++, MATLAB and LaTeX
- Solves DSGE models and shows where their accounts break, and which equations come from the model and which were deduced

## This repository

| Path | What it is |
|---|---|
| `index.html`, `site.css`, `images/` | The website's front page |
| `guide.html` | The user guide as a web page |
| `web-noclaude/` | The browser version, its source and tests |
| `claude-artifact/` | The Claude version, which is also its source, and tests |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

What each source file does is listed in [`web-noclaude/docs/PROJECT-FILES.md`](web-noclaude/docs/PROJECT-FILES.md) and [`claude-artifact/docs/PROJECT-FILES.md`](claude-artifact/docs/PROJECT-FILES.md).

## Licence

Copyright 2026 Minseong Kim. The code was written with Claude, Anthropic's AI model. Minsky itself is by Steve Keen and Russell Standish, who have not reviewed or endorsed this port.

Free software under the GNU General Public License, version 3 or later. See [LICENSE](LICENSE), and the `NOTICE.md` in each folder for full credits.
