import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.preprocessing import FunctionTransformer, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

# 1. Chargement dyal table RFM
rfm = pd.read_csv("data/rfm_customers.csv")
X = rfm[["Recency", "Frequency", "Monetary"]]

# 2. Preprocessing Pipeline : Log transformation + StandardScaler
preprocessor = Pipeline([
    ("log", FunctionTransformer(np.log1p, validate=True)),
    ("scaler", StandardScaler())
])

X_scaled = preprocessor.fit_transform(X)

# 3. Test dyal K mn 2 l 10
k_range = range(2, 11)
inertias = []
silhouettes = []

print(f"{'K':<5} | {'Inertia (WCSS)':<18} | {'Silhouette Score':<18}")
print("-" * 46)

for k in k_range:
    kmeans = KMeans(n_clusters=k, init="k-means++", n_init=10, random_state=42)
    labels = kmeans.fit_predict(X_scaled)
    
    inertia = kmeans.inertia_
    sil = silhouette_score(X_scaled, labels)
    
    inertias.append(inertia)
    silhouettes.append(sil)
    print(f"{k:<5} | {inertia:<18.2f} | {sil:<18.4f}")

# 4. Génération dyal graphe Elbow + Silhouette
fig, axes = plt.subplots(1, 2, figsize=(13, 5))

# Elbow Curve
axes[0].plot(k_range, inertias, marker="o", color="#2563eb", linewidth=2)
axes[0].set_title("Méthode du Coude (Elbow Method)")
axes[0].set_xlabel("Nombre de clusters (K)")
axes[0].set_ylabel("Inertia (WCSS)")
axes[0].grid(True, linestyle="--", alpha=0.5)

# Silhouette Score Curve
axes[1].plot(k_range, silhouettes, marker="s", color="#16a34a", linewidth=2)
axes[1].set_title("Score de Silhouette par K")
axes[1].set_xlabel("Nombre de clusters (K)")
axes[1].set_ylabel("Silhouette Score")
axes[1].grid(True, linestyle="--", alpha=0.5)

plt.tight_layout()
plt.savefig("data/elbow_silhouette.png", dpi=150)
print("\nGraphe sauvegardé f : data/elbow_silhouette.png")