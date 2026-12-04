import inspect
import time
import numpy as np
import torch

from tabpfn import TabPFNRegressor
from sklearn.datasets import make_regression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

print("HOUSHBIN Foundation Model Test")

print("\nTabPFN constructor:")
print(inspect.signature(TabPFNRegressor))

device = (
    "mps"
    if torch.backends.mps.is_available()
    else "cpu"
)

print(f"\nSelected device: {device}")

X, y = make_regression(
    n_samples=55,
    n_features=8,
    noise=0.1,
    random_state=42
)

X_train, X_test, y_train, y_test = (
    train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42
    )
)

start = time.perf_counter()

model = TabPFNRegressor(
    device=device,
    random_state=42
)

print("\nLoading and fitting model...", flush=True)

model.fit(X_train, y_train)

print("Generating predictions...", flush=True)

predictions = model.predict(X_test)

elapsed = time.perf_counter() - start

print("\nFoundation model test results")
print("Training observations:", len(X_train))
print("Testing observations:", len(X_test))
print("Predictions:", predictions)
print("MAE:", mean_absolute_error(y_test, predictions))
print("Elapsed seconds:", round(elapsed, 2))

print("\nTabPFN test completed successfully.")
