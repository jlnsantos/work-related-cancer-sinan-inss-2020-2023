"""Post hoc sensitivity analyses added in the revision of December 2026.

Reads the aggregated outputs 04, 08 and 30 of the main pipeline and the workforce
denominators in 37 (see 05_workforce_denominators.py), and writes
36_revision_sensitivity.csv and, in the same folder, 38_additional_robustness.csv.
Requires numpy, pandas and scipy.

Usage: python 04_revision_sensitivity.py <outputs folder> <destination csv>
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

SEED, REPLICATES = 20260920, 10_000
CORE = ["ES", "MG", "PR"]


def fisher_ci(rho, n):
    """Approximate 95% CI for Spearman's rho (Fisher z, Bonett-Wright variance)."""
    half = stats.norm.ppf(0.975) * np.sqrt((1 + rho**2 / 2) / (n - 3))
    return np.tanh(np.arctanh(rho) - half), np.tanh(np.arctanh(rho) + half)


def bootstrap_ci(x, y):
    """Percentile 95% CI resampling states with replacement."""
    rng = np.random.default_rng(SEED)
    draws = []
    for idx in rng.integers(0, len(x), size=(REPLICATES, len(x))):
        a, b = x[idx], y[idx]
        if np.ptp(a) and np.ptp(b):
            draws.append(np.corrcoef(stats.rankdata(a), stats.rankdata(b))[0, 1])
    return np.percentile(draws, [2.5, 97.5])


def smooth(count, pop):
    """Global empirical Bayes rates (Marshall 1991)."""
    rate, mean = count / pop, count.sum() / pop.sum()
    between = max((pop * (rate - mean) ** 2).sum() / pop.sum() - mean / pop.mean(), 0)
    return mean + between / (between + mean / pop) * (rate - mean)


def row(name, x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    rho, p = stats.spearmanr(x, y)
    return dict(analysis=name, n_states=len(x), rho=rho, p=p,
                fisher_low=fisher_ci(rho, len(x))[0], fisher_high=fisher_ci(rho, len(x))[1],
                boot_low=bootstrap_ci(x, y)[0], boot_high=bootstrap_ci(x, y)[1])


def partial_rho(x, y, z):
    """Partial Spearman correlation of x and y given z."""
    a, b, c = (stats.rankdata(v) for v in (x, y, z))
    ab, ac, bc = (np.corrcoef(u, v)[0, 1] for u, v in ((a, b), (a, c), (b, c)))
    return (ab - ac * bc) / np.sqrt((1 - ac**2) * (1 - bc**2))


def partial_row(name, x, y, z):
    x, y, z = (np.asarray(v, float) for v in (x, y, z))
    rng = np.random.default_rng(SEED)
    draws = [partial_rho(x[i], y[i], z[i]) for i in rng.integers(0, len(x), size=(REPLICATES, len(x)))]
    low, high = np.nanpercentile(draws, [2.5, 97.5])
    return dict(analysis=name, n_states=len(x), rho=partial_rho(x, y, z), boot_low=low, boot_high=high)


def loo_range(x, y):
    """Range of rho when each state is excluded in turn."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    values = [stats.spearmanr(np.delete(x, k), np.delete(y, k))[0] for k in range(len(x))]
    return min(values), max(values)


def robustness(state, panel, work):
    """Second round of post hoc checks: timing, sex structure, insurance coverage, influence."""
    s, i, pop = state.notificacoes_sinan, state.acidentario, state.populacao
    cases, awards = state.casos_oncologicos, state.concessoes
    employed, insured = work.occupied_14plus, work.contributors_monthly_mean
    coverage, keep = insured / employed, ~state.uf.isin(CORE)
    year = panel.groupby(["uf", "ano"])[["notificacoes_sinan", "acidentario", "populacao"]].sum().unstack().loc[state.uf]
    rate = lambda col, years: year[col][years].sum(axis=1) / year["populacao"][years].sum(axis=1)
    sex = panel.groupby(["uf", "sexo"])[["notificacoes_sinan", "acidentario", "populacao"]].sum().unstack().loc[state.uf]
    weight = panel.groupby("sexo").populacao.sum() / panel.populacao.sum()
    standard = lambda col: sum(sex[col][k] / sex["populacao"][k] * weight[k] for k in weight.index)
    rows = [
        row("Awards lagged by one year (SINAN 2020-2022, INSS 2021-2023)",
            rate("notificacoes_sinan", [2020, 2021, 2022]), rate("acidentario", [2021, 2022, 2023])),
        row("Notifications lagged by one year (INSS 2020-2022, SINAN 2021-2023)",
            rate("notificacoes_sinan", [2021, 2022, 2023]), rate("acidentario", [2020, 2021, 2022])),
        row("Rates standardised by sex", standard("notificacoes_sinan"), standard("acidentario")),
        partial_row("Primary, adjusted for coverage", s / pop, i / pop, coverage),
        partial_row("Own denominators, adjusted for coverage", s / employed, i / insured, coverage),
        partial_row("Cancer case volume, adjusted for coverage", s / cases, i / cases, coverage),
        partial_row("Accident-related share, adjusted for coverage", s / pop, i / awards, coverage),
        row("Cancer case volume, excluding ES, MG and PR", (s / cases)[keep], (i / cases)[keep]),
        row("Accident-related share, excluding ES, MG and PR", (s / pop)[keep], (i / awards)[keep]),
        row("Notification rate and all cancer awards per population", s / pop, awards / pop),
        row("Notification rate and cancer cases per population", s / pop, cases / pop),
        row("Accident-related share and coverage", i / awards, coverage),
    ]
    out = pd.DataFrame(rows)
    out["loo_low"], out["loo_high"] = np.nan, np.nan
    for name, pair in (("Cancer case volume, excluding", ((s / cases)[keep], (i / cases)[keep])), ("Accident-related share, excluding", ((s / pop)[keep], (i / awards)[keep]))):
        out.loc[out.analysis.str.startswith(name), ["loo_low", "loo_high"]] = loo_range(*pair)
    return out.round(4)


def main(folder, destination):
    folder = Path(folder)
    state = pd.read_csv(folder / "08_por_uf.csv", encoding="utf-8-sig")
    panel = pd.read_csv(folder / "04_painel_integrado_uf_ano_sexo.csv", encoding="utf-8-sig")
    reduced = pd.read_csv(folder / "30_painel_uf_sem_c44_c73.csv", encoding="utf-8-sig")
    s, i, pop = state.notificacoes_sinan, state.acidentario, state.populacao
    rows = [
        row("Primary", s / pop, i / pop),
        row("Cancer case volume", s / state.casos_oncologicos, i / state.casos_oncologicos),
        row("Excluding C44/C73", reduced.sinan_sem_100k_pop, reduced.inss_sem_100k_pop),
        row("Empirical Bayes", smooth(s, pop), smooth(i, pop)),
        row("At least five notifications", (s / pop)[s >= 5], (i / pop)[s >= 5]),
        row("Excluding ES, MG and PR", (s / pop)[~state.uf.isin(CORE)], (i / pop)[~state.uf.isin(CORE)]),
        row("Accident-related share of cancer awards", s / pop, i / state.concessoes),
    ]
    for label, part in [("Women", panel[panel.sexo == "Feminino"]), ("Men", panel[panel.sexo == "Masculino"]),
                        ("2020-2021", panel[panel.ano <= 2021]), ("2022-2023", panel[panel.ano >= 2022])]:
        g = part.groupby("uf")[["notificacoes_sinan", "acidentario", "populacao"]].sum()
        rows.append(row(label, g.notificacoes_sinan / g.populacao, g.acidentario / g.populacao))
    work = pd.read_csv(folder / "37_denominators_uf_year.csv").groupby("uf").sum()
    work = work.loc[state.uf].reset_index(drop=True)
    employed, insured, employees = (work.occupied_14plus, work.contributors_monthly_mean,
                                    work.employees_monthly_mean)
    rows += [
        row("Employed people, both systems", s / employed, i / employed),
        row("Social security contributors, both systems", s / insured, i / insured),
        row("Employees, both systems", s / employees, i / employees),
        row("SINAN by employed people, INSS by contributors", s / employed, i / insured),
        row("SINAN by employed people, INSS by employees", s / employed, i / employees),
        row("SINAN population rate and contributors per employed person", s / pop, insured / employed),
        row("INSS population rate and contributors per employed person", i / pop, insured / employed),
    ]
    out = pd.DataFrame(rows).round(4)
    out.to_csv(destination, index=False)
    print(out.to_string())
    extra = robustness(state, panel, work)
    extra.to_csv(Path(destination).with_name("38_additional_robustness.csv"), index=False)
    print(extra.to_string())
    print("Employment status (published rho), Fisher CI", np.round(fisher_ci(0.1851946331679053, 27), 4))


if __name__ == "__main__":
    main(*sys.argv[1:3])
