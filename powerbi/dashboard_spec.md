# Power BI dashboard specification

Import data/processed/analysis_dataset.csv after running the notebook.

## Page 1 — Executive overview
KPI cards: churn rate, retention rate, tenure cohorts and support contacts. Add a monthly trend line, segment contribution bar chart, date slicer and segment slicer.

## Page 2 — Segment analysis
Compare subscription customers segments using ranked bars, a detail table, drill-through and tooltips with KPI definitions.

## Page 3 — Drivers and detail
Add distributions of numeric measures, cohort/category comparisons and an insights panel with assumptions.

## Example measures
- Total Records = COUNTROWS('Data')
- Distinct Records = DISTINCTCOUNT('Data'[record_id])
- Total Value = SUM('Data'[total])
- Average Value = AVERAGE('Data'[total])

Reconcile totals against Python and SQL. Clearly label the sample as synthetic. Save the finished report as a PBIX in Power BI Desktop.
