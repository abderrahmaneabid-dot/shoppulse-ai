import os
import ssl
import pandas as pd
from ucimlrepo import fetch_ucirepo

# Bypass SSL certificate verification pour urllib
ssl._create_default_https_context = ssl._create_unverified_context

os.makedirs("data", exist_ok=True)

# 1. Fetch direct mn UCI Machine Learning Repository (Dataset ID: 352)
print("Téléchargement du dataset Online Retail depuis UCI...")
retail = fetch_ucirepo(id=352)
df = retail.data.original.copy()

# Sauvegarde locale bach ma nb9awch n-téléchargiwh kola marra
df.to_csv("data/online_retail_raw.csv", index=False)
print(f"Dataset brut chargé : {df.shape[0]} lignes, {df.shape[1]} colonnes")

# 2. Nettoyage (Data Cleaning)
# - 7iyyed les lignes li ma fihomch CustomerID
df = df.dropna(subset=["CustomerID"]).copy()
df["CustomerID"] = df["CustomerID"].astype(int)

# - 7iyyed les commandes annulées (InvoiceNo kaybda b 'C')
df = df[~df["InvoiceNo"].astype(str).str.startswith("C")]

# - 7iyyed les quantités w les prix négatifs ola 0
df = df[(df["Quantity"] > 0) & (df["UnitPrice"] > 0)]

# 3. Feature Engineering : TotalAmount & InvoiceDate
df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"])
df["TotalAmount"] = df["Quantity"] * df["UnitPrice"]

# Date de référence = dernière date f dataset + 1 jour
snapshot_date = df["InvoiceDate"].max() + pd.Timedelta(days=1)

# 4. Calcul RFM par client
rfm = df.groupby("CustomerID").agg(
    Recency=("InvoiceDate", lambda x: (snapshot_date - x.max()).days),
    Frequency=("InvoiceNo", "nunique"),
    Monetary=("TotalAmount", "sum")
).reset_index()

# Sauvegarde dyal table RFM
rfm.to_csv("data/rfm_customers.csv", index=False)

print(f"\nTable RFM prête : {rfm.shape[0]} clients uniques.")
print(rfm.head())
print("\nStatistiques descriptives :")
print(rfm.describe().round(2))