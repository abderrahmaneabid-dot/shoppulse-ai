# ShopPulse AI — Segmentation Client E-Commerce (RFM, K-Means & Full-Stack Dashboard)

Application Full-Stack de Data Science et Machine Learning permettant de segmenter automatiquement une base clients e-commerce selon la méthode **RFM (Recency, Frequency, Monetary)**, d'identifier des personas marketing exploitables et de classifier de nouveaux clients en temps réel via une API REST et un tableau de bord interactif.

---

## Architecture du Projet

```text
shoppulse-ai/
├── data/
│   ├── rfm_customers.csv          # Métriques RFM agrégées (4 338 clients uniques)
│   ├── rfm_segmented.csv          # Clients labellisés avec clusters, personas et coordonnées PCA
│   └── elbow_silhouette.png       # Courbes d'optimisation du nombre de clusters K
├── ml/
│   ├── prepare_rfm.py             # Ingestion officielle (UCI ID 352), nettoyage et calcul RFM
│   ├── find_k.py                  # Évaluation de K (2 à 10) via Inertia (Elbow) & Silhouette Score
│   ├── train.py                   # Pipeline Scikit-Learn, PCA 2D, mapping métier et export joblib
│   └── shoppulse_model.joblib     # Artefact complet (Pipeline + PCA + Mapping Personas)
├── backend/
│   └── main.py                    # API REST FastAPI (/overview, /customers, /predict)
├── frontend/
│   └── src/App.jsx                # Dashboard React + TailwindCSS + Recharts + Simulateur Live
├── requirements.txt
└── README.md
```

---

## Pipeline Machine Learning & Résultats

1. **Ingestion & Data Cleaning (`ml/prepare_rfm.py`)**
   - Source officielle : _UCI Machine Learning Repository — Online Retail Dataset (`ID: 352`)_ (**541 909** transactions brutes).
   - Suppression des transactions sans `CustomerID`, des factures annulées (`InvoiceNo` commençant par `C`) et des quantités/prix négatifs ou nuls.
   - Agrégation sur **4 338 clients uniques** selon trois indicateurs : **Recency** (jours depuis le dernier achat), **Frequency** (nombre de commandes uniques) et **Monetary** (chiffre d'affaires total).

2. **Prétraitement & Clustering (`ml/find_k.py` & `ml/train.py`)**
   - **Transformation Logarithmique (`np.log1p`) + `StandardScaler`** : compression de l'asymétrie (_skewness_) et des valeurs extrêmes B2B avant le calcul des distances euclidiennes.
   - **Optimisation de $K$** : sélection de **$K = 4$** (`KMeans` avec `k-means++`), offrant le meilleur compromis métier et mathématique (_Inertia = 3938.51_, _Silhouette Score = 0.3371_).
   - **Réduction de dimension (PCA 2D)** : projection des features normalisées sur 2 composantes principales conservant **93.86 %** de la variance expliquée.

3. **Personas Métier Identifiés**
   - **VIP / Champions** : clients très récents, haute fréquence d'achat et fort panier cumulé (moteur principal du chiffre d'affaires).
   - **Clients Prometteurs** : acheteurs récents en phase de montée en fréquence.
   - **À Risque (Haute Valeur)** : anciens bons clients présentant un délai d'inactivité élevé nécessitant une campagne de réactivation.
   - **Perdus / Hibernating** : faible fréquence et forte récence.

---

## Stack Technique

- **Data & ML :** Python, Pandas, NumPy, Scikit-Learn, Joblib, Matplotlib, UCI ML Repo
- **Backend API :** FastAPI, Uvicorn, Pydantic
- **Frontend :** React, Vite, TailwindCSS, Recharts, Lucide Icons

---

## Installation et Lancement Local

### 1. Cloner le dépôt

```bash
git clone https://github.com/abderrahmaneabid-dot/shoppulse-ai.git
cd shoppulse-ai
```

### 2. Lancer le Backend (FastAPI)

```bash
python -m venv venv
# Windows (Git Bash) :
source venv/Scripts/activate
# Linux / macOS :
# source venv/bin/activate

pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
```

Documentation interactive Swagger disponible sur : `[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)`

### 3. Lancer le Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Interface accessible sur : `http://localhost:5173`

---

## Auteur

**Abderrahmane Abid** — Étudiant en Master 2 Ingénierie de Développement Logiciel et Décisionnel (IDLD), Université Mohammed V de Rabat.  
GitHub : [@abderrahmaneabid-dot](https://github.com/abderrahmaneabid-dot)
