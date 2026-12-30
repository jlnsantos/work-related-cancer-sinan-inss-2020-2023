# Work-related cancer surveillance and accident-related social security disability benefits across Brazilian states, 2020–2023

Code and aggregated outputs supporting the manuscript of the same title. The repository is shared through an anonymized link during peer review.

## Contents

| Path | What it is |
|---|---|
| `code/01_inss_state_panel_2020_2024.ipynb` | Builds the state × year × sex panel of INSS cancer-related benefit awards (ICD-10 C00–C97, age 18–64, species 31, 32, 87, 91 and 92) from the monthly award files of the INSS open data portal, with IBGE population and Oncology Panel case volume. Its output is the archive in `inputs/`. |
| `inputs/resultados_revisao_pareceres_2020_2024.zip` | Aggregated output of notebook 01 (no individual records). The analysis reads `painel_principal.csv` from it and verifies the archive checksum. |
| `code/02_sinan_inss_state_comparison_2020_2023.ipynb` | Main pipeline of the manuscript. Downloads SINAN work-related cancer notifications (CANC) for 2020–2023 with PySUS, applies the eligibility flow, builds the state × year × sex panel with INSS accident-related awards (species 91 and 92), and runs every analysis reported in the manuscript, followed by a final consistency audit. |
| `code/03_small_count_sensitivity.js` | Post hoc small-count analyses (global empirical Bayes smoothing; restriction to units with at least five SINAN notifications), computed from `outputs/08_por_uf.csv`. |
| `code/04_revision_sensitivity.py` | Post hoc sensitivity analyses and bootstrap CIs of table 3 (exclusion of the three states with most notifications, accident-related share of cancer benefits, sex and period, workforce denominators) and the additional robustness checks (lag, sex standardisation, adjustment for insurance coverage), computed from outputs 04, 08, 30 and 37. |
| `code/05_workforce_denominators.py` | Builds `outputs/37_denominators_uf_year.csv` (employed people, social security contributors and employees by state and year) from the public IBGE and AEPS tables listed in the script. |
| `code/06_leave_one_out_ranges.js` | Recalculates every state-level rank coefficient and its range when one state is left out at a time, computed from outputs 04, 08, 30 and 37. |
| `code/07_additional_tables.js` | Additional state-level coefficients, states grouped by number of notifications, and notifications expected from the population of each state. |
| `code/08_simulations.js` | Simulations of the coefficients expected from shared components and of the effect of small counts (10,000 simulations in each row, fixed seed), defined after the results were known. |
| `code/09_public_file_check.js` | Check on the public SINAN files downloaded again on 30 December 2026 (states without notifications, cancer sites, figures without Espírito Santo). Prints only aggregated counts and uses `code/lib_dbc.js` to read the DATASUS format. |
| `outputs/` | The 34 aggregated output tables of notebook 02 (`01_` to `34_`), the small-count results (`35_small_count_sensitivity.txt`), the additional sensitivity results (`36_revision_sensitivity.csv`), the workforce denominators (`37_denominators_uf_year.csv`), the additional robustness checks (`38_additional_robustness.csv`), the results of scripts 07 to 09 (`39_additional_tables.txt`, `40_simulations.txt`, `41_public_file_check.txt`), the methodological note of the final rerun, the runtime record, the reproducibility manifest and the SHA-256 checksum of each output (`SHA256SUMS.csv`). |
| `CHECKSUMS.sha256` | SHA-256 of every file in this repository. |

## Data sources

All sources are public. Individual-level records are not redistributed here.

- **SINAN**, work-related cancer notifications (CANC), 2020–2023, Ministry of Health, obtained through PySUS 2.11.2 from the DATASUS public FTP.
- **INSS**, monthly benefit award files, 2020–2024, INSS open data portal (`dadosabertos.inss.gov.br`).
- **IBGE**, population aged 18–64 by state, year and sex (SIDRA table 7358).
- **Oncology Panel** (DATASUS TabNet), cancer case volume by state, year and sex, used as the alternative denominator.
- **IBGE**, Continuous National Household Sample Survey, employed people aged 14 years or older by state and year (SIDRA table 4191), used as a post hoc denominator.
- **AEPS** (Ministry of Social Security), statistical yearbooks 2022, 2023 and 2024, monthly mean of contributors (table 32.1) and employees (table 33.2) by state, used as post hoc denominators.

## Reproducing the results

Notebooks 01 and 02 were run in Google Colab (Python 3.13.15, NumPy 2.1.3, pandas 2.2.3, SciPy 1.16.3; PySUS 2.11.2 in an isolated runtime). Run notebook 02 from top to bottom and upload the archive in `inputs/` when the INSS section asks for it; the checksum recorded in `outputs/RUNTIME.txt` must match. Scripts 03 and 06 to 09 need only Node.js, script 04 needs NumPy, pandas and SciPy, and script 05 needs pandas and the source files listed in its header:

```
node code/03_small_count_sensitivity.js
python code/04_revision_sensitivity.py outputs outputs/36_revision_sensitivity.csv   # also writes outputs/38_additional_robustness.csv
node code/06_leave_one_out_ranges.js outputs outputs/37_denominators_uf_year.csv
node code/07_additional_tables.js outputs
node code/08_simulations.js outputs
node code/09_public_file_check.js outputs <folder with CANCBR20.dbc to CANCBR23.dbc>
```

The article reports the coefficients descriptively. P values and bootstrap intervals produced at an earlier stage remain in the outputs and are not used in the article.

Notes on the notebooks.

- Code comments and printed messages are in Portuguese. Cells are kept in the order in which they were executed, including the environment-repair cells needed for PySUS in Colab; outputs and execution metadata were cleared.
- The bootstrap interval of the primary Spearman correlation is a nonparametric percentile interval: 10,000 resamples of the 27 federative units with replacement, 2.5th and 97.5th percentiles, seed 20260920.
- **SINAN retroactive revision.** The results come from the SINAN extraction of 20 September 2026 (1,753 notifications in the primary cohort; SHA-256 of the snapshot `3531c557fd2a25131521e79f33ef9e5cc1479ad57c29b1e1611b80fa57db87f0`). A new extraction on 28 September 2026 returned two fewer eligible records, both in 2023 (1,751). A rerun today may therefore differ slightly from the published counts.

## License

Code (`code/`): MIT License. Aggregated outputs and documentation: CC BY 4.0. See `LICENSE.md`. Source datasets remain subject to the terms of use of each provider.
