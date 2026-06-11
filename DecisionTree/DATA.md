# DecisionTree Data Policy

This directory contains the code needed to generate and evaluate
decision-tree artifacts. The historical full experiment data is intentionally
not committed because it is too large for a readable source repository.

Omitted generated folders include:

- `raw_data/`
- `DELPHI_data/`
- `output/`
- `png/`
- bulk JSON files under `new_new_DT/`

For a compact demo of the final frontend data shape, see:

```text
../DP-Declaration-Editor/app/data/dt_data/
```

To reproduce larger experiments, regenerate the data with the numbered Python
scripts and publish large outputs as GitHub Release assets or through a
separate archival data link.
