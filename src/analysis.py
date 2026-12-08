from pathlib import Path
import numpy as np, pandas as pd
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, roc_auc_score

OUT=Path("outputs"); OUT.mkdir(exist_ok=True)
r=np.random.default_rng(73); n=1800
tenure=r.integers(1,73,n); charges=r.normal(68,22,n).clip(15,150).round(2)
contract=r.choice(["Month-to-month","One year","Two year"],n,p=[.55,.27,.18]); internet=r.choice(["Fiber","DSL","None"],n,p=[.52,.38,.10]); support=r.choice(["Yes","No"],n,p=[.42,.58])
z=-1.25+.035*(72-tenure)+.65*(contract=="Month-to-month")+.35*(internet=="Fiber")+.45*(support=="No")+.012*(charges-65)
churn=r.binomial(1,1/(1+np.exp(-z)))
df=pd.DataFrame({"customer_id":range(20001,20001+n),"tenure_months":tenure,"monthly_charges":charges,"contract":contract,"internet_service":internet,"tech_support":support,"churn":churn}); df.to_csv(OUT/"customers.csv",index=False)
summary=df.groupby("contract",as_index=False).agg(customers=("customer_id","count"),churn_rate=("churn","mean")); summary.churn_rate=(summary.churn_rate*100).round(2); summary.to_csv(OUT/"churn_by_contract.csv",index=False)
plt.figure(figsize=(8,5)); plt.bar(summary.contract,summary.churn_rate); plt.ylabel("Churn rate (%)"); plt.title("Churn by Contract"); plt.tight_layout(); plt.savefig(OUT/"churn_by_contract.png",dpi=150); plt.close()
X=df[["tenure_months","monthly_charges","contract","internet_service","tech_support"]]; y=df.churn
prep=ColumnTransformer([("cat",OneHotEncoder(handle_unknown="ignore"),["contract","internet_service","tech_support"]),("num",StandardScaler(),["tenure_months","monthly_charges"])])
a,b,c,d=train_test_split(X,y,test_size=.25,random_state=42,stratify=y); rows=[]
for name,clf in [("Logistic Regression",LogisticRegression(max_iter=1000,class_weight="balanced")),("Random Forest",RandomForestClassifier(n_estimators=200,max_depth=8,class_weight="balanced",random_state=42))]:
    model=Pipeline([("prep",prep),("classifier",clf)]); model.fit(a,c); pred=model.predict(b); score=model.predict_proba(b)[:,1]
    rows.append({"model":name,"roc_auc":round(roc_auc_score(d,score),4),"report":classification_report(d,pred)})
pd.DataFrame([{k:v for k,v in x.items() if k!="report"} for x in rows]).to_csv(OUT/"model_metrics.csv",index=False)
(OUT/"classification_reports.txt").write_text("\n\n".join(x["model"]+"\n"+x["report"] for x in rows))
print("Churn rate (%):",round(y.mean()*100,2)); print(summary.to_string(index=False)); print(pd.DataFrame([{k:v for k,v in x.items() if k!="report"} for x in rows]).to_string(index=False))