"""
train_pump_classifier.py
========================
Supervised learning: predict whether the irrigation pump should be ON or OFF
using the three sensor readings (Soil Moisture, Temperature, Air Humidity).

The label 'Pump Data' is real – it reflects actual pump decisions in the
dataset (1,569 ON vs 1,431 OFF – nearly balanced, so no resampling needed).

Model: Random Forest (robust, interpretable, needs no feature scaling)

Outputs (in models/ and results/)
----------------------------------
  models/pump_classifier.joblib
  results/pump_results.csv          – test-set predictions
  results/pump_confusion_matrix.png
  results/pump_feature_importance.png
"""

import os
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import joblib

from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    classification_report, confusion_matrix, ConfusionMatrixDisplay,
    accuracy_score, roc_auc_score
)

# ── paths ────────────────────────────────────────────────────────────────────
BASE    = os.path.dirname(os.path.abspath(__file__))
DATA    = os.path.join(BASE, "data", "irrigation.csv")
MODELS  = os.path.join(BASE, "models")
RESULTS = os.path.join(BASE, "results")
os.makedirs(MODELS,  exist_ok=True)
os.makedirs(RESULTS, exist_ok=True)

FEATURES = ["Soil Moisture", "Temperature", "Air Humidity"]
TARGET   = "Pump Data"

# ── 1. load data ─────────────────────────────────────────────────────────────
print("Loading data …")
df = pd.read_csv(DATA)
print(f"  Shape : {df.shape}")
print(f"  Pump ON  (1): {(df[TARGET]==1).sum()}")
print(f"  Pump OFF (0): {(df[TARGET]==0).sum()}")

X = df[FEATURES]
y = df[TARGET].astype(int)

# ── 2. train / test split ────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"\nTrain rows: {len(X_train)}  |  Test rows: {len(X_test)}")

# ── 3. Random Forest ─────────────────────────────────────────────────────────
print("\nTraining Random Forest …")
rf = RandomForestClassifier(
    n_estimators=200,
    max_depth=None,
    min_samples_leaf=4,
    random_state=42,
    n_jobs=-1
)
rf.fit(X_train, y_train)

# cross-validation on training set
cv_scores = cross_val_score(rf, X_train, y_train, cv=5, scoring="accuracy")
print(f"  5-fold CV accuracy: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

# ── 4. evaluate on test set ──────────────────────────────────────────────────
y_pred = rf.predict(X_test)
y_prob = rf.predict_proba(X_test)[:, 1]

acc    = accuracy_score(y_test, y_pred)
roc    = roc_auc_score(y_test, y_prob)

print(f"\nTest Accuracy : {acc:.4f}")
print(f"Test ROC-AUC  : {roc:.4f}")
print("\nClassification Report:")
print(classification_report(y_test, y_pred, target_names=["Pump OFF", "Pump ON"]))

# ── 5. save model ────────────────────────────────────────────────────────────
joblib.dump(rf, os.path.join(MODELS, "pump_classifier.joblib"))
print("Model saved to models/pump_classifier.joblib")

# ── 6. save test predictions ─────────────────────────────────────────────────
test_df = X_test.copy()
test_df["Actual"]          = y_test.values
test_df["Predicted"]       = y_pred
test_df["Prob_ON"]         = y_prob.round(4)
test_df["Correct"]         = (test_df["Actual"] == test_df["Predicted"])
test_df.to_csv(os.path.join(RESULTS, "pump_results.csv"), index=False)
print("Predictions saved to results/pump_results.csv")

# ── 7. plot: confusion matrix ─────────────────────────────────────────────────
cm = confusion_matrix(y_test, y_pred)
fig, ax = plt.subplots(figsize=(5, 4))
disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=["Pump OFF", "Pump ON"])
disp.plot(ax=ax, colorbar=False, cmap="Blues")
ax.set_title(f"Confusion Matrix  |  Accuracy = {acc:.3f}")
plt.tight_layout()
plt.savefig(os.path.join(RESULTS, "pump_confusion_matrix.png"), dpi=120)
print("Confusion matrix saved to results/pump_confusion_matrix.png")

# ── 8. plot: feature importance ──────────────────────────────────────────────
importances = pd.Series(rf.feature_importances_, index=FEATURES).sort_values(ascending=True)
fig2, ax2 = plt.subplots(figsize=(6, 3))
bars = ax2.barh(importances.index, importances.values * 100,
                color=["#4CAF50", "#2196F3", "#FF9800"])
ax2.set_xlabel("Importance (%)")
ax2.set_title("Feature Importance – Pump ON/OFF Prediction")
for bar, val in zip(bars, importances.values * 100):
    ax2.text(val + 0.3, bar.get_y() + bar.get_height() / 2,
             f"{val:.1f}%", va="center", fontsize=10)
plt.tight_layout()
plt.savefig(os.path.join(RESULTS, "pump_feature_importance.png"), dpi=120)
print("Feature importance saved to results/pump_feature_importance.png")

# ── 9. quick inference test ──────────────────────────────────────────────────
print("\n--- Inference test on two new readings ---")
tests = [
    {"Soil Moisture": 350, "Temperature": 35, "Air Humidity": 45},   # dry + hot → expect ON
    {"Soil Moisture": 850, "Temperature": 22, "Air Humidity": 75},   # wet + cool → expect OFF
]
for t in tests:
    row = pd.DataFrame([t])
    pred = rf.predict(row)[0]
    prob = rf.predict_proba(row)[0][1]
    action = "💧 PUMP ON " if pred == 1 else "🔴 PUMP OFF"
    print(f"  SM={t['Soil Moisture']}  T={t['Temperature']}  H={t['Air Humidity']}  →  {action}  (P_ON={prob:.2f})")

print("\nDone.")

