"""
Evaluation metrics helpers — sklearn-based metric computation.
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)


def compute_metrics(y_true: pd.Series | np.ndarray, y_pred: np.ndarray) -> dict[str, Any]:
    """
    Compute a comprehensive set of classification metrics.

    Parameters
    ----------
    y_true : ground-truth class labels (strings: BUY / HOLD / SELL)
    y_pred : predicted class labels (strings: BUY / HOLD / SELL)

    Returns
    -------
    dict with accuracy, macro-averaged precision / recall / F1,
    per-class metrics, confusion matrix, class counts, and
    directional match rate (BUY or SELL prediction is correct).
    """
    labels = ["BUY", "HOLD", "SELL"]

    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, average="macro", zero_division=0))
    rec = float(recall_score(y_true, y_pred, average="macro", zero_division=0))
    f1 = float(f1_score(y_true, y_pred, average="macro", zero_division=0))

    cm = confusion_matrix(y_true, y_pred, labels=labels).tolist()

    report = classification_report(
        y_true, y_pred, labels=labels, output_dict=True, zero_division=0
    )
    per_class = {
        lbl: {
            "precision": round(report[lbl]["precision"], 4),
            "recall": round(report[lbl]["recall"], 4),
            "f1": round(report[lbl]["f1-score"], 4),
            "support": int(report[lbl]["support"]),
        }
        for lbl in labels
        if lbl in report
    }

    # Directional match rate: among BUY/SELL predictions, what fraction were correct?
    directional_mask = np.array(y_true) != "HOLD"
    if directional_mask.sum() > 0:
        directional_match = float(
            (np.array(y_true)[directional_mask] == np.array(y_pred)[directional_mask]).mean()
        )
    else:
        directional_match = 0.0

    class_counts: dict[str, int] = dict(pd.Series(y_true).value_counts())

    return {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1Score": round(f1, 4),
        "confusionMatrix": cm,
        "confusionMatrixLabels": labels,
        "classCounts": {lbl: class_counts.get(lbl, 0) for lbl in labels},
        "directionalMatchRate": round(directional_match, 4),
        "perClassMetrics": per_class,
    }
