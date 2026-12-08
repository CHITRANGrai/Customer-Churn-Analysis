-- Customer Churn & Retention Analytics | PostgreSQL
-- Source table: customers; columns documented in README.

SELECT COUNT(*) AS customers,SUM(churn) AS churned,AVG(churn::numeric) AS churn_rate,1-AVG(churn::numeric) AS retention_rate FROM customers;

SELECT contract_type,COUNT(*) AS customers,AVG(churn::numeric) AS churn_rate FROM customers GROUP BY contract_type ORDER BY churn_rate DESC;

SELECT CASE WHEN tenure_months<6 THEN '0-5' WHEN tenure_months<12 THEN '6-11' WHEN tenure_months<24 THEN '12-23' ELSE '24+' END AS tenure_band,COUNT(*) AS customers,AVG(churn::numeric) AS churn_rate FROM customers GROUP BY 1 ORDER BY 1;

SELECT support_tickets,COUNT(*) AS customers,AVG(churn::numeric) AS churn_rate FROM customers GROUP BY support_tickets ORDER BY support_tickets;
