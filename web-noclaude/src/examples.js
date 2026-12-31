// SPDX-License-Identifier: GPL-3.0-or-later
// Models from the Minsky project, converted to this app's format.
export const EXAMPLES = {
 "EndogenousMoney": {
  "title": "Endogenous money",
  "notes": "Example from the Minsky project (GPL-3.0).",
  "vars": {
   "Reserves": {
    "x": 2023.5,
    "y": 818.9,
    "kind": "stock",
    "expr": "",
    "init": "90"
   },
   "Patient": {
    "x": 2113.5,
    "y": 811.4,
    "kind": "stock",
    "expr": "",
    "init": "90"
   },
   "Impatient": {
    "x": 2158.5,
    "y": 821.9,
    "kind": "stock",
    "expr": "",
    "init": "10"
   },
   "Lend": {
    "x": 174.7,
    "y": 917,
    "kind": "flow",
    "expr": "Loans/tau_L"
   },
   "Int": {
    "x": 170.2,
    "y": 1023.5,
    "kind": "flow",
    "expr": "r_L*Loans"
   },
   "Repay": {
    "x": 687,
    "y": 718.2,
    "kind": "flow",
    "expr": "Loans/tau_R"
   },
   "Wages_P": {
    "x": 319.5,
    "y": 1120.2,
    "kind": "flow",
    "expr": "w_s*Y_P"
   },
   "Wages_I": {
    "x": 321.7,
    "y": 1265,
    "kind": "flow",
    "expr": "w_s*Y_I"
   },
   "Cons_I": {
    "x": 309.7,
    "y": 1500.5,
    "kind": "flow",
    "expr": "Impatient/tau_IC"
   },
   "Cons_P": {
    "x": 326.2,
    "y": 1389.5,
    "kind": "flow",
    "expr": "Patient/tau_PC"
   },
   "Cons_WP": {
    "x": 819.3,
    "y": 1269.8,
    "kind": "flow",
    "expr": "P_S*W_C"
   },
   "Cons_WI": {
    "x": 816.3,
    "y": 1368.8,
    "kind": "flow",
    "expr": "W_C"
   },
   "Cons_BP": {
    "x": 835.8,
    "y": 1509.9,
    "kind": "flow",
    "expr": "P_S*B_C"
   },
   "Cons_BI": {
    "x": 828.7,
    "y": 1601.7,
    "kind": "flow",
    "expr": "B_C*(1 - P_S)"
   },
   "NW_P": {
    "x": 1269.8,
    "y": 380.1,
    "kind": "stock",
    "expr": "",
    "init": "90"
   },
   "Loans": {
    "x": 1282.9,
    "y": 1130.3,
    "kind": "stock",
    "expr": "",
    "init": "10"
   },
   "tau_L": {
    "x": 33.7,
    "y": 933.5,
    "kind": "param",
    "init": "7",
    "min": 3,
    "max": 20,
    "step": 1
   },
   "r_L": {
    "x": 24.7,
    "y": 999.5,
    "kind": "param",
    "init": "0.05",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "tau_R": {
    "x": 535.5,
    "y": 754.2,
    "kind": "param",
    "init": "9",
    "min": 5,
    "max": 20,
    "step": 1
   },
   "tau_Mrightarrow_M": {
    "x": 21.7,
    "y": 1160,
    "kind": "param",
    "init": "0.3",
    "min": -3,
    "max": 3,
    "step": 0.03
   },
   "Y_P": {
    "x": 171.7,
    "y": 1145,
    "kind": "flow",
    "expr": "Patient/tau_Mrightarrow_M"
   },
   "Y_I": {
    "x": 158.2,
    "y": 1295,
    "kind": "flow",
    "expr": "Impatient/tau_Mrightarrow_M"
   },
   "w_s": {
    "x": 177.7,
    "y": 1095.5,
    "kind": "param",
    "init": "0.7",
    "min": -7,
    "max": 7,
    "step": 0.07
   },
   "tau_WC": {
    "x": 480.3,
    "y": 1331.3,
    "kind": "param",
    "init": "0.02",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "W_C": {
    "x": 589.8,
    "y": 1302.8,
    "kind": "flow",
    "expr": "Workers/tau_WC"
   },
   "P_S": {
    "x": 590.2,
    "y": 1254.1,
    "kind": "param",
    "init": "0.5",
    "min": -5,
    "max": 5,
    "step": 0.05
   },
   "tau_BC": {
    "x": 477.3,
    "y": 1592.4,
    "kind": "param",
    "init": "1",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "B_C": {
    "x": 595.8,
    "y": 1551.9,
    "kind": "flow",
    "expr": "NW_Bank/tau_BC"
   },
   "tau_PC": {
    "x": 59.2,
    "y": 1446.5,
    "kind": "param",
    "init": "2",
    "min": -1,
    "max": 2,
    "step": 0.1
   },
   "tau_IC": {
    "x": 62.2,
    "y": 1542.5,
    "kind": "param",
    "init": "0.75",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "GDP": {
    "x": 696,
    "y": 587.7,
    "kind": "flow",
    "expr": "Y_P + Y_I"
   },
   "Money": {
    "x": 713.5,
    "y": 382.7,
    "kind": "flow",
    "expr": "Patient + Impatient + Workers + NW_Bank"
   },
   "d_r": {
    "x": 121.5,
    "y": 688.2,
    "kind": "flow",
    "expr": "Loans/GDP"
   }
  },
  "tables": [
   {
    "title": "Table 1",
    "x": 2179.8,
    "y": 369.7,
    "cols": [
     {
      "name": "Reserves",
      "cls": "asset"
     },
     {
      "name": "Loans",
      "cls": "asset"
     },
     {
      "name": "Patient",
      "cls": "liability"
     },
     {
      "name": "Impatient",
      "cls": "liability"
     },
     {
      "name": "Workers",
      "cls": "liability"
     },
     {
      "name": "NW_Bank",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "90",
       "10",
       "90",
       "10",
       "0",
       "0"
      ]
     },
     {
      "label": "Lend money",
      "init": false,
      "cells": [
       "",
       "Lend",
       "",
       "Lend",
       "",
       ""
      ]
     },
     {
      "label": "Pay Interest",
      "init": false,
      "cells": [
       "",
       "",
       "",
       "-Int",
       "",
       "Int"
      ]
     },
     {
      "label": "Repay loans",
      "init": false,
      "cells": [
       "",
       "-Repay",
       "",
       "-Repay",
       "",
       ""
      ]
     },
     {
      "label": "Hire workers",
      "init": false,
      "cells": [
       "",
       "",
       "-Wages_P",
       "",
       "Wages_P",
       ""
      ]
     },
     {
      "label": "Hire workers",
      "init": false,
      "cells": [
       "",
       "",
       "",
       "-Wages_I",
       "Wages_I",
       ""
      ]
     },
     {
      "label": "Consumption",
      "init": false,
      "cells": [
       "",
       "",
       "Cons_I",
       "-Cons_I",
       "",
       ""
      ]
     },
     {
      "label": "Consumption",
      "init": false,
      "cells": [
       "",
       "",
       "-Cons_P",
       "Cons_P",
       "",
       ""
      ]
     },
     {
      "label": "Consumption by workers",
      "init": false,
      "cells": [
       "",
       "",
       "Cons_WP",
       "",
       "-Cons_WP",
       ""
      ]
     },
     {
      "label": "Consumption by workers",
      "init": false,
      "cells": [
       "",
       "",
       "",
       "Cons_WI",
       "-Cons_WI",
       ""
      ]
     },
     {
      "label": "Cons bankers",
      "init": false,
      "cells": [
       "",
       "",
       "Cons_BP",
       "",
       "",
       "-Cons_BP"
      ]
     },
     {
      "label": "Cons banks",
      "init": false,
      "cells": [
       "",
       "",
       "",
       "Cons_BI",
       "",
       "-Cons_BI"
      ]
     }
    ]
   },
   {
    "title": "Table 2",
    "x": 1263.3,
    "y": 177.7,
    "cols": [
     {
      "name": "Patient",
      "cls": "asset"
     },
     {
      "name": "NW_P",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "90",
       "90"
      ]
     },
     {
      "label": "Consumption",
      "init": false,
      "cells": [
       "Cons_I",
       "Cons_I"
      ]
     },
     {
      "label": "Consumption",
      "init": false,
      "cells": [
       "-Cons_P",
       "-Cons_P"
      ]
     },
     {
      "label": "Cons bankers",
      "init": false,
      "cells": [
       "Cons_BP",
       "Cons_BP"
      ]
     },
     {
      "label": "Consumption by workers",
      "init": false,
      "cells": [
       "Cons_WP",
       "Cons_WP"
      ]
     },
     {
      "label": "Lend money",
      "init": false,
      "cells": [
       "",
       ""
      ]
     },
     {
      "label": "Repay loans",
      "init": false,
      "cells": [
       "",
       ""
      ]
     },
     {
      "label": "Hire workers",
      "init": false,
      "cells": [
       "-Wages_P",
       "-Wages_P"
      ]
     }
    ]
   },
   {
    "title": "Table 3",
    "x": 1287.3,
    "y": 821.2,
    "cols": [
     {
      "name": "Impatient",
      "cls": "asset"
     },
     {
      "name": "Loans",
      "cls": "liability"
     },
     {
      "name": "NW_I",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "10",
       "10",
       "0"
      ]
     },
     {
      "label": "Consumption",
      "init": false,
      "cells": [
       "-Cons_I",
       "",
       "-Cons_I"
      ]
     },
     {
      "label": "",
      "init": false,
      "cells": [
       "Cons_P",
       "",
       "Cons_P"
      ]
     },
     {
      "label": "Cons banks",
      "init": false,
      "cells": [
       "Cons_BI",
       "",
       "Cons_BI"
      ]
     },
     {
      "label": "Consumption by workers",
      "init": false,
      "cells": [
       "Cons_WI",
       "",
       "Cons_WI"
      ]
     },
     {
      "label": "Pay Interest",
      "init": false,
      "cells": [
       "-Int",
       "",
       "-Int"
      ]
     },
     {
      "label": "Lend money",
      "init": false,
      "cells": [
       "Lend",
       "Lend",
       ""
      ]
     },
     {
      "label": "Repay loans",
      "init": false,
      "cells": [
       "-Repay",
       "-Repay",
       ""
      ]
     },
     {
      "label": "Hire workers",
      "init": false,
      "cells": [
       "-Wages_I",
       "",
       "-Wages_I"
      ]
     }
    ]
   },
   {
    "title": "Table 4",
    "x": 2014.8,
    "y": 1175.2,
    "cols": [
     {
      "name": "Workers",
      "cls": "asset"
     },
     {
      "name": "NW_Workers",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "0",
       "0"
      ]
     },
     {
      "label": "Consumption by workers",
      "init": false,
      "cells": [
       "-Cons_WI",
       "-Cons_WI"
      ]
     },
     {
      "label": "",
      "init": false,
      "cells": [
       "-Cons_WP",
       "-Cons_WP"
      ]
     },
     {
      "label": "Hire workers",
      "init": false,
      "cells": [
       "Wages_I",
       "Wages_I"
      ]
     },
     {
      "label": "",
      "init": false,
      "cells": [
       "Wages_P",
       "Wages_P"
      ]
     }
    ]
   }
  ],
  "plots": [
   {
    "title": "Capitalist Bank Accounts",
    "x": 275.4,
    "y": 174.5,
    "series": [
     "Patient",
     "Impatient"
    ]
   },
   {
    "title": "GDP and Loans",
    "x": 315.3,
    "y": 716.2,
    "series": [
     "Loans",
     "GDP"
    ]
   },
   {
    "title": "Money and Loans",
    "x": 253.8,
    "y": 446.2,
    "series": [
     "Money",
     "Loans"
    ]
   },
   {
    "title": "Worker and Bank",
    "x": 736.8,
    "y": 86.2,
    "series": [
     "Workers",
     "NW_Bank"
    ]
   },
   {
    "title": "Debt Ratio",
    "x": 576.3,
    "y": 996.7,
    "series": [
     "d_r"
    ]
   }
  ],
  "lookup": {},
  "sim": {
   "t0": 0,
   "tmax": 100,
   "dt": 0.01,
   "method": "adaptive"
  },
  "groups": {}
 },
 "GoodwinLinear": {
  "title": "Goodwin cycle",
  "notes": "Example from the Minsky project (GPL-3.0).",
  "vars": {
   "Y": {
    "x": 542.7,
    "y": 341.2,
    "kind": "flow",
    "expr": "K/v"
   },
   "L": {
    "x": 604.4,
    "y": 352.1,
    "kind": "flow",
    "expr": "Y"
   },
   "N": {
    "x": 604.4,
    "y": 417.5,
    "kind": "param",
    "init": "110",
    "min": -1,
    "max": 110,
    "step": 0.1
   },
   "emprate": {
    "x": 755,
    "y": 381.2,
    "kind": "flow",
    "expr": "L/N"
   },
   "WageBill": {
    "x": 638.9,
    "y": 646.1,
    "kind": "flow",
    "expr": "WageRate*L"
   },
   "Profit": {
    "x": 795,
    "y": 629.8,
    "kind": "flow",
    "expr": "Y - WageBill"
   },
   "Investment": {
    "x": 969,
    "y": 631.1,
    "kind": "flow",
    "expr": "Profit"
   },
   "K": {
    "x": 693.3,
    "y": 829.5,
    "kind": "stock",
    "expr": "Investment",
    "init": "300"
   },
   "WageRate": {
    "x": 624.4,
    "y": 226.9,
    "kind": "stock",
    "expr": "(emprate - NAIRU)*PhillipsSlope",
    "init": "1"
   },
   "v": {
    "x": 422.9,
    "y": 375.7,
    "kind": "param",
    "init": "3",
    "min": -1,
    "max": 3,
    "step": 0.1
   },
   "NAIRU": {
    "x": 760.5,
    "y": 451.9,
    "kind": "param",
    "init": "0.96",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "PhillipsSlope": {
    "x": 778.6,
    "y": 500.9,
    "kind": "param",
    "init": "10",
    "min": -1,
    "max": 10,
    "step": 0.1
   }
  },
  "tables": [],
  "plots": [
   {
    "title": "",
    "x": 1334,
    "y": 564.5,
    "series": [
     "emprate",
     "WageRate"
    ]
   }
  ],
  "lookup": {},
  "sim": {
   "t0": 0,
   "tmax": 100,
   "dt": 0.001,
   "method": "adaptive"
  },
  "groups": {}
 },
 "LoanableFunds": {
  "title": "Loanable funds",
  "notes": "Example from the Minsky project (GPL-3.0).",
  "vars": {
   "Reserves": {
    "x": 831.3,
    "y": 621.3,
    "kind": "stock",
    "expr": "",
    "init": "100"
   },
   "Buy_C": {
    "x": 0,
    "y": 512.4,
    "kind": "param",
    "init": "0",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "Inv_B": {
    "x": 2.3,
    "y": 651.4,
    "kind": "param",
    "init": "0",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "C_W": {
    "x": 1911.8,
    "y": 1156.8,
    "kind": "flow",
    "expr": "W_D/tau_CW"
   },
   "C_B": {
    "x": 1914.8,
    "y": 1270.8,
    "kind": "flow",
    "expr": "B_E/tau_CB"
   },
   "C_I": {
    "x": 1926,
    "y": 901.4,
    "kind": "flow",
    "expr": "I_D/tau_CI"
   },
   "I_B": {
    "x": 1916.3,
    "y": 1378.8,
    "kind": "flow",
    "expr": "B_E/tau_IB"
   },
   "I_C": {
    "x": 1920.8,
    "y": 1038.3,
    "kind": "flow",
    "expr": "C_D/tau_IC"
   },
   "W_C": {
    "x": 1941,
    "y": 686.9,
    "kind": "flow",
    "expr": "C_D/tau_WC"
   },
   "W_I": {
    "x": 1933.5,
    "y": 788.9,
    "kind": "flow",
    "expr": "I_D/tau_WI"
   },
   "Lend": {
    "x": 1947,
    "y": 247.4,
    "kind": "flow",
    "expr": "C_D/tau_L"
   },
   "Fee": {
    "x": 1942.5,
    "y": 565.4,
    "kind": "flow",
    "expr": "int*b_f"
   },
   "Repay": {
    "x": 1954.5,
    "y": 340.4,
    "kind": "flow",
    "expr": "D/tau_R"
   },
   "int": {
    "x": 1938,
    "y": 454.4,
    "kind": "flow",
    "expr": "D*r_L"
   },
   "D": {
    "x": 1412.8,
    "y": 544.9,
    "kind": "stock",
    "expr": "",
    "init": "10"
   },
   "C_NW": {
    "x": 1457.8,
    "y": 556.9,
    "kind": "stock",
    "expr": "",
    "init": "70"
   },
   "I_NW": {
    "x": 1018.3,
    "y": 819.1,
    "kind": "stock",
    "expr": "",
    "init": "10"
   },
   "W_NW": {
    "x": 1370.9,
    "y": 663.4,
    "kind": "stock",
    "expr": "",
    "init": "15"
   },
   "C_D": {
    "x": 1764.8,
    "y": 220.8,
    "kind": "stock",
    "expr": "",
    "init": "60"
   },
   "tau_L": {
    "x": 1761.8,
    "y": 265.8,
    "kind": "param",
    "init": "7",
    "min": 5,
    "max": 30,
    "step": 1
   },
   "tau_R": {
    "x": 1763.3,
    "y": 366.3,
    "kind": "param",
    "init": "9",
    "min": 5,
    "max": 30,
    "step": 1
   },
   "r_L": {
    "x": 1775.3,
    "y": 471.3,
    "kind": "param",
    "init": "0.04",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "b_f": {
    "x": 1782.8,
    "y": 576.3,
    "kind": "param",
    "init": "0.25",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "tau_WC": {
    "x": 1783.5,
    "y": 698.6,
    "kind": "param",
    "init": "0.5",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "I_D": {
    "x": 1795.5,
    "y": 769.4,
    "kind": "stock",
    "expr": "",
    "init": "20"
   },
   "tau_WI": {
    "x": 1783.5,
    "y": 821.6,
    "kind": "param",
    "init": "0.9",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "W_D": {
    "x": 1807.5,
    "y": 1126.4,
    "kind": "stock",
    "expr": "",
    "init": "15"
   },
   "B_E": {
    "x": 1816.5,
    "y": 1243.4,
    "kind": "stock",
    "expr": "",
    "init": "5"
   },
   "tau_CI": {
    "x": 1798.5,
    "y": 923.9,
    "kind": "param",
    "init": "5",
    "min": -1,
    "max": 5,
    "step": 0.1
   },
   "tau_IC": {
    "x": 1797,
    "y": 1064.9,
    "kind": "param",
    "init": "2",
    "min": -1,
    "max": 2,
    "step": 0.1
   },
   "tau_CW": {
    "x": 1800,
    "y": 1181.6,
    "kind": "param",
    "init": "0.04",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "tau_CB": {
    "x": 1800,
    "y": 1300.1,
    "kind": "param",
    "init": "2",
    "min": -1,
    "max": 2,
    "step": 0.1
   },
   "tau_IB": {
    "x": 1780.5,
    "y": 1429.1,
    "kind": "param",
    "init": "4",
    "min": -1,
    "max": 4,
    "step": 0.1
   },
   "W": {
    "x": 2293.5,
    "y": 590.6,
    "kind": "flow",
    "expr": "W_C + W_I"
   },
   "C": {
    "x": 2139,
    "y": 997.1,
    "kind": "flow",
    "expr": "C_W + C_B + C_I"
   },
   "I": {
    "x": 2116.5,
    "y": 1118.6,
    "kind": "flow",
    "expr": "I_C + I_B"
   },
   "Y": {
    "x": 2223,
    "y": 970.1,
    "kind": "flow",
    "expr": "C + I"
   },
   "M": {
    "x": 2782.5,
    "y": 335.9,
    "kind": "flow",
    "expr": "C_D + I_D + W_D + B_E"
   },
   "V": {
    "x": 703.5,
    "y": 1226.6,
    "kind": "flow",
    "expr": "Y/M"
   },
   "d_r": {
    "x": 2065.5,
    "y": 1325.6,
    "kind": "flow",
    "expr": "D/Y"
   },
   "Pi_C": {
    "x": 2223,
    "y": 679.4,
    "kind": "flow",
    "expr": "int + C - (W_C + Fee)"
   },
   "Pi_I": {
    "x": 2308.5,
    "y": 755.9,
    "kind": "flow",
    "expr": "I - (W_I + int)"
   },
   "Pi": {
    "x": 2403,
    "y": 715.4,
    "kind": "flow",
    "expr": "Pi_C + Pi_I"
   }
  },
  "tables": [
   {
    "title": "Table 1",
    "x": 963,
    "y": 175.1,
    "cols": [
     {
      "name": "Reserves",
      "cls": "asset"
     },
     {
      "name": "C_D",
      "cls": "liability"
     },
     {
      "name": "I_D",
      "cls": "liability"
     },
     {
      "name": "W_D",
      "cls": "liability"
     },
     {
      "name": "B_E",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "100",
       "60",
       "20",
       "15",
       "5"
      ]
     },
     {
      "label": "Lending",
      "init": false,
      "cells": [
       "",
       "-Lend",
       "Lend",
       "",
       ""
      ]
     },
     {
      "label": "Debt Repayment",
      "init": false,
      "cells": [
       "",
       "Repay",
       "-Repay",
       "",
       ""
      ]
     },
     {
      "label": "Interest Payment",
      "init": false,
      "cells": [
       "",
       "int",
       "-int",
       "",
       ""
      ]
     },
     {
      "label": "Bank Fee",
      "init": false,
      "cells": [
       "",
       "-Fee",
       "",
       "",
       "Fee"
      ]
     },
     {
      "label": "Hire workers (C)",
      "init": false,
      "cells": [
       "",
       "-W_C",
       "",
       "W_C",
       ""
      ]
     },
     {
      "label": "Hire workers (I)",
      "init": false,
      "cells": [
       "",
       "",
       "-W_I",
       "W_I",
       ""
      ]
     },
     {
      "label": "Purchases (I)",
      "init": false,
      "cells": [
       "",
       "C_I",
       "-C_I",
       "",
       ""
      ]
     },
     {
      "label": "Purchases (C)",
      "init": false,
      "cells": [
       "",
       "-I_C",
       "I_C",
       "",
       ""
      ]
     },
     {
      "label": "Workers Consumption",
      "init": false,
      "cells": [
       "",
       "C_W",
       "",
       "-C_W",
       ""
      ]
     },
     {
      "label": "Bankers Consumption",
      "init": false,
      "cells": [
       "",
       "C_B",
       "",
       "",
       "-C_B"
      ]
     },
     {
      "label": "Bankers Investment",
      "init": false,
      "cells": [
       "",
       "",
       "I_B",
       "",
       "-I_B"
      ]
     }
    ]
   },
   {
    "title": "Table 2",
    "x": 1419,
    "y": 191.6,
    "cols": [
     {
      "name": "C_D",
      "cls": "asset"
     },
     {
      "name": "D",
      "cls": "asset"
     },
     {
      "name": "C_NW",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "60",
       "10",
       "70"
      ]
     },
     {
      "label": "Lending",
      "init": false,
      "cells": [
       "-Lend",
       "Lend",
       ""
      ]
     },
     {
      "label": "Debt Repayment",
      "init": false,
      "cells": [
       "Repay",
       "-Repay",
       ""
      ]
     },
     {
      "label": "Interest Payments",
      "init": false,
      "cells": [
       "int",
       "",
       "int"
      ]
     },
     {
      "label": "Bank Fee",
      "init": false,
      "cells": [
       "-Fee",
       "",
       "-Fee"
      ]
     },
     {
      "label": "Hire workers (C)",
      "init": false,
      "cells": [
       "-W_C",
       "",
       "-W_C"
      ]
     },
     {
      "label": "Bankers Consumption",
      "init": false,
      "cells": [
       "C_B",
       "",
       "C_B"
      ]
     },
     {
      "label": "Purchases (I)",
      "init": false,
      "cells": [
       "C_I",
       "",
       "C_I"
      ]
     },
     {
      "label": "Workers Consumption",
      "init": false,
      "cells": [
       "C_W",
       "",
       "C_W"
      ]
     },
     {
      "label": "Purchases (C)",
      "init": false,
      "cells": [
       "-I_C",
       "",
       "-I_C"
      ]
     }
    ]
   },
   {
    "title": "Table 3",
    "x": 979.5,
    "y": 535.1,
    "cols": [
     {
      "name": "I_D",
      "cls": "asset"
     },
     {
      "name": "D",
      "cls": "liability"
     },
     {
      "name": "I_NW",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "20",
       "10",
       "10"
      ]
     },
     {
      "label": "Lending",
      "init": false,
      "cells": [
       "Lend",
       "Lend",
       ""
      ]
     },
     {
      "label": "Debt Repayment",
      "init": false,
      "cells": [
       "-Repay",
       "-Repay",
       ""
      ]
     },
     {
      "label": "Interest Payments",
      "init": false,
      "cells": [
       "-int",
       "",
       "-int"
      ]
     },
     {
      "label": "Hire workers (I)",
      "init": false,
      "cells": [
       "-W_I",
       "",
       "-W_I"
      ]
     },
     {
      "label": "Purchases (I)",
      "init": false,
      "cells": [
       "-C_I",
       "",
       "-C_I"
      ]
     },
     {
      "label": "Bankers Investment",
      "init": false,
      "cells": [
       "I_B",
       "",
       "I_B"
      ]
     },
     {
      "label": "Purchases (C)",
      "init": false,
      "cells": [
       "I_C",
       "",
       "I_C"
      ]
     }
    ]
   },
   {
    "title": "Table 4",
    "x": 1384.5,
    "y": 535.1,
    "cols": [
     {
      "name": "W_D",
      "cls": "asset"
     },
     {
      "name": "W_NW",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "15",
       "15"
      ]
     },
     {
      "label": "Hire workers (C)",
      "init": false,
      "cells": [
       "W_C",
       "W_C"
      ]
     },
     {
      "label": "Hire workers (I)",
      "init": false,
      "cells": [
       "W_I",
       "W_I"
      ]
     },
     {
      "label": "Workers Consumption",
      "init": false,
      "cells": [
       "-C_W",
       "-C_W"
      ]
     }
    ]
   }
  ],
  "plots": [
   {
    "title": "Money and Bank Accounts",
    "x": 2526,
    "y": 304.4,
    "series": [
     "C_D",
     "I_D",
     "W_D",
     "B_E"
    ]
   },
   {
    "title": "Incomes",
    "x": 2743.5,
    "y": 680.9,
    "series": [
     "W",
     "Pi_C",
     "Pi_I",
     "Fee"
    ]
   },
   {
    "title": "GDP",
    "x": 2587.5,
    "y": 1061.6,
    "series": [
     "Y"
    ]
   },
   {
    "title": "Velocity of Money",
    "x": 1149,
    "y": 1292.6,
    "series": [
     "V"
    ]
   },
   {
    "title": "D and Money Stock",
    "x": 1156.5,
    "y": 902.6,
    "series": [
     "D",
     "M"
    ]
   },
   {
    "title": "Debt to GDP Ratio",
    "x": 2571,
    "y": 1420.1,
    "series": [
     "d_r"
    ]
   }
  ],
  "lookup": {},
  "sim": {
   "t0": 0,
   "tmax": 100,
   "dt": 0.01,
   "method": "adaptive"
  },
  "groups": {}
 },
 "MinskyNonLinear": {
  "title": "Minsky, nonlinear",
  "notes": "Example from the Minsky project (GPL-3.0).",
  "vars": {
   "Y": {
    "x": 439.8,
    "y": 8.3,
    "kind": "flow",
    "expr": "K/v"
   },
   "a": {
    "x": 426.3,
    "y": 74.3,
    "kind": "stock",
    "expr": "a*alpha",
    "init": "1"
   },
   "alpha": {
    "x": 289.8,
    "y": 129.8,
    "kind": "param",
    "init": "0.025",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "L": {
    "x": 626,
    "y": 52.1,
    "kind": "flow",
    "expr": "Y/a"
   },
   "N": {
    "x": 555.3,
    "y": 201.8,
    "kind": "stock",
    "expr": "N*beta",
    "init": "105"
   },
   "beta": {
    "x": 366.4,
    "y": 242.3,
    "kind": "param",
    "init": "0.02",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "v": {
    "x": 210.7,
    "y": 52.5,
    "kind": "param",
    "init": "3",
    "min": -1,
    "max": 3,
    "step": 0.1
   },
   "pi_s": {
    "x": 945.5,
    "y": 841.9,
    "kind": "flow",
    "expr": "Pi/Y"
   },
   "W": {
    "x": 1442,
    "y": 143.5,
    "kind": "flow",
    "expr": "w_r*L"
   },
   "Pi": {
    "x": 1325.9,
    "y": 943.3,
    "kind": "flow",
    "expr": "Y - (W + Int)"
   },
   "K": {
    "x": 197.2,
    "y": 3,
    "kind": "stock",
    "expr": "I_n",
    "init": "300"
   },
   "lambda": {
    "x": 880.3,
    "y": 109.7,
    "g": "g632",
    "kind": "flow",
    "expr": "L/N"
   },
   "w_r": {
    "x": 1287.3,
    "y": 114.5,
    "kind": "stock",
    "expr": "w_fn*w_r",
    "init": "0.9"
   },
   "w_s": {
    "x": 1526.1,
    "y": 190.8,
    "kind": "flow",
    "expr": "W/Y"
   },
   "Debt": {
    "x": 262.6,
    "y": 923.4,
    "kind": "stock",
    "expr": "I_g - Pi",
    "init": "25"
   },
   "r": {
    "x": 253.6,
    "y": 1015.8,
    "kind": "param",
    "init": "0.05",
    "min": 0,
    "max": 0.1,
    "step": 0.001
   },
   "Int": {
    "x": 523.5,
    "y": 1010.3,
    "kind": "flow",
    "expr": "Debt*r"
   },
   "d_r": {
    "x": 1587.6,
    "y": 546,
    "kind": "flow",
    "expr": "Debt/Y"
   },
   "delta": {
    "x": 236.5,
    "y": 211.5,
    "kind": "param",
    "init": "0.05",
    "min": 0,
    "max": 0.1,
    "step": 0.01
   },
   "Dep_n": {
    "x": 110.5,
    "y": 162,
    "kind": "flow",
    "expr": "K*delta"
   },
   "Linear": {
    "x": 1220.5,
    "y": 46.5,
    "kind": "param",
    "init": "0",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "v0": {
    "x": 778.3,
    "y": 102.4,
    "kind": "param",
    "init": "0",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "Stable": {
    "x": 1459,
    "y": 58.5,
    "kind": "param",
    "init": "1.3",
    "min": 0,
    "max": 10,
    "step": 5
   },
   "I_n": {
    "x": 113.6,
    "y": 25.5,
    "kind": "flow",
    "expr": "I_g - Dep_n"
   },
   "I_g": {
    "x": 13,
    "y": 447,
    "kind": "flow",
    "expr": "Y*I_fn"
   },
   "g_r": {
    "x": 1456.7,
    "y": 1335,
    "kind": "flow",
    "expr": "ddt(Y)/Y"
   },
   "I_fn": {
    "x": 773.9,
    "y": 970.5,
    "g": "g631",
    "kind": "flow",
    "expr": "(1 - Linear)*(E/(F - G*pi_r)^2 - H) + pi_S*(pi_r - pi_E)*Linear"
   },
   "pi_r": {
    "x": 863.9,
    "y": 970.5,
    "g": "g631",
    "kind": "flow",
    "expr": "Pi/K"
   },
   "H": {
    "x": 597.7,
    "y": 977.4,
    "g": "g631",
    "kind": "param",
    "init": "0.065",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "E": {
    "x": 660.5,
    "y": 888.7,
    "g": "g631",
    "kind": "param",
    "init": "0.0175",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "F": {
    "x": 829.7,
    "y": 931.1,
    "g": "g631",
    "kind": "param",
    "init": "0.53",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "G": {
    "x": 895.8,
    "y": 945.4,
    "g": "g631",
    "kind": "param",
    "init": "6",
    "min": -1,
    "max": 6,
    "step": 0.1
   },
   "pi_E": {
    "x": 1274.5,
    "y": 1163,
    "g": "g631",
    "kind": "param",
    "init": "0.03",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "pi_S": {
    "x": 1086.1,
    "y": 1102.1,
    "g": "g631",
    "kind": "param",
    "init": "10",
    "min": -1,
    "max": 10,
    "step": 1
   },
   "A": {
    "x": 930.1,
    "y": 66.5,
    "g": "g632",
    "kind": "param",
    "init": "0.0000641",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "B": {
    "x": 821.3,
    "y": 104.4,
    "g": "g632",
    "kind": "param",
    "init": "1",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "C": {
    "x": 774.7,
    "y": 117.4,
    "g": "g632",
    "kind": "param",
    "init": "1",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "D": {
    "x": 984.8,
    "y": 146.1,
    "g": "g632",
    "kind": "param",
    "init": "0.0400641",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "w_fn": {
    "x": 937.3,
    "y": 109.7,
    "g": "g632",
    "kind": "flow",
    "expr": "(1 - Linear)*(A/(B - C*lambda)^2 - D) + (lambda - lambda_E)*lambda_S*Linear"
   },
   "lambda_E": {
    "x": 510.7,
    "y": 215,
    "g": "g632",
    "kind": "param",
    "init": "0.95",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "lambda_S": {
    "x": 510.7,
    "y": 392.5,
    "g": "g632",
    "kind": "param",
    "init": "10",
    "min": -1,
    "max": 10,
    "step": 1
   }
  },
  "tables": [],
  "plots": [
   {
    "title": "Employment Rate",
    "x": 842.3,
    "y": 506.8,
    "series": [
     "lambda"
    ]
   },
   {
    "title": "Employment vs Wages Share",
    "x": 2155.8,
    "y": 312.9,
    "series": [
     "lambda"
    ],
    "xvar": "w_s"
   },
   {
    "title": "Debt to GDP Ratio",
    "x": 2118.1,
    "y": 907.5,
    "series": [
     "d_r"
    ]
   },
   {
    "title": "Income Shares",
    "x": 635.8,
    "y": 1251.3,
    "series": [
     "w_s",
     "pi_s"
    ]
   },
   {
    "title": "Growth Rate",
    "x": 2073.1,
    "y": 1357.5,
    "series": [
     "g_r"
    ]
   }
  ],
  "lookup": {},
  "sim": {
   "t0": 0,
   "tmax": 100,
   "dt": 0.002,
   "method": "adaptive"
  },
  "groups": {
   "g631": {
    "title": "Group",
    "x": 802.4385,
    "y": 970.491
   },
   "g632": {
    "title": "Group",
    "x": 908.796,
    "y": 109.65495000000001
   }
  }
 },
 "MinskyPricesFinal": {
  "title": "Monetary Minsky with prices",
  "notes": "Example from the Minsky project (GPL-3.0).",
  "vars": {
   "Invest": {
    "x": 862.5,
    "y": 910.3,
    "kind": "flow",
    "expr": "I_fn*Y"
   },
   "IntL": {
    "x": 151.5,
    "y": 23.8,
    "kind": "flow",
    "expr": "r_L*LF"
   },
   "IntDF": {
    "x": 150,
    "y": 98.8,
    "kind": "flow",
    "expr": "r_D*DF"
   },
   "Wages": {
    "x": 1668.4,
    "y": 408.7,
    "kind": "flow",
    "expr": "W*L"
   },
   "ConsB": {
    "x": 142.5,
    "y": 235.5,
    "kind": "flow",
    "expr": "EB/tau_CB"
   },
   "ConsW": {
    "x": 145.5,
    "y": 301.5,
    "kind": "flow",
    "expr": "DW/tau_CW"
   },
   "Repay": {
    "x": 1558.1,
    "y": 40.1,
    "kind": "flow",
    "expr": "LF/tau_R"
   },
   "a": {
    "x": 517.5,
    "y": 475.6,
    "kind": "stock",
    "expr": "alpha*a",
    "init": "1"
   },
   "Y_R": {
    "x": 505.9,
    "y": 423.7,
    "kind": "flow",
    "expr": "K_R/v"
   },
   "L": {
    "x": 630.4,
    "y": 440.2,
    "kind": "flow",
    "expr": "Y_R/a"
   },
   "N": {
    "x": 592.9,
    "y": 530.2,
    "kind": "stock",
    "expr": "beta*N",
    "init": "120"
   },
   "W": {
    "x": 1503.4,
    "y": 389.2,
    "kind": "stock",
    "expr": "W*(W_fn + inf_r + lambda_w*dlambda)",
    "init": "1"
   },
   "IntDW": {
    "x": 150,
    "y": 168,
    "kind": "flow",
    "expr": "r_D*DW"
   },
   "Y": {
    "x": 627,
    "y": 373.3,
    "kind": "flow",
    "expr": "P*Y_R"
   },
   "Pi": {
    "x": 1819.9,
    "y": 389.2,
    "kind": "flow",
    "expr": "Y + IntDF - (Wages + IntL)"
   },
   "K_R": {
    "x": 280.9,
    "y": 393.7,
    "kind": "stock",
    "expr": "I_R - K_R*delta",
    "init": "300"
   },
   "K": {
    "x": 451.5,
    "y": 350.8,
    "kind": "flow",
    "expr": "P_K*K_R"
   },
   "P_K": {
    "x": 453,
    "y": 895.3,
    "kind": "flow",
    "expr": "P"
   },
   "I_R": {
    "x": 721.5,
    "y": 940.3,
    "kind": "flow",
    "expr": "Invest/P_K"
   },
   "lambda": {
    "x": 788,
    "y": 386.6,
    "g": "g814",
    "kind": "flow",
    "expr": "L/N"
   },
   "P": {
    "x": 349.5,
    "y": 892.3,
    "kind": "stock",
    "expr": "1/(-tau_P)*(P - W/(a*v1_s))",
    "init": "1"
   },
   "pi_r": {
    "x": 1526.5,
    "y": 916.1,
    "g": "g815",
    "kind": "flow",
    "expr": "Pi/K"
   },
   "omega": {
    "x": 1812,
    "y": 296.8,
    "kind": "flow",
    "expr": "Wages/Y"
   },
   "inf_r": {
    "x": 379.1,
    "y": 949.1,
    "kind": "flow",
    "expr": "1/(-tau_P)*(P - W/(a*v1_s))/P"
   },
   "d_r": {
    "x": 778.1,
    "y": 118.1,
    "kind": "flow",
    "expr": "LF/Y"
   },
   "dlambda": {
    "x": 1210.1,
    "y": 491.6,
    "kind": "flow",
    "expr": "I_fn/v - (alpha + beta + delta)"
   },
   "I_fn": {
    "x": 1275.5,
    "y": 916.1,
    "g": "g815",
    "kind": "flow",
    "expr": "(y_i - m_i)*exp((pi_r - x_i)*(s_i/(y_i - m_i))) + m_i"
   },
   "alpha": {
    "x": 393,
    "y": 468.1,
    "kind": "param",
    "init": "0.02",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "beta": {
    "x": 456.4,
    "y": 534.7,
    "kind": "param",
    "init": "0.015",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "r_L": {
    "x": 21.7,
    "y": 10.1,
    "kind": "param",
    "init": "0.05",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "r_D": {
    "x": 33,
    "y": 94.3,
    "kind": "param",
    "init": "0.01",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "tau_CB": {
    "x": 8.2,
    "y": 263.6,
    "kind": "param",
    "init": "1",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "tau_CW": {
    "x": 12.7,
    "y": 344.6,
    "kind": "param",
    "init": "0.02",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "v": {
    "x": 313.9,
    "y": 425.2,
    "kind": "param",
    "init": "3",
    "min": -1,
    "max": 3,
    "step": 0.1
   },
   "delta": {
    "x": 259.6,
    "y": 553.3,
    "kind": "param",
    "init": "0.02",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "tau_P": {
    "x": 48,
    "y": 833.8,
    "kind": "param",
    "init": "1",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "v1_s": {
    "x": 33,
    "y": 1070.8,
    "kind": "param",
    "init": "0.7",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "lambda_w": {
    "x": 1205.6,
    "y": 466.1,
    "kind": "param",
    "init": "0.01",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "y_w": {
    "x": 747.3,
    "y": 412.5,
    "g": "g814",
    "kind": "param",
    "init": "0",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "m_w": {
    "x": 743.8,
    "y": 479.4,
    "g": "g814",
    "kind": "param",
    "init": "-0.04",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "s_w": {
    "x": 844,
    "y": 416.6,
    "g": "g814",
    "kind": "param",
    "init": "2",
    "min": -1,
    "max": 2,
    "step": 0.1
   },
   "x_w": {
    "x": 844.9,
    "y": 371.1,
    "g": "g814",
    "kind": "param",
    "init": "0.96",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "W_fn": {
    "x": 1035.3,
    "y": 386.6,
    "g": "g814",
    "kind": "flow",
    "expr": "(y_w - m_w)*exp((lambda - x_w)*(s_w/(y_w - m_w))) + m_w"
   },
   "y_i": {
    "x": 1656.7,
    "y": 918,
    "g": "g815",
    "kind": "param",
    "init": "0.05",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "m_i": {
    "x": 1634.2,
    "y": 1003.5,
    "g": "g815",
    "kind": "param",
    "init": "0",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "s_i": {
    "x": 1541.2,
    "y": 903,
    "g": "g815",
    "kind": "param",
    "init": "2",
    "min": -1,
    "max": 2,
    "step": 0.1
   },
   "x_i": {
    "x": 1577.2,
    "y": 870,
    "g": "g815",
    "kind": "param",
    "init": "0.05",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "y_r": {
    "x": 1122.7,
    "y": 148.7,
    "g": "g816",
    "kind": "param",
    "init": "10",
    "min": -1,
    "max": 10,
    "step": 0.1
   },
   "m_r": {
    "x": 1039.5,
    "y": 184.2,
    "g": "g816",
    "kind": "param",
    "init": "3",
    "min": -1,
    "max": 3,
    "step": 0.1
   },
   "s_r": {
    "x": 1283.6,
    "y": 122.5,
    "g": "g816",
    "kind": "param",
    "init": "100",
    "min": -1,
    "max": 100,
    "step": 0.1
   },
   "x_r": {
    "x": 1301.6,
    "y": 59.5,
    "g": "g816",
    "kind": "param",
    "init": "0.03",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "tau_R": {
    "x": 1438.4,
    "y": 69.5,
    "g": "g816",
    "kind": "flow",
    "expr": "(y_r - m_r)*exp((pi_r - x_r)*(s_r/(y_r - m_r))) + m_r"
   }
  },
  "tables": [
   {
    "title": "Table 1",
    "x": 392.2,
    "y": 116.6,
    "cols": [
     {
      "name": "LF",
      "cls": "asset"
     },
     {
      "name": "DF",
      "cls": "liability"
     },
     {
      "name": "DW",
      "cls": "liability"
     },
     {
      "name": "EB",
      "cls": "equity"
     }
    ],
    "rows": [
     {
      "label": "Initial Conditions",
      "init": true,
      "cells": [
       "0",
       "0",
       "0",
       "0"
      ]
     },
     {
      "label": "Lend for Investment",
      "init": false,
      "cells": [
       "Invest",
       "Invest",
       "",
       ""
      ]
     },
     {
      "label": "Service Debt",
      "init": false,
      "cells": [
       "",
       "-IntL",
       "",
       "IntL"
      ]
     },
     {
      "label": "Deposit Interest",
      "init": false,
      "cells": [
       "",
       "IntDF",
       "",
       "-IntDF"
      ]
     },
     {
      "label": "Deposit Interest",
      "init": false,
      "cells": [
       "",
       "",
       "IntDW",
       "-IntDW"
      ]
     },
     {
      "label": "Hire Workers",
      "init": false,
      "cells": [
       "",
       "-Wages",
       "Wages",
       ""
      ]
     },
     {
      "label": "Consumption",
      "init": false,
      "cells": [
       "",
       "ConsB",
       "",
       "-ConsB"
      ]
     },
     {
      "label": "Consumption",
      "init": false,
      "cells": [
       "",
       "ConsW",
       "-ConsW",
       ""
      ]
     },
     {
      "label": "Repay Debt",
      "init": false,
      "cells": [
       "-Repay",
       "-Repay",
       "",
       ""
      ]
     }
    ]
   }
  ],
  "plots": [
   {
    "title": "",
    "x": 1198.1,
    "y": 740.6,
    "series": [
     "lambda",
     "omega"
    ]
   },
   {
    "title": "",
    "x": 766.5,
    "y": 670.3,
    "series": [
     "pi_r",
     "inf_r"
    ]
   },
   {
    "title": "",
    "x": 1390.4,
    "y": 1087.4,
    "series": [
     "I_fn"
    ]
   },
   {
    "title": "",
    "x": 1507.5,
    "y": 622.3,
    "series": [
     "lambda"
    ],
    "xvar": "omega"
   },
   {
    "title": "",
    "x": 944.6,
    "y": 188.6,
    "series": [
     "d_r"
    ]
   },
   {
    "title": "",
    "x": 623.6,
    "y": 1069.1,
    "series": [
     "inf_r"
    ],
    "xvar": "lambda"
   }
  ],
  "lookup": {},
  "sim": {
   "t0": 0,
   "tmax": 100,
   "dt": 0.1,
   "method": "adaptive"
  },
  "groups": {
   "g814": {
    "title": "Group",
    "x": 919.1085,
    "y": 386.64
   },
   "g815": {
    "title": "Group",
    "x": 1400.6085,
    "y": 916.14
   },
   "g816": {
    "title": "Group",
    "x": 1314.75,
    "y": 69.5115
   }
  }
 },
 "PredatorPrey": {
  "title": "Predator and prey",
  "notes": "Example from the Minsky project (GPL-3.0).",
  "vars": {
   "Predator_Birth_Rate": {
    "x": 190.9,
    "y": 31.4,
    "kind": "flow",
    "expr": "Prey*v001"
   },
   "Predator": {
    "x": 429.5,
    "y": 420.8,
    "kind": "stock",
    "expr": "Predator_Births - Predator_Deaths",
    "init": "111.9"
   },
   "Prey": {
    "x": 398,
    "y": 605.3,
    "kind": "stock",
    "expr": "Prey_Births - Prey_Deaths",
    "init": "164.2"
   },
   "Predator_Death_Rate": {
    "x": 63.5,
    "y": 209.3,
    "kind": "param",
    "init": "0.12",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "Prey_Death_Rate": {
    "x": 902,
    "y": 35.3,
    "kind": "flow",
    "expr": "Predator*v0008"
   },
   "Prey_Birth_Rate": {
    "x": 716,
    "y": 270.8,
    "kind": "param",
    "init": "0.16",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "Predator_Deaths": {
    "x": 458,
    "y": 221.3,
    "kind": "flow",
    "expr": "Predator_Death_Rate*Predator"
   },
   "Prey_Deaths": {
    "x": 1122.5,
    "y": 53.3,
    "kind": "flow",
    "expr": "Prey_Death_Rate*Prey"
   },
   "Predator_Births": {
    "x": 470,
    "y": 59.3,
    "kind": "flow",
    "expr": "Predator_Birth_Rate*Predator"
   },
   "Prey_Births": {
    "x": 1103,
    "y": 198.8,
    "kind": "flow",
    "expr": "Prey*Prey_Birth_Rate"
   },
   "v001": {
    "x": 4.1,
    "y": 64.1,
    "kind": "param",
    "init": "0.001",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "v0008": {
    "x": 665,
    "y": 83.3,
    "kind": "param",
    "init": "0.0008",
    "min": -1,
    "max": 1,
    "step": 0.1
   }
  },
  "tables": [],
  "plots": [
   {
    "title": "",
    "x": 683,
    "y": 527.3,
    "series": [
     "Predator",
     "Prey"
    ]
   }
  ],
  "lookup": {},
  "sim": {
   "t0": 0,
   "tmax": 50,
   "dt": 0.1,
   "method": "adaptive"
  },
  "groups": {}
 },
 "Solow": {
  "title": "Solow growth",
  "notes": "Example from the Minsky project (GPL-3.0).",
  "vars": {
   "O_t_Output_at_time_t": {
    "x": 400.5,
    "y": 221,
    "kind": "flow",
    "expr": "L_t_Labor_at_time_t^(v1 - Beta)*K_t_Capital_at_time_t^Beta*A_t_Technology_at_time_t"
   },
   "I_t_Investment_at_time_t": {
    "x": 735,
    "y": 434,
    "kind": "flow",
    "expr": "O_t_Output_at_time_t*s_Savings_Rate"
   },
   "L_t_Labor_at_time_t": {
    "x": 0,
    "y": 0,
    "kind": "param",
    "init": "100",
    "min": -1,
    "max": 100,
    "step": 0.1
   },
   "K_t_Capital_at_time_t": {
    "x": 1062.8,
    "y": 277.1,
    "kind": "stock",
    "expr": "(-d_Depreciation_Rate)*K_t_Capital_at_time_t + I_t_Investment_at_time_t",
    "init": "4"
   },
   "A_t_Technology_at_time_t": {
    "x": 21.8,
    "y": 345.5,
    "kind": "param",
    "init": "2",
    "min": -1,
    "max": 2,
    "step": 0.1
   },
   "s_Savings_Rate": {
    "x": 337.5,
    "y": 410,
    "kind": "param",
    "init": "0.3",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "d_Depreciation_Rate": {
    "x": 401.5,
    "y": 39.8,
    "kind": "param",
    "init": "0.25",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "Beta": {
    "x": 53.3,
    "y": 248,
    "kind": "param",
    "init": "0.5",
    "min": -1,
    "max": 1,
    "step": 0.1
   },
   "v1": {
    "x": 33.8,
    "y": 51.5,
    "kind": "param",
    "init": "1",
    "min": -1,
    "max": 1,
    "step": 0.1
   }
  },
  "tables": [],
  "plots": [
   {
    "title": "",
    "x": 1325.3,
    "y": 305,
    "series": [
     "K_t_Capital_at_time_t"
    ]
   },
   {
    "title": "",
    "x": 684.8,
    "y": 251,
    "series": [
     "O_t_Output_at_time_t"
    ]
   }
  ],
  "lookup": {},
  "sim": {
   "t0": 0,
   "tmax": 100,
   "dt": 0.1,
   "method": "adaptive"
  },
  "groups": {}
 }
};
