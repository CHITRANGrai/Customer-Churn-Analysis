# Customer Churn Analysis

Customer analytics and machine learning to explore churn patterns and compare Logistic Regression with Random Forest on a reproducible synthetic telecom-style dataset.

## Stack
Python, pandas, NumPy, Matplotlib, scikit-learn, SQL.

## Run
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python src/analysis.py
```

## Outputs
Synthetic customer records, churn-by-contract summary, model metrics, and charts in `outputs/`.

## Questions explored
- What proportion of customers churn?
- How do contract types, tenure, and support availability relate to churn?
- How do classification models perform on held-out data?

## Evaluation
The script reports ROC-AUC and classification metrics. Accuracy alone can be misleading when classes are imbalanced.

## Data note
All records are fictional. Model scores are illustrative and are not a real-world benchmark or a guarantee of retention outcomes.