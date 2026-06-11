# Counterbalance

Counterbalance is the open-source artifact for an IEEE VIS research project on
supporting differentially private visualization decisions. The repository has
two main parts:

- `DP-Declaration-Editor/`: a static frontend interface for exploring and
  editing differential privacy declarations.
- `DecisionTree/`: Python scripts used to generate, train, and evaluate the
  decision-tree data used by the interface.

This release repository is intentionally compact. Large experiment outputs,
bulk generated JSON/CSV files, images, and ZIP archives are not committed to
Git. The frontend keeps a small demo data set under
`DP-Declaration-Editor/app/data/dt_data/`.

## Run the Frontend

The frontend is a static app. From the repository root:

```powershell
cd DP-Declaration-Editor
py -3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/index_v2_original.html
```

## Run the Decision-Tree Pipeline

The Python scripts require Python 3.8 or newer.

Install Python dependencies:

```powershell
cd DecisionTree
py -3 -m pip install -r requirements.txt
```

The main experimental entry point is:

```powershell
py -3 "0-0. main.py"
```

The pipeline is organized as numbered scripts:

1. `1. data_generator.py` generates raw training and test data.
2. `2.1. DELPHI_data_preparation.py` prepares DELPHI-style training data.
3. `2.2. DELPHI.py` trains decision trees.
4. `2.3.finetune.py` fine-tunes generated trees.
5. `2.4. featureAnalysis.py` analyzes feature behavior.
6. `3. output_evaluation.py` and `3.1 new_evaluation.py` evaluate outputs.

The historical experiment data folders are intentionally omitted from this Git
release. If you need to reproduce the full experiment set, regenerate the data
with the scripts above or attach the full artifacts through GitHub Releases or
an external archival data link.

## Citation

If you use this artifact, cite the accompanying IEEE VIS paper and this
repository. A machine-readable citation stub is provided in `CITATION.cff`.

## License

Project code is released under the MIT License. Some code under
`DecisionTree/dpcomp_core/algorithm/thirdparty/` comes from external algorithm
implementations; see `NOTICE` and the local third-party README files for
attribution.
