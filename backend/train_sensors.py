"""
train_sensors.py
================
Unsupervised learning on Smart Harvest sensor data.

Tasks
-----
1. KMeans clustering  – groups readings into field-condition types
2. Isolation Forest   – flags unusual / possibly faulty sensor readings

Outputs (in models/ and results/)
----------------------------------
  models/cluster_model.joblib
  models/anomaly_model.joblib
  results/sensor_results.csv
  results/sensor_clusters.png
"""

import os
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")          # headless – no display needed
import matplotlib.pyplot as plt
import joblib

from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.ensemble import IsolationForest
from sklearn.metrics import silhouette_score

# ── paths ────────────────────────────────────────────────────────────────────
BASE   = os.path.dirname(os.path.abspath(__file__))
DATA   = os.path.join(BASE, "data", "irrigation.csv")
MODELS = os.path.join(BASE, "models")
RESULTS= os.path.join(BASE, "results")
os.makedirs(MODELS,  exist_ok=True)
os.makedirs(RESULTS, exist_ok=True)

FEATURES = ["Soil Moisture", "Temperature", "Air Humidity"]

# ── 1. load data ─────────────────────────────────────────────────────────────
print("Loading data …")
df = pd.read_csv(DATA)
print(f"  Shape: {df.shape}")
print(df[FEATURES].describe().round(2))

X = df[FEATURES].values
scaler = StandardScaler()
Xs = scaler.fit_transform(X)

# ── 2. KMeans – pick best k by silhouette ────────────────────────────────────
print("\nRunning KMeans (k = 2 … 6) …")
best_k, best_score, best_model = 2, -1, None
for k in range(2, 7):
    km = KMeans(n_clusters=k, random_state=42, n_init=10)
    labels = km.fit_predict(Xs)
    score = silhouette_score(Xs, labels)
    print(f"  k={k}  silhouette={score:.4f}")
    if score > best_score:
        best_k, best_score, best_model = k, score, km

print(f"\nBest k = {best_k}  (silhouette = {best_score:.4f})")
df["Cluster"] = best_model.predict(Xs)

# cluster profiles
print("\nCluster profiles (mean values):")
profile = df.groupby("Cluster")[FEATURES].mean().round(1)
print(profile)

# ── 3. Isolation Forest – anomaly detection ──────────────────────────────────
print("\nRunning Isolation Forest …")
iso = IsolationForest(contamination=0.02, random_state=42)
df["Anomaly"] = iso.fit_predict(Xs)      # -1 = anomaly, 1 = normal
n_anomalies = (df["Anomaly"] == -1).sum()
print(f"  Flagged {n_anomalies} anomalies out of {len(df)} rows ({n_anomalies/len(df)*100:.1f}%)")

# ── 4. save models ───────────────────────────────────────────────────────────
joblib.dump(best_model, os.path.join(MODELS, "cluster_model.joblib"))
joblib.dump(iso,        os.path.join(MODELS, "anomaly_model.joblib"))
joblib.dump(scaler,     os.path.join(MODELS, "sensor_scaler.joblib"))
print("\nModels saved to models/")

# ── 5. save results CSV ──────────────────────────────────────────────────────
df.to_csv(os.path.join(RESULTS, "sensor_results.csv"), index=False)
print("Results saved to results/sensor_results.csv")

# ── 6. plot clusters ─────────────────────────────────────────────────────────
fig, axes = plt.subplots(1, 2, figsize=(12, 5))
fig.suptitle(f"KMeans Clustering (k={best_k}) · Smart Harvest Sensor Data", fontsize=13)

normal  = df[df["Anomaly"] ==  1]
anomaly = df[df["Anomaly"] == -1]

colors = plt.cm.tab10.colors

# Panel 1 – Soil Moisture vs Temperature, coloured by cluster
ax = axes[0]
for c in sorted(df["Cluster"].unique()):
    sub = df[df["Cluster"] == c]
    ax.scatter(sub["Temperature"], sub["Soil Moisture"],
               s=12, alpha=0.5, color=colors[c], label=f"Cluster {c}")
ax.scatter(anomaly["Temperature"], anomaly["Soil Moisture"],
           s=40, marker="x", color="red", linewidths=1.2, label="Anomaly", zorder=5)
ax.set_xlabel("Temperature (°C)")
ax.set_ylabel("Soil Moisture")
ax.set_title("Temperature vs Soil Moisture")
ax.legend(fontsize=8)

# Panel 2 – Air Humidity vs Soil Moisture
ax = axes[1]
for c in sorted(df["Cluster"].unique()):
    sub = df[df["Cluster"] == c]
    ax.scatter(sub["Air Humidity"], sub["Soil Moisture"],
               s=12, alpha=0.5, color=colors[c], label=f"Cluster {c}")
ax.scatter(anomaly["Air Humidity"], anomaly["Soil Moisture"],
           s=40, marker="x", color="red", linewidths=1.2, label="Anomaly", zorder=5)
ax.set_xlabel("Air Humidity (%)")
ax.set_ylabel("Soil Moisture")
ax.set_title("Humidity vs Soil Moisture")
ax.legend(fontsize=8)

plt.tight_layout()
plot_path = os.path.join(RESULTS, "sensor_clusters.png")
plt.savefig(plot_path, dpi=120)
print(f"Plot saved to {plot_path}")

# ── 7. quick inference test ──────────────────────────────────────────────────
print("\n--- Inference test on one new reading ---")
test = pd.DataFrame([{"Soil Moisture": 450, "Temperature": 32, "Air Humidity": 55}])
test_s = scaler.transform(test[FEATURES].values)  # numpy array avoids feature-name warning
cluster_id = best_model.predict(test_s)[0]
anomaly_flag = iso.predict(test_s)[0]
status = "⚠️  UNUSUAL / possibly faulty" if anomaly_flag == -1 else "✅  Normal"
print(f"  Soil Moisture=450  Temp=32  Humidity=55")
print(f"  → Condition cluster : {cluster_id}")
print(f"  → Anomaly check     : {status}")

print("\nDone.")
