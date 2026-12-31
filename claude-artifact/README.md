# Minsky web

Build and run economic models with money and debt in your browser. This is a browser port of [Minsky](https://github.com/highperformancecoder/minsky) by Steve Keen and Russell Standish, with a workbench for DSGE models added.

This edition runs as an artifact on claude.ai, where Claude can build, change and explain models. It also runs on any web server, without the Claude features.

## Start

**On claude.ai:** publish the files in `app/` as one artifact, keeping their names and folders. The Claude features, saving files and private storage need the artifact capabilities `sample`, `downloads`, `db` and `user`.

**Anywhere else:** put `app/` on a web server. On your own computer, run this in a terminal:

```
cd app
python3 -m http.server 8765
```

Then open http://localhost:8765. On Windows the command may be `python` or `py`. Opening `index.html` with a double-click will not work, because browsers block it from loading its other files.

Outside claude.ai, the Claude buttons are visible but say that Claude isn't available, and saving a file copies its text to the clipboard instead.

## What it does

- Builds stock-flow consistent models with Godley tables, formulas, sliders and plots
- Shows who pays whom, feedback loops, balance sheets and equations
- Checks that every payment has a payer and a receiver, and that units agree
- Opens Minsky, Vensim, XMILE, Stella, Modelica and Dynare files, and tables of data
- Saves to Minsky, XMILE, Modelica, Python, R, C++, MATLAB and LaTeX
- Solves DSGE models, shows where their accounts break, fills in wages and profits from first-order conditions, and says which parts come from the model and which were deduced
- Builds, changes and explains models with Claude

## Read more

- [User guide](docs/USER-GUIDE.md): how to use it
- [Project files](docs/PROJECT-FILES.md): what each file is and how to change the app
- [Notice](NOTICE.md): credits and licences

## Licence

Copyright 2026 Minseong Kim. The code was written with Claude, Anthropic's AI model. Minsky itself is by Steve Keen and Russell Standish. See [NOTICE.md](NOTICE.md).

GNU General Public License, version 3 or later, like the original. See [LICENSE](LICENSE). You may use, change and share it, and anything you share must stay under the same licence with its source.
