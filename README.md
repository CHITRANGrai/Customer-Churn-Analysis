# Customer Churn & Retention Analysis

Portfolio project using Python, SQL and Power BI.

## Files
- `data/subscription_customers.csv` — 650-row synthetic dataset
- `notebooks/02_domain_analysis.ipynb` — domain-specific data quality checks, KPI analysis and visualizations
- `sql/domain_analysis.sql` — domain-specific SQL examples
- `powerbi/domain_dashboard_spec.md` — report pages and DAX measure suggestions
- `docs/domain_recommendations.md` — business hypotheses and responsible-use notes

## Key metrics
Customer count, churn rate, retention rate, contract mix and churn by tenure.

## Run the notebook
From the repository root:
```bash
pip install -r requirements.txt
cd notebooks
jupyter lab
```
Open `02_domain_analysis.ipynb` and run all cells. The notebook reads the dataset from `../data/` and exports cleaned tables to `../data/processed/`.

## Data notice
Synthetic demonstration data only. It does not represent real people, customers, employees, transactions or patients. Results are illustrative and must not be presented as real-world findings.

## Business interpretation
Investigate segments with elevated churn and validate patterns over time. Examine support friction and product engagement. Test retention changes with controlled experiments. Predictive scores require calibration and fairness checks.

## Power BI
Follow `powerbi/domain_dashboard_spec.md`, reconcile measures against Python and SQL, and save a native PBIX file using Power BI Desktop. PBIX files are not generated automatically here.

## Agent

`agent/graph.py` classifies a question, retrieves one recorded finding, and asks a hosted chat model to quote it. A question that asks for a cause is handed off. The findings stay the ones calculated from `data/subscription_customers.csv`: 19.2% churn, monthly 25.6%, annual 15.8%, two-year 17.0%, average tenure 36.1 months.

```bash
pip install -r requirements-agent.txt
python -m agent.run
```

## Author
Chitrang

## Measured findings (synthetic dataset)

The notebooks were executed successfully against the included synthetic dataset (650 subscription-customer records). Figures below are calculated from the committed CSV and are for portfolio demonstration only.

- **Customers in sample:** 650.
- **Customers marked as churned:** 125.
- **Overall churn rate:** 19.2%.
- **Monthly contract churn:** 25.6% (51 of 199 customers).
- **Annual contract churn:** 15.8% (35 of 222 customers).
- **Two-year contract churn:** 17.0% (39 of 229 customers).
- **Average tenure:** 36.1 months.

**Interpretation:** Monthly-contract customers have the highest observed churn rate in this sample. Contract type is an association in synthetic data, not proof of causation; validate with real customer and service context before acting.

> Data is synthetic. Model outputs are educational and are not a production churn prediction system.

## Power BI report status

The report layout and DAX measures are specified in [powerbi/domain_dashboard_spec.md](powerbi/domain_dashboard_spec.md). A genuine Power BI Desktop report (.pbix) and screenshots have not yet been added.
