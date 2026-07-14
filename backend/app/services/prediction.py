"""Module bug-risk prediction: feature extraction, RandomForest train/predict, model I/O.

Labels use the same heuristic as the dashboard. Synthetic samples pad sparse real data.
Persists to `app/ml/module_risk_model.joblib`.
"""

from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sqlalchemy.orm import Session

from app.models.bug import Bug
from app.models.module import Module
from app.models.activity_log import ActivityLog
from app.schemas.bug import Status, Severity
from app.schemas.prediction import ModuleFeatures

FEATURE_NAMES = [
    "total_bugs",
    "open_bugs",
    "critical_bugs",
    "high_severity_bugs",
    "reopened_bugs",
    "reopen_rate",
]

OPEN_STATUSES = {
    Status.OPEN.value,
    Status.ASSIGNED.value,
    Status.IN_PROGRESS.value,
    Status.TESTING.value,
    Status.REOPENED.value,
}

MODEL_DIR = Path(__file__).resolve().parent.parent / "ml"
MODEL_PATH = MODEL_DIR / "module_risk_model.joblib"

_model: RandomForestClassifier | None = None
_classes: list[str] = []


def heuristic_risk(total: int, critical: int, reopened: int) -> str:
    """Same High/Medium/Low rules used by the dashboard module-risk endpoint."""
    score = (critical * 3) + (reopened * 2) + (total * 0.5)
    if critical >= 3 or score >= 12:
        return "High"
    if critical >= 1 or reopened >= 1 or total >= 5:
        return "Medium"
    return "Low"


def _reopened_bug_ids(db: Session) -> set[int]:
    rows = (
        db.query(ActivityLog.bug_id)
        .filter(
            ActivityLog.action == "status_changed",
            ActivityLog.new_value == Status.REOPENED.value,
        )
        .distinct()
        .all()
    )
    return {row[0] for row in rows}


def extract_module_features(module: Module, bugs: list[Bug], reopened_ids: set[int]) -> ModuleFeatures:
    total = len(bugs)
    open_bugs = sum(1 for bug in bugs if bug.status in OPEN_STATUSES)
    critical = sum(1 for bug in bugs if bug.severity == Severity.CRITICAL.value)
    high = sum(1 for bug in bugs if bug.severity == Severity.HIGH.value)
    reopened = sum(
        1
        for bug in bugs
        if bug.id in reopened_ids or bug.status == Status.REOPENED.value
    )
    reopen_rate = round(reopened / total, 3) if total else 0.0

    return ModuleFeatures(
        total_bugs=total,
        open_bugs=open_bugs,
        critical_bugs=critical,
        high_severity_bugs=high,
        reopened_bugs=reopened,
        reopen_rate=reopen_rate,
    )


def features_to_vector(features: ModuleFeatures) -> list[float]:
    return [
        float(features.total_bugs),
        float(features.open_bugs),
        float(features.critical_bugs),
        float(features.high_severity_bugs),
        float(features.reopened_bugs),
        float(features.reopen_rate),
    ]


def _synthetic_training_data(n_per_class: int = 40) -> tuple[np.ndarray, np.ndarray]:
    """Generate labeled examples so the model can learn even with sparse DB data."""
    rng = np.random.default_rng(42)
    X: list[list[float]] = []
    y: list[str] = []

    for _ in range(n_per_class):
        # Low risk
        total = int(rng.integers(0, 4))
        critical = 0
        reopened = 0
        open_bugs = int(rng.integers(0, max(total, 1) + 1)) if total else 0
        high = int(rng.integers(0, min(2, total) + 1)) if total else 0
        X.append([total, open_bugs, critical, high, reopened, 0.0])
        y.append("Low")

        # Medium risk
        total = int(rng.integers(3, 10))
        critical = int(rng.integers(0, 2))
        reopened = int(rng.integers(0, 3))
        if critical == 0 and reopened == 0:
            total = max(total, 5)
        open_bugs = int(rng.integers(1, total + 1))
        high = int(rng.integers(0, 3))
        reopen_rate = round(reopened / total, 3)
        X.append([total, open_bugs, critical, high, reopened, reopen_rate])
        y.append("Medium")

        # High risk
        total = int(rng.integers(8, 25))
        critical = int(rng.integers(2, 8))
        reopened = int(rng.integers(1, 6))
        open_bugs = int(rng.integers(2, total + 1))
        high = int(rng.integers(1, 6))
        reopen_rate = round(reopened / total, 3)
        X.append([total, open_bugs, critical, high, reopened, reopen_rate])
        y.append("High")

    return np.array(X, dtype=float), np.array(y)


def load_model() -> bool:
    global _model, _classes
    if MODEL_PATH.exists():
        payload = joblib.load(MODEL_PATH)
        _model = payload["model"]
        _classes = list(payload["classes"])
        return True
    _model = None
    _classes = []
    return False


def is_model_trained() -> bool:
    if _model is not None:
        return True
    return load_model()


def train_model(db: Session) -> dict:
    """Fit RandomForest on real module features + synthetic samples; save joblib."""
    global _model, _classes

    modules = db.query(Module).all()
    reopened_ids = _reopened_bug_ids(db)

    real_X: list[list[float]] = []
    real_y: list[str] = []

    for module in modules:
        bugs = db.query(Bug).filter(Bug.module_id == module.id).all()
        features = extract_module_features(module, bugs, reopened_ids)
        label = heuristic_risk(
            features.total_bugs,
            features.critical_bugs,
            features.reopened_bugs,
        )
        real_X.append(features_to_vector(features))
        real_y.append(label)

    synth_X, synth_y = _synthetic_training_data()
    if real_X:
        X = np.vstack([np.array(real_X, dtype=float), synth_X])
        y = np.concatenate([np.array(real_y), synth_y])
    else:
        X, y = synth_X, synth_y

    model = RandomForestClassifier(
        n_estimators=100,
        random_state=42,
        class_weight="balanced",
    )
    model.fit(X, y)

    accuracy = float(model.score(X, y))
    classes = sorted(set(y.tolist()))

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "classes": classes, "feature_names": FEATURE_NAMES}, MODEL_PATH)

    _model = model
    _classes = classes

    return {
        "status": "trained",
        "samples_used": int(len(y)),
        "real_modules": len(real_X),
        "synthetic_samples": int(len(synth_y)),
        "accuracy": round(accuracy, 3),
        "classes": classes,
    }


def get_model_classes() -> list[str]:
    if is_model_trained():
        return list(_classes)
    return []


def predict_features(features: ModuleFeatures) -> tuple[str, float, dict[str, float], bool]:
    if not is_model_trained():
        risk = heuristic_risk(
            features.total_bugs,
            features.critical_bugs,
            features.reopened_bugs,
        )
        return risk, 1.0, {risk: 1.0}, False

    assert _model is not None
    vector = np.array([features_to_vector(features)], dtype=float)
    predicted = str(_model.predict(vector)[0])
    proba = _model.predict_proba(vector)[0]
    class_labels = list(_model.classes_)
    probabilities = {
        str(label): round(float(prob), 3)
        for label, prob in zip(class_labels, proba)
    }
    confidence = round(float(max(proba)), 3)
    return predicted, confidence, probabilities, True


def predict_all_modules(db: Session) -> list[dict]:
    if not is_model_trained():
        train_model(db)

    modules = db.query(Module).all()
    reopened_ids = _reopened_bug_ids(db)
    results = []

    for module in modules:
        bugs = db.query(Bug).filter(Bug.module_id == module.id).all()
        features = extract_module_features(module, bugs, reopened_ids)
        risk, confidence, probabilities, model_used = predict_features(features)
        results.append(
            {
                "module_id": module.id,
                "module": module.name,
                "predicted_risk": risk,
                "confidence": confidence,
                "probabilities": probabilities,
                "features": features,
                "model_used": model_used,
            }
        )

    risk_order = {"High": 0, "Medium": 1, "Low": 2}
    results.sort(
        key=lambda item: (
            risk_order.get(item["predicted_risk"], 3),
            -item["confidence"],
            -item["features"].total_bugs,
        )
    )
    return results


def predict_module(db: Session, module_id: int) -> dict | None:
    module = db.query(Module).filter(Module.id == module_id).first()
    if not module:
        return None

    if not is_model_trained():
        train_model(db)

    reopened_ids = _reopened_bug_ids(db)
    bugs = db.query(Bug).filter(Bug.module_id == module.id).all()
    features = extract_module_features(module, bugs, reopened_ids)
    risk, confidence, probabilities, model_used = predict_features(features)

    return {
        "module_id": module.id,
        "module": module.name,
        "predicted_risk": risk,
        "confidence": confidence,
        "probabilities": probabilities,
        "features": features,
        "model_used": model_used,
    }
