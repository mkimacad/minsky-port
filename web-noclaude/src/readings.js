// SPDX-License-Identifier: GPL-3.0-or-later
// Three textbook models, each with a prepared stock-flow reading.
const NK = `// Three-equation New Keynesian model (textbook form, log-linear, quarterly)
var x pi i v;
varexo e;
parameters beta sigma phi theta phipi phiy rhov kappa;
beta = 0.99;  sigma = 1;  phi = 1;  theta = 0.75;
phipi = 1.5;  phiy = 0.125;  rhov = 0.5;
kappa = (1-theta)*(1-beta*theta)/theta*(sigma+phi);
model(linear);
[name='Demand (Euler equation)']   x = x(+1) - 1/sigma*(i - pi(+1));
[name='Phillips curve']            pi = beta*pi(+1) + kappa*x;
[name='Interest-rate rule']        i = phipi*pi + phiy*x + v;
[name='Policy shock']              v = rhov*v(-1) + e;
end;
shocks; var e; stderr 0.25; end;
`;
const NKX = `var x pi i v wr wb d div f cH cS tax g b intb l intl;
varexo e;
parameters beta sigma phi theta phipi phiy rhov psi rss ws lam eqd zeta omf Bbar gint gb wg tH Lpc chi rhol Lbar cHss;
beta = 0.99; sigma = 1; phi = 1; theta = 0.75; phipi = 1.5; phiy = 0.125; rhov = 0.5;
psi = (1-theta)*(1-beta*theta)/theta; rss = 1/beta-1; ws = 0.8; lam = 0.3;
eqd = 0; zeta = 0; omf = 0.1; Bbar = 0; gint = 1; gb = 0.1; wg = 0; tH = 1; Lpc = 0; chi = 0; rhol = 0;
Lbar = Lpc*lam;
cHss = lam*ws + eqd*lam*(1-ws) - rss*Lbar - tH*lam*rss*Bbar;
model(linear);
[name='Savers: Euler equation'] cS/(1-cHss) = cS(+1)/(1-cHss) - 1/sigma*(i - pi(+1));
[name='Paycheck households: budget'] cH = lam*wb + eqd*lam*div - tH*lam*tax - intl + l - l(-1);
[name='Wage schedule'] wr = phi*x + sigma*(cH+cS);
[name='Wage bill'] wb = ws*(wr + x);
[name='Profits'] d = x - wb;
[name='Dividends'] div = (1-zeta)*d + omf*f(-1);
[name='Firms: retained cash'] f = (1+rss)*f(-1) + d - div;
[name='Phillips curve'] pi = beta*pi(+1) + psi*wr;
[name='Interest-rate rule'] i = phipi*pi + phiy*x + v;
[name='Policy shock'] v = rhov*v(-1) + e;
[name='Real interest on public debt'] intb = rss*b(-1) + Bbar*(i(-1) - pi);
[name='Taxes'] tax = (1-wg)*(gint*intb + gb*b(-1));
[name='Public spending'] g = -wg*(gint*intb + gb*b(-1));
[name='Public debt'] b = b(-1) + intb + g - tax;
[name='Real interest on household loans'] intl = rss*l(-1) + Lbar*(i(-1) - pi);
[name='New household lending'] l = rhol*l(-1) + chi*lam*wb;
[name='Goods market'] x = cH + cS + g;
end;
shocks; var e; stderr 0.25; end;
`;
const ROT = `// Three-equation New Keynesian model with Rotemberg (1982) pricing, quarterly, not linearised
// Changing prices uses up goods: ac = psi/2*(Pi-1)^2*y. So output y exceeds consumption c.
// psi is set so that, at zero trend inflation, the Phillips curve matches Calvo pricing with theta = 0.75
var y c Pi R ac gap v;
varexo e;
parameters eps chi beta sigma phi theta psi phipi phiy rhov pistar Pibar;
eps = 5;  chi = 0.8;  beta = 0.99;  sigma = 1;  phi = 1;  theta = 0.75;
psi = (eps-1)*theta/((1-theta)*(1-beta*theta));
phipi = 1.5;  phiy = 0.125;  rhov = 0.5;  pistar = 0.02;  Pibar = 1 + pistar/4;
model;
[name='Demand (Euler equation)']    c^(-sigma) = beta*c(+1)^(-sigma)*R/Pi(+1);
[name='Rotemberg Phillips curve']   (Pi-1)*Pi = beta*(c(+1)/c)^(-sigma)*y(+1)/y*(Pi(+1)-1)*Pi(+1) + eps/psi*(chi*y^phi*c^sigma - (eps-1)/eps);
[name='Interest-rate rule']         R = Pibar/beta*(Pi/Pibar)^phipi*(y/STEADY_STATE(y))^phiy*exp(v);
[name='Goods market']               y = c + ac;
[name='Cost of changing prices']    ac = psi/2*(Pi-1)^2*y;
[name='Output not consumed']        gap = y - c;
[name='Policy shock']               v = rhov*v(-1) + e;
end;
initval; y = 1; c = 1; Pi = 1.005; R = 1.015; ac = 0.0006; gap = 0.0006; v = 0; end;
shocks; var e; stderr 0.0025; end;
`;
const ROTX = `var y c Pi R ac gap v w wb d cH cS used fee b intb tax l intl;
varexo e;
parameters eps chi beta sigma phi theta psi phipi phiy rhov pistar Pibar rss lam xi fl eqd Bbar gint gb Lpc chil rhol Lbar;
eps = 5;  chi = 0.8;  beta = 0.99;  sigma = 1;  phi = 1;  theta = 0.75;
psi = (eps-1)*theta/((1-theta)*(1-beta*theta));
phipi = 1.5;  phiy = 0.125;  rhov = 0.5;  pistar = 0.02;  Pibar = 1 + pistar/4;
rss = 1/beta-1; lam = 0.2; xi = 0; fl = 1; eqd = 0; Bbar = 0; gint = 1; gb = 0.1; Lpc = 0; chil = 0; rhol = 0;
Lbar = Lpc*lam;
model;
[name='Savers: Euler equation'] cS^(-sigma) = beta*cS(+1)^(-sigma)*R/Pi(+1);
[name='Rotemberg Phillips curve'] (Pi-1)*Pi = beta*(cS(+1)/cS)^(-sigma)*y(+1)/y*(Pi(+1)-1)*Pi(+1) + eps/psi*(w - (eps-1)/eps);
[name='Wage schedule'] w = chi*y^phi*c^sigma;
[name='Interest-rate rule'] R = Pibar/beta*(Pi/Pibar)^phipi*(y/STEADY_STATE(y))^phiy*exp(v);
[name='Cost of changing prices'] ac = psi/2*(Pi-1)^2*y;
[name='Goods used up'] used = (1-xi)*ac;
[name='Cost paid to people'] fee = xi*ac;
[name='Goods market'] y = c + used;
[name='Output not consumed'] gap = y - c;
[name='Policy shock'] v = rhov*v(-1) + e;
[name='Total consumption'] c = cH + cS;
[name='Wage bill'] wb = w*y;
[name='Profits after pricing costs'] d = y - wb - ac;
[name='Paycheck households: budget'] cH = lam*wb + eqd*lam*d + fl*lam*fee - lam*tax - intl + l - l(-1);
[name='Real interest on public debt'] intb = (R(-1)/Pi-1)*b(-1);
[name='Taxes'] tax = rss*Bbar + gint*(intb - rss*Bbar) + gb*(b(-1) - Bbar);
[name='Public debt'] b = b(-1) + intb - tax;
[name='Real interest on household loans'] intl = (R(-1)/Pi-1)*l(-1);
[name='Household loans'] l = Lbar + rhol*(l(-1) - Lbar) + chil*lam*(wb - STEADY_STATE(wb));
end;
initval; y = 1; c = 1; Pi = 1.005; R = 1.015; ac = 0.0006; gap = 0.0006; v = 0; w = 0.8; wb = 0.8; d = 0.2; cH = 0.15; cS = 0.85; used = 0.0006; fee = 0; b = 0; intb = 0; tax = 0; l = 0; intl = 0; end;
shocks; var e; stderr 0.0025; end;
`;
const RBC = `// Real business cycle model (standard form, quarterly)
var y c k n w rk inv z;
varexo e;
parameters alpha beta delta sigma phi chi rho;
alpha = 0.33;  beta = 0.99;  delta = 0.025;  sigma = 1;
phi = 1;  chi = 8;  rho = 0.95;
model;
[name='Labour supply']      w = chi*n^phi*c^sigma;
[name='Labour demand']      w = (1-alpha)*y/n;
[name='Return on capital']  rk = alpha*y/k(-1);
[name='Euler equation']     c^(-sigma) = beta*c(+1)^(-sigma)*(rk(+1) + 1 - delta);
[name='Production']         y = z*k(-1)^alpha*n^(1-alpha);
[name='Goods market']       y = c + inv;
[name='Capital']            k = (1-delta)*k(-1) + inv;
[name='Technology']         log(z) = rho*log(z(-1)) + e;
end;
initval; y = 1; c = 0.75; k = 9; n = 0.33; w = 2; rk = 0.035; inv = 0.23; z = 1; end;
shocks; var e; stderr 0.01; end;
`;
const RBCX = `var y c k n w rk inv z cH cS wb prof tau T gov tx dbt prem intd ret div;
varexo e;
parameters alpha beta delta sigma phi chi rho lam gy tl mu eta rhod rss;
alpha = 0.33; beta = 0.99; delta = 0.025; sigma = 1; phi = 1; chi = 8; rho = 0.95;
lam = 0; gy = 0; tl = 0; mu = 0; eta = 0.1; rhod = 0.95; rss = 1/beta-1;
model;
[name='Labour supply'] (1-tau)*w = chi*n^phi*c^sigma;
[name='Labour demand'] w = (1-alpha)*y/n;
[name='Return on capital'] rk = alpha*y/k(-1);
[name='Owners: Euler equation'] cS^(-sigma) = beta*cS(+1)^(-sigma)*(rk(+1) + 1 - delta - prem);
[name='Production'] y = z*k(-1)^alpha*n^(1-alpha);
[name='Goods market'] y = c + inv + gov;
[name='Capital'] k = (1-delta)*k(-1) + inv;
[name='Technology'] log(z) = rho*log(z(-1)) + e;
[name='Wage earners: budget'] cH = lam*(wb - tx);
[name='Total consumption'] c = cH + cS;
[name='Wage bill'] wb = w*n;
[name='Gross profits'] prof = y - wb;
[name='Public spending'] gov = gy*STEADY_STATE(y);
[name='Tax rate on wages'] tau = tl*gov/wb;
[name='Lump-sum tax'] T = (1-tl)*gov;
[name='Tax bill'] tx = tau*wb + T;
[name='Firm debt above its usual level'] dbt = rhod*dbt(-1) + mu*(k - k(-1));
[name='Lending premium'] prem = eta*dbt/STEADY_STATE(k);
[name='Interest on that debt'] intd = rss*dbt(-1) + prem(-1)*k(-1);
[name='Retained profits'] ret = inv - (dbt - dbt(-1));
[name='Dividends'] div = prof - intd - ret;
end;
initval; y = 1; c = 0.75; k = 9; n = 0.33; w = 2; rk = 0.035; inv = 0.23; z = 1; cH = 0.05; cS = 0.7; wb = 0.67; prof = 0.33; tau = 0; T = 0; gov = 0; tx = 0; dbt = 0; prem = 0; intd = 0; ret = 0.23; div = 0.1; end;
shocks; var e; stderr 0.01; end;
`;
export const READINGS = {
  nk: {
    name: 'New Keynesian, three equations',
    odd: [{ by: 'ours', t: 'Two kinds of household', why: 'The published model has one. Paycheck households and savers are added so that it can matter who owes and who owns.' }, { by: 'ours', t: 'A government with debt and taxes', why: 'It is there only if you choose it as the issuer of the bonds. The published model has no government.' }], source: NK, mod: NKX, show: 'x', shock: 'A rise in the policy rate',
    labels: { x: 'Output', pi: 'Inflation', i: 'Policy rate', v: 'Policy shock', wr: 'Real wage', wb: 'Wage bill', d: 'Profits', div: 'Dividends', f: 'Firms’ retained cash', cH: 'Paycheck households’ spending', cS: 'Savers’ spending', tax: 'Taxes', g: 'Public spending', b: 'Public debt', intb: 'Interest on public debt', l: 'Household loans', intl: 'Interest on household loans' },
    summary: 'The published model has three equations and no balance sheets. Someone earns wages, someone receives profits, and the policy rate must be paid by someone to someone, but none of these payments is written down.',
    dials: [{ param: 'lam', label: 'Households living from paycheck to paycheck', min: 0, max: .6, step: .05, value: .2, literal: 0, unit: '%', why: 'The published model sets this to zero by using one representative household. At zero, who holds a claim stops mattering, because everyone holds everything.' }],
    gaps: [
      { id: 'public', title: 'Who issues the bond that pays the policy rate?', why: 'The Euler equation prices a bond. The model says its total supply is zero, so no one owes the interest. Real economies have public debt, and a rate rise lands on that budget.', options: [
        { id: 'none', label: 'Nobody', assume: 'Bonds are in zero net supply', set: { Bbar: 0, gint: 1, gb: .1, wg: 0 } },
        { id: 'taxnow', label: 'Government, taxes at once', assume: 'Debt of 60% of yearly output; taxes rise with the interest bill', set: { Bbar: 2.4, gint: 1, gb: .1, wg: 0 } },
        { id: 'taxlater', label: 'Government, taxes later', assume: 'Same debt; interest is borrowed and repaid slowly', set: { Bbar: 2.4, gint: 0, gb: .05, wg: 0 } },
        { id: 'cuts', label: 'Government, spending cuts', assume: 'Same debt; public spending falls to pay the interest over about two years', set: { Bbar: 2.4, gint: .25, gb: .15, wg: 1 } }] },
      { id: 'taxes', title: 'Who pays the tax?', why: '“Lump-sum taxes” hides which balance sheet is debited. It matters as soon as households differ.', options: [
        { id: 'all', label: 'Every household equally', assume: 'Same amount per head', set: { tH: 1 } }, { id: 'savers', label: 'Savers only', assume: 'Bondholders are taxed', set: { tH: 0 } }] },
      { id: 'profit', title: 'Who receives the profits?', why: 'Prices exceed costs, so firms make profits, and those profits move opposite to wages. The model never credits them to anyone.', options: [
        { id: 'savers', label: 'Savers, at once', assume: 'Shares are owned by savers', set: { eqd: 0, zeta: 0 } },
        { id: 'equal', label: 'Every household equally', assume: 'Shares are spread evenly', set: { eqd: 1, zeta: 0 } },
        { id: 'retained', label: 'Firms hold them first', assume: 'Shares spread evenly; 80% kept as cash and paid out slowly', set: { eqd: 1, zeta: .8 } }] },
      { id: 'credit', title: 'Do households owe anything?', why: 'With one household, loans between households cancel out and vanish. A household debt stock turns a rate rise into a payment from borrowers to savers.', options: [
        { id: 'none', label: 'No loans', assume: 'Paycheck households have no debt', set: { Lpc: 0, chi: 0, rhol: 0 } },
        { id: 'fixed', label: 'A steady debt', assume: 'Debt of one quarter’s output per borrower, always rolled over', set: { Lpc: 1, chi: 0, rhol: 0 } },
        { id: 'income', label: 'Lending follows wages', assume: 'Same debt; banks lend more when wages rise and less when they fall', set: { Lpc: 1, chi: .5, rhol: .8 } }] }],
    literal: { public: 'none', taxes: 'all', profit: 'savers', credit: 'none' }, start: { public: 'taxlater', taxes: 'all', profit: 'savers', credit: 'fixed' },
    sectors: [{ id: 'H', name: 'Paycheck households' }, { id: 'S', name: 'Savers' }, { id: 'F', name: 'Firms' }, { id: 'G', name: 'Government' }],
    rows: [
      { label: 'Consumption', status: 'stated', cells: { H: '-cH', S: '-cS', F: 'cH + cS' } }, { label: 'Public spending', status: 'missing', gap: 'public', cells: { F: 'g', G: '-g' } },
      { label: 'Wages', status: 'implied', cells: { H: 'lam*wb', S: '(1-lam)*wb', F: '-wb' } }, { label: 'Dividends', status: 'missing', gap: 'profit', cells: { H: 'eqd*lam*div', S: '(1-eqd*lam)*div', F: '-div' } },
      { label: 'Taxes', status: 'missing', gap: 'taxes', cells: { H: '-tH*lam*tax', S: '-(1-tH*lam)*tax', G: 'tax' } }, { label: 'Interest on public debt', status: 'missing', gap: 'public', cells: { S: 'intb', G: '-intb' } },
      { label: 'Interest on household loans', status: 'missing', gap: 'credit', cells: { H: '-intl', S: 'intl' } }, { label: 'Interest on firms’ cash', status: 'missing', gap: 'profit', cells: { S: '-rss*f(-1)', F: 'rss*f(-1)' } },
      { label: 'New public debt', kind: 'balance', item: 'Public_debt', issuer: 'G', status: 'missing', gap: 'public', cells: { S: '-(b-b(-1))', G: 'b-b(-1)' } }, { label: 'New household loans', kind: 'balance', item: 'Household_loans', issuer: 'H', status: 'missing', gap: 'credit', cells: { H: 'l-l(-1)', S: '-(l-l(-1))' } },
      { label: 'Cash kept by firms', kind: 'balance', item: 'Firm_cash', issuer: 'S', status: 'missing', gap: 'profit', cells: { S: 'f-f(-1)', F: '-(f-f(-1))' } }],
  },
  rot: {
    name: 'New Keynesian, Rotemberg pricing',
    odd: [{ by: 'ours', t: 'Two kinds of household, and a government', why: 'As in the New Keynesian table, these are added to give the bonds an owner and an issuer. The published model has neither.' }], source: ROT, mod: ROTX, show: 'y', pair: ['y', 'c'], shock: 'A rise in the policy rate', scale: 'y', units: { ac: 'y', gap: 'y' },
    labels: { y: 'Output', c: 'Consumption', Pi: 'Inflation', R: 'Policy rate', ac: 'Cost of changing prices', gap: 'Output not consumed', v: 'Policy shock' },
    summary: 'The published model charges firms for changing prices, so output and consumption differ. It says the cost uses up goods, but not whose budget pays it or whether anyone earns it.',
    dials: [
      { param: 'pistar', label: 'Normal yearly inflation', min: 0, max: .08, step: .005, value: .02, literal: .02, unit: '%', shared: true, why: 'The cost grows with the square of inflation. At zero normal inflation a small shock leaves it at zero, so output equals consumption again and the model matches the standard three equations.' },
      { param: 'lam', label: 'Households living from paycheck to paycheck', min: 0, max: .6, step: .05, value: .2, literal: 0, unit: '%', why: 'The published model sets this to zero by using one representative household.' }],
    gaps: [
      { id: 'cost', title: 'Where does the cost of changing prices go?', why: 'One firm’s cost is normally someone’s income. The published model has the goods vanish. If the cost is instead a payment for work or services, output equals consumption even though firms still pay.', options: [
        { id: 'used', label: 'Goods are used up', assume: 'Output = consumption + cost; nobody earns it', set: { xi: 0, fl: 1 } },
        { id: 'all', label: 'Paid to every household equally', assume: 'The cost is income, so nothing is lost', set: { xi: 1, fl: 1 } },
        { id: 'savers', label: 'Paid to savers', assume: 'The cost is income for owners of service firms', set: { xi: 1, fl: 0 } }] },
      { id: 'profit', title: 'Who receives the profits?', why: 'Profits are what is left after wages and pricing costs. The model never credits them to anyone.', options: [
        { id: 'savers', label: 'Savers', assume: 'Shares are owned by savers', set: { eqd: 0 } }, { id: 'equal', label: 'Every household equally', assume: 'Shares are spread evenly', set: { eqd: 1 } }] },
      { id: 'public', title: 'Who issues the bond that pays the policy rate?', why: 'The Euler equation prices a bond in zero net supply, so no one owes the interest.', options: [
        { id: 'none', label: 'Nobody', assume: 'Bonds are in zero net supply', set: { Bbar: 0, gint: 1, gb: .1 } },
        { id: 'taxnow', label: 'Government, taxes at once', assume: 'Debt of 60% of yearly output; everyone taxed equally', set: { Bbar: 2.4, gint: 1, gb: .1 } },
        { id: 'taxlater', label: 'Government, taxes later', assume: 'Same debt; interest is borrowed and repaid slowly', set: { Bbar: 2.4, gint: 0, gb: .05 } }] },
      { id: 'credit', title: 'Do households owe anything?', why: 'With one household, loans between households cancel out and vanish.', options: [
        { id: 'none', label: 'No loans', assume: 'Paycheck households have no debt', set: { Lpc: 0, chil: 0, rhol: 0 } },
        { id: 'fixed', label: 'A steady debt', assume: 'Debt of one quarter’s output per borrower, always rolled over', set: { Lpc: 1, chil: 0, rhol: 0 } },
        { id: 'income', label: 'Lending follows wages', assume: 'Same debt; banks lend more when wages rise and less when they fall', set: { Lpc: 1, chil: .5, rhol: .8 } }] }],
    literal: { cost: 'used', profit: 'savers', public: 'none', credit: 'none' }, start: { cost: 'used', profit: 'savers', public: 'taxlater', credit: 'fixed' },
    sectors: [{ id: 'H', name: 'Paycheck households' }, { id: 'S', name: 'Savers' }, { id: 'F', name: 'Firms, production' }, { id: 'P', name: 'Firms, pricing' }, { id: 'G', name: 'Government' }],
    rows: [
      { label: 'Consumption', status: 'stated', cells: { H: '-cH', S: '-cS', F: 'c' } }, { label: 'Goods used up changing prices', status: 'stated', gap: 'cost', cells: { F: 'used', P: '-used' } },
      { label: 'Payments for changing prices', status: 'missing', gap: 'cost', cells: { H: 'fl*lam*fee', S: '(1-fl*lam)*fee', P: '-fee' } }, { label: 'Pricing cost charged to sales', status: 'implied', cells: { F: '-ac', P: 'ac' } },
      { label: 'Wages', status: 'implied', cells: { H: 'lam*wb', S: '(1-lam)*wb', F: '-wb' } }, { label: 'Profits paid out', status: 'missing', gap: 'profit', cells: { H: 'eqd*lam*d', S: '(1-eqd*lam)*d', F: '-d' } },
      { label: 'Taxes', status: 'missing', gap: 'public', cells: { H: '-lam*tax', S: '-(1-lam)*tax', G: 'tax' } }, { label: 'Interest on public debt', status: 'missing', gap: 'public', cells: { S: 'intb', G: '-intb' } },
      { label: 'Interest on household loans', status: 'missing', gap: 'credit', cells: { H: '-intl', S: 'intl' } },
      { label: 'New public debt', kind: 'balance', item: 'Public_debt', issuer: 'G', status: 'missing', gap: 'public', cells: { S: '-(b-b(-1))', G: 'b-b(-1)' } }, { label: 'New household loans', kind: 'balance', item: 'Household_loans', issuer: 'H', status: 'missing', gap: 'credit', cells: { H: 'l-l(-1)', S: '-(l-l(-1))' } }],
  },
  rbc: {
    name: 'Real business cycle',
    odd: [{ by: 'ours', t: 'Wage earners, owners and lenders', why: 'The published household is all three at once. The full payments table splits it so that debts can exist.' }], scale: 'y', source: RBC, mod: RBCX, show: 'n', shock: 'A rise in productivity',
    labels: { y: 'Output', c: 'Consumption', k: 'Capital', n: 'Hours worked', w: 'Real wage', rk: 'Return on capital', inv: 'Investment', z: 'Productivity', cH: 'Wage earners’ spending', cS: 'Owners’ spending', prof: 'Gross profits', wb: 'Wage bill', div: 'Dividends', dbt: 'Firm debt', gov: 'Public spending', tau: 'Tax rate on wages', tx: 'Tax bill' },
    summary: 'The published model tracks one stock, physical capital, and nothing that anyone owes. Investment equals saving by construction, so there is no lender, no firm balance sheet and no public budget.', dials: [],
    gaps: [
      { id: 'own', title: 'Who owns the capital?', why: 'One household supplies all labour and owns all capital. Splitting the two changes who responds to interest and who just spends wages.', options: [
        { id: 'all', label: 'Every household', assume: 'One household owns everything', set: { lam: 0 } }, { id: 'some', label: '30% own nothing', assume: 'They spend their wages', set: { lam: .3 } }, { id: 'half', label: '60% own nothing', assume: 'They spend their wages', set: { lam: .6 } }] },
      { id: 'finance', title: 'How is investment paid for?', why: '“Investment equals saving” leaves out the loan. If firms borrow, debt builds up in a boom and lenders may charge more for it.', options: [
        { id: 'own', label: 'Out of profits', assume: 'No borrowing', set: { mu: 0 } }, { id: 'part', label: 'A quarter borrowed', assume: 'Lenders’ premium rises with debt', set: { mu: .25 } }, { id: 'most', label: 'Three quarters borrowed', assume: 'Same premium, more debt', set: { mu: .75 } }] },
      { id: 'public', title: 'Is there a government?', why: 'Leaving out the public sector sets spending, taxes and public debt to zero. A fixed budget paid by a wage tax lets the tax rate fall in booms.', options: [
        { id: 'none', label: 'No', assume: 'No spending or taxes', set: { gy: 0, tl: 0 } }, { id: 'lump', label: 'Yes, fixed tax per head', assume: 'Spending is 20% of output', set: { gy: .2, tl: 0 } }, { id: 'wage', label: 'Yes, tax on wages', assume: 'Same spending, budget balanced each quarter', set: { gy: .2, tl: 1 } }] }],
    literal: { own: 'all', finance: 'own', public: 'none' }, start: { own: 'some', finance: 'part', public: 'wage' },
    sectors: [{ id: 'H', name: 'Wage earners' }, { id: 'S', name: 'Owners' }, { id: 'F', name: 'Firms, current' }, { id: 'K', name: 'Firms, investment' }, { id: 'G', name: 'Government' }],
    rows: [
      { label: 'Consumption', status: 'stated', cells: { H: '-cH', S: '-cS', F: 'c' } }, { label: 'Investment', status: 'stated', cells: { F: 'inv', K: '-inv' } }, { label: 'Public spending', status: 'missing', gap: 'public', cells: { F: 'gov', G: '-gov' } },
      { label: 'Wages', status: 'stated', cells: { H: 'lam*wb', S: '(1-lam)*wb', F: '-wb' } }, { label: 'Retained profits', status: 'missing', gap: 'finance', cells: { F: '-ret', K: 'ret' } }, { label: 'Dividends', status: 'implied', gap: 'own', cells: { S: 'div', F: '-div' } },
      { label: 'Taxes', status: 'missing', gap: 'public', cells: { H: '-lam*tx', S: '-(1-lam)*tx', G: 'tx' } }, { label: 'Interest on firm debt', status: 'missing', gap: 'finance', cells: { S: 'intd', F: '-intd' } },
      { label: 'New firm debt', kind: 'balance', item: 'Firm_debt', issuer: 'K', status: 'missing', gap: 'finance', cells: { S: '-(dbt-dbt(-1))', K: 'dbt-dbt(-1)' } }],
  },
};
