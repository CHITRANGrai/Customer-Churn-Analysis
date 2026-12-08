-- Expected table: customers
SELECT COUNT(*) AS customers, SUM(CASE WHEN churn=1 THEN 1 ELSE 0 END) AS churned,
       ROUND(100.0*AVG(CASE WHEN churn=1 THEN 1.0 ELSE 0.0 END),2) AS churn_rate_pct
FROM customers;

SELECT contract, COUNT(*) AS customers,
       ROUND(100.0*AVG(CASE WHEN churn=1 THEN 1.0 ELSE 0.0 END),2) AS churn_rate_pct
FROM customers GROUP BY contract ORDER BY churn_rate_pct DESC;

SELECT CASE WHEN tenure_months<12 THEN '0-11 months' WHEN tenure_months<36 THEN '12-35 months'
            WHEN tenure_months<60 THEN '36-59 months' ELSE '60+ months' END AS tenure_band,
       COUNT(*) AS customers, AVG(CASE WHEN churn=1 THEN 1.0 ELSE 0.0 END) AS churn_rate
FROM customers GROUP BY 1 ORDER BY 1;

SELECT tech_support, COUNT(*) AS customers,
       AVG(CASE WHEN churn=1 THEN 1.0 ELSE 0.0 END) AS churn_rate
FROM customers GROUP BY tech_support ORDER BY churn_rate DESC;