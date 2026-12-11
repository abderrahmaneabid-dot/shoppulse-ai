import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="ShopPulse AI API", version="1.0.0")

# CORS bach React (Vite) y9der y-contacti FastAPI bla machakil
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Chargement dyal l-modèle w dataset segmenté au démarrage
bundle = joblib.load("ml/shoppulse_model.joblib")
pipeline = bundle["pipeline"]
pca = bundle["pca"]
cluster_mapping = bundle["cluster_mapping"]
pca_variance = bundle["pca_variance_ratio"]

df_segmented = pd.read_csv("data/rfm_segmented.csv")


class CustomerInput(BaseModel):
    recency: float = Field(..., ge=0, description="Jours depuis le dernier achat")
    frequency: float = Field(..., ge=1, description="Nombre total de commandes")
    monetary: float = Field(..., gt=0, description="Montant total dépensé")


@app.get("/api/overview")
def get_overview():
    total_customers = int(len(df_segmented))
    total_revenue = float(df_segmented["Monetary"].sum())

    segments = []
    for cluster_id, info in cluster_mapping.items():
        sub = df_segmented[df_segmented["Cluster"] == cluster_id]
        seg_revenue = float(sub["Monetary"].sum())
        segments.append({
            "cluster": int(cluster_id),
            "persona": info["name"],
            "color": info["color"],
            "action": info["action"],
            "count": int(len(sub)),
            "customer_share": round(len(sub) / total_customers * 100, 1),
            "revenue_share": round(seg_revenue / total_revenue * 100, 1),
            "avg_recency": round(float(sub["Recency"].mean()), 1),
            "avg_frequency": round(float(sub["Frequency"].mean()), 2),
            "avg_monetary": round(float(sub["Monetary"].mean()), 2),
        })

    # Tri mn a3la revenue_share l l-te7t
    segments.sort(key=lambda x: x["revenue_share"], reverse=True)

    return {
        "total_customers": total_customers,
        "total_revenue": round(total_revenue, 2),
        "pca_variance_pct": round(sum(pca_variance) * 100, 2),
        "segments": segments,
    }


@app.get("/api/customers")
def get_customers(limit: int = 1500):
    # Échantillon représentatif l graphe 2D (bach ykoun khfif f navigateur)
    sample = df_segmented.sample(n=min(limit, len(df_segmented)), random_state=42)
    records = sample[
        ["CustomerID", "Recency", "Frequency", "Monetary", "Cluster", "Persona", "pca_x", "pca_y"]
    ].to_dict(orient="records")
    return {"customers": records}


@app.post("/api/predict")
def predict_customer(data: CustomerInput):
    X_new = pd.DataFrame([{
        "Recency": data.recency,
        "Frequency": data.frequency,
        "Monetary": data.monetary
    }])

    cluster_id = int(pipeline.predict(X_new)[0])
    X_scaled = pipeline[:-1].transform(X_new)
    coords = pca.transform(X_scaled)[0]

    info = cluster_mapping[cluster_id]
    return {
        "cluster": cluster_id,
        "persona": info["name"],
        "color": info["color"],
        "action": info["action"],
        "pca_x": round(float(coords[0]), 4),
        "pca_y": round(float(coords[1]), 4),
    }