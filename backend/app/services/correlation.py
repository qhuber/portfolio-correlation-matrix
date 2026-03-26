import numpy as np
import pandas as pd
import logging

logger = logging.getLogger(__name__)


def compute_correlation_matrix(
    historical_closes: dict[str, list[float]],
) -> tuple[list[str], list[list[float]]]:
    """Compute pairwise Pearson correlation from daily closing prices.

    Returns (symbols, matrix) where matrix[i][j] is correlation between symbols[i] and symbols[j].
    """
    if len(historical_closes) < 2:
        symbols = list(historical_closes.keys())
        n = len(symbols)
        matrix = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
        return symbols, matrix

    # Build DataFrame — align by index, forward-fill missing
    df = pd.DataFrame(historical_closes)
    df = df.ffill().bfill()

    # Compute daily returns
    returns = df.pct_change().dropna()

    if returns.empty or len(returns) < 5:
        symbols = list(historical_closes.keys())
        n = len(symbols)
        matrix = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
        return symbols, matrix

    # Pearson correlation
    corr = returns.corr()
    symbols = list(corr.columns)
    matrix = corr.fillna(0).values.tolist()

    # Round values
    matrix = [[round(v, 4) for v in row] for row in matrix]

    return symbols, matrix
