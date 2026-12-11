import joblib
import numpy as np
import pandas as pd
from sklearn.preprocessing import FunctionTransformer, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA

# 1. Chargement dyal données RFM
rfm = pd.read_csv("data/rfm_customers.csv")
features = ["Recency", "Frequency", "Monetary"]
X = rfm[features]

# 2. Pipeline : Log(1+x) -> StandardScaler -> KMeans(K=4)
pipeline = Pipeline([
    ("log", FunctionTransformer(np.log1p, validate=True)),
    ("scaler", StandardScaler()),
    ("kmeans", KMeans(n_clusters=4, init="k-means++", n_init=20, random_state=42))
])

rfm["Cluster"] = pipeline.fit_predict(X)

# 3. PCA (2 composantes) 3la les données normalisées pour visualisation 2D
X_scaled = pipeline[:-1].transform(X)
pca = PCA(n_components=2, random_state=42)
coords = pca.fit_transform(X_scaled)
rfm["pca_x"] = coords[:, 0]
rfm["pca_y"] = coords[:, 1]

# 4. Attribution métier précise dyal les Personas selon les centroïdes RFM
cluster_stats = rfm.groupby("Cluster")[features].mean()

vip_id = int(cluster_stats["Monetary"].idxmax())
lost_id = int(cluster_stats["Recency"].idxmax())
remaining = [int(c) for c in cluster_stats.index if c not in (vip_id, lost_id)]

# Bin les 2 li b9aw : li chra 9rib (Recency sghira) = Prometteur, li t3ettel = À Risque
promising_id = min(remaining, key=lambda c: cluster_stats.loc[c, "Recency"])
at_risk_id = max(remaining, key=lambda c: cluster_stats.loc[c, "Recency"])

cluster_mapping = {
    vip_id: {
        "name": "VIP / Champions",
        "color": "#10b981",
        "action": "Programme fidélité exclusif, accès anticipé aux nouveautés et offres VIP."
    },
    promising_id: {
        "name": "Clients Prometteurs",
        "color": "#3b82f6",
        "action": "Offre de bienvenue 2ème/3ème achat et recommandations personnalisées."
    },
    at_risk_id: {
        "name": "À Risque (Haute Valeur)",
        "color": "#f59e0b",
        "action": "Campagne de réactivation urgente avec code promo limité dans le temps."
    },
    lost_id: {
        "name": "Perdus / Hibernating",
        "color": "#ef4444",
        "action": "Campagne win-back automatisée à faible coût ou sondage."
    }
}

rfm["Persona"] = rfm["Cluster"].map(lambda c: cluster_mapping[int(c)]["name"])

# 5. Sauvegarde dyal dataset segmenté + modèle complet (Pipeline + PCA + Mapping)
rfm.to_csv("data/rfm_segmented.csv", index=False)

model_bundle = {
    "pipeline": pipeline,
    "pca": pca,
    "features": features,
    "cluster_mapping": cluster_mapping,
    "pca_variance_ratio": pca.explained_variance_ratio_.tolist()
}
joblib.dump(model_bundle, "ml/shoppulse_model.joblib")

# Affichage dyal résumé par segment
summary = rfm.groupby(["Cluster", "Persona"]).agg(
    Clients=("CustomerID", "count"),
    Recency_Moy=("Recency", "mean"),
    Frequency_Moy=("Frequency", "mean"),
    Monetary_Moy=("Monetary", "mean")
).round(2).reset_index()

print("=== Résumé des Segments ShopPulse AI ===")
print(summary.to_string(index=False))
print(f"\nVariance expliquée par PCA (2D) : {sum(pca.explained_variance_ratio_)*100:.2f}%")
print("Modèle sauvegardé f : ml/shoppulse_model.joblib")