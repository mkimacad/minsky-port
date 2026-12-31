# User guide

Minsky web builds and runs economic models in your browser. It handles two kinds: Minsky models, where money and debt are tracked in balance sheets, and DSGE models written in Dynare's format.

## Contents

1. [Start](#1-start)
2. [Find your way around](#2-find-your-way-around)
3. [Build a model](#3-build-a-model)
4. [Godley tables](#4-godley-tables)
5. [Run and explore](#5-run-and-explore)
6. [Money flows, loops and equations](#6-money-flows-loops-and-equations)
7. [Tables of data](#7-tables-of-data)
8. [DSGE models](#8-dsge-models)
9. [Open and save files](#9-open-and-save-files)
10. [Recent models](#10-recent-models)
11. [Formulas](#11-formulas)
12. [Problems and limits](#12-problems-and-limits)

## 1. Start

Open the app as described in the README. The first model you see is a debt cycle with bank money.

A first tour, in about five minutes:

1. Press the round play button at the bottom left. The tanks on the Diagram tab fill and drain.
2. Drag the slider for `r`, the interest rate, at the right. The model runs again at once.
3. Open the Money flows tab to see who pays whom.
4. Open the Accounts tab to see the balance sheets.
5. Choose another model from File > Examples.

## 2. Find your way around

| Tab | What it is for |
|---|---|
| Recent | Every model you have opened, built or changed |
| Build with Claude | Describe a model in words, change the open one, or ask about it |
| Diagram | Build the model and see it run |
| Money flows | Who pays whom, as pipes between sectors |
| Loops | Which quantities feed back on themselves |
| Accounts | Balance sheets and payments, and the Godley tables to edit |
| Equations | Every formula in ordinary notation |
| Data | Import and slice tables of numbers |
| DSGE | Solve a DSGE model and check its accounts |

The bar at the bottom plays the run and moves through time. Run settings holds the start, end, method, step and time unit.

The arrows at the top right undo and redo. Ctrl+Z and Ctrl+Shift+Z do the same (Cmd on a Mac).

## 3. Build a model

Choose File > New empty model, then use the buttons on the Diagram tab.

- **+ Variable** is worked out from a formula at every moment.
- **+ Stock** builds up over time. Its formula is how fast it grows, and it needs a starting value.
- **+ Parameter** is a fixed number with a slider.
- **+ Godley table** is one sector's balance sheet.
- **+ Plot** draws variables over time, or against each other.

Click an item to edit it at the side. To feed one item into another, drag from the blue dot at its edge to the other item. Its name is added to that formula, which you can then edit. Double-click an empty spot to add a variable there.

Drag the background to move around, and scroll to zoom. **Tidy** arranges everything and **Fit** shows it all. Hold Shift and click to select several items, which you can then group.

### Example: a population that grows

1. Add a parameter `birth_rate` with the value 0.02.
2. Add a stock `Population` with the starting value 100 and the formula `birth_rate * Population`.
3. Add a plot and choose `Population`.

### Units

Give parameters and stocks units such as `dollars`, `1/year` or `dollars/year`. The app works out the units of everything else and lists formulas that don't agree, such as adding dollars to years.

## 4. Godley tables

A Godley table is a balance sheet that changes over time. Each column is an account and each row is a payment.

- **Assets** are what the sector owns. **Liabilities** are what it owes. **Equity** is the difference.
- The first row holds the starting balances.
- In every row, assets less liabilities less equity must be zero. A tick appears when it is.

On the Accounts tab:

- **+ Payment** adds a row, and **+ Account** adds a column.
- **Balance with net worth** completes the rows by adjusting equity.
- **Copy to counterparties** fills in the other sector's table, because one side's asset is another's liability.

### Example: a bank loan

In the bank's table, a new loan adds `New_loans` to the asset Loans and `New_loans` to the liability Deposits. The borrower's table shows the same two entries the other way round: Deposits as an asset and Loans as a liability. No one's net worth changes, but there is more money.

The top of the Accounts tab shows every balance across sectors and warns you about an asset that is nobody's liability.

## 5. Run and explore

Move a parameter's slider and the whole run updates. Open **Experiments** at the side for more:

- **Keep this run to compare** leaves the current lines on the plots, dashed, while you change things.
- **Start from this moment** uses the values at the chosen time as new starting values.
- **Find a value** searches for the setting that brings a result to a target.

If a run stops early, the message at the bottom says why. Try fewer years, a smaller step, or the implicit method for models that change very fast.

## 6. Money flows, loops and equations

**Money flows** draws a pipe for each payment, as wide as the payment is large. Press play to watch money move.

**Loops** lists each chain of effects that leads back to where it began. Reinforcing loops feed a change, and balancing loops push it back. Move the time slider to see their strength change, and choose **Show on the diagram** to highlight one. The strength is the immediate pull of a loop, which is not proof that it decides the outcome.

**Equations** shows every formula in ordinary notation. Click one to edit it.

## 7. Tables of data

Choose **Import a table (.csv)** on the Data tab. The app guesses what each column is, and you can correct it.

- **Label** says what a number is about, such as a country.
- **Date** reads most ways of writing days, weeks, months, quarters and years.
- **Value** is a number.

The import handles title rows above the table, notes below it, years across the top, and files separated by commas, semicolons, tabs or spaces. **Keep only rows where** picks out part of a file.

After importing, choose what runs down and across. You can add up or average the rest, or group dates by month, quarter or year. The app tells you when the first or last period is incomplete. The view can become a variable in your model, or be saved as a file.

## 8. DSGE models

Choose a model at the top of the DSGE tab, or open or paste your own in Dynare's format. The app finds the steady state, solves the model and draws its responses.

**What can be read:** `var`, `varexo`, `parameters`, `model` or `model(linear)`, `initval`, `steady_state_model` and `shocks`. Dynare's macros (`@#`) and `predetermined_variables` can't be read.

**Solve with** switches between the first-order approximation and the full nonlinear equations. They differ most after large shocks.

### Where the accounts break

The app checks whether every good has a buyer, every sale becomes someone's income, spending is tied to a balance, interest is paid on a recorded debt, and so on. Each check says **Breaks**, **Filled in** or **Holds**.

The payments table then builds up in three steps:

1. **As published** counts only what the printed equations show.
2. **First-order conditions** adds wages, rents and the like, from the choices households and firms are assumed to make.
3. **And budget constraint** hands whatever is left to someone.

Yellow cells are shown but not counted yet.

### What comes from the model, and what was deduced

Each added equation has one of three labels.

| Label | Meaning |
|---|---|
| In the published equations | The printed model already has it |
| In the original problem | It belongs to the household's or firm's problem that the printed form was derived from |
| Deduced here | It is not part of the model. It was added or assumed so the accounts can be written |

Below the table you will find:

- **Budget constraints:** the usual form in the literature beside what the accounts need, with a verdict.
- **What is odd once it is written as accounts:** strange things in the model itself, and things added here that the model never mentions.

For example, a Rotemberg model charges firms for changing prices, but the goods used up are paid to nobody. The accounts can give those goods a buyer called "Firms, pricing". No such firm is in the model, so it appears only if you ask for it, and in the full payments table.

For your own models, the app adds standard conditions and labels them **Deduced here**. Your authors may have used others. If a variable was misread, correct it under **What each variable was taken to be**.

### Ways of filling the gaps

The built-in models come with several defensible ways to fill each gap, such as who issues the bonds. Pick one for each and watch the results change. Grey lines show every other combination.

For your own model, **Find the missing items with Claude** writes these choices, and **Recover the authors' conditions with Claude** looks for the original first-order conditions. Both are checked by the app before they are used. Whether a condition is the one your authors used is a judgement, so compare it with the paper.

## 9. Open and save files

Choose File > Open a file, or drop a file on the page.

| Format | Opens | Saves |
|---|---|---|
| This app's format (`.json`) | Yes | Yes |
| Desktop Minsky (`.mky`) | Yes | Yes |
| Vensim (`.mdl`) | Yes | No |
| XMILE and Stella (`.xmile`, `.stmx`) | Yes | `.xmile` |
| Modelica (`.mo`) | Simple models | Yes |
| Dynare (`.mod`) | Yes | No |
| Tables (`.csv`) | Yes | Results and views |
| Python, R, C++, MATLAB or Octave | No | Yes |
| LaTeX equations | No | Yes |

DSGE models are saved from the DSGE tab, with their accounts and your choices.

## 10. Recent models

Models are kept as you work. Each card shows a small chart, where the model came from and when you last used it.

On claude.ai they are stored with the page and only you can see them. Elsewhere they are stored by your browser on that computer, and clearing its site data removes them. Save a file for anything you want to keep or share.

## 11. Formulas

Names use letters, digits and underscores, and may include Greek letters. `time` is the current time.

| Kind | What you can write |
|---|---|
| Arithmetic | `+ - * / ^` and brackets |
| Comparisons | `<  <=  >  >=  ==  !=`, joined by `&&` and `\|\|` |
| Choice | `if(condition, a, b)` |
| Mathematics | `sqrt exp ln log(x, base) sin cos tan asin acos atan sinh cosh tanh abs floor ceil round frac min max sign gamma fact` |
| Time | `ddt(x)` for the rate of change, `delayed(x, lag, initial)` for an earlier value |
| Tables | `sum product mean median stdDev runningSum difference gather at between rollup merge covariance correlation linearRegression` and others |

Table functions take the name of an axis in quotes, as in `sum(GDP, "Country")` or `rollup(GDP, "Date", "year", "mean")`.

## 12. Problems and limits

- **"This model can't run yet":** the problems are listed at the side. Most often a name is misspelt or a formula refers to itself.
- **A value ran off to infinity:** the model is unstable with these numbers, or something is divided by zero.
- **Vensim and XMILE:** most common features are read. Links to outside spreadsheets, `ALLOCATE`, `VECTOR SELECT`, `INVERT MATRIX` and delays whose order changes are not.
- **Modelica:** only one flat model made of `Real` variables. No events, arrays or connected parts.
- **R, C++, Python, MATLAB and Modelica files** cover single numbers, not tables of values.
- **Models with more than 400 loops** show only the shortest loop through each link.
- **DSGE checks** judge variables partly by name. Unusual names may need correcting.
