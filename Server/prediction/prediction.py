import datetime as dt
import logging
import math

logger = logging.getLogger(__name__)


def predictionFunc(train_data):
    """Forecast seven days with the project's ARIMA(1, 0, 0) model.

    Called only by the scheduled worker; statsmodels is intentionally a
    worker-only dependency and is imported lazily here.
    """
    if not train_data:
        return []

    history = [float(detail['price']) for detail in train_data]
    last_day = train_data[-1]['date']

    if len(history) < 3:
        # ARIMA cannot be estimated reliably from one or two observations.
        predictions = [history[-1]] * 7
    else:
        from statsmodels.tsa.arima.model import ARIMA

        try:
            fitted_model = ARIMA(history, order=(1, 0, 0)).fit()
            predictions = [float(value) for value in fitted_model.forecast(steps=7)]
            if not all(math.isfinite(value) for value in predictions):
                raise ValueError("ARIMA returned a non-finite forecast")
            predictions = [max(0.0, value) for value in predictions]
        except Exception:
            logger.exception("ARIMA fit failed; using the latest observed price")
            predictions = [history[-1]] * 7

    return [
        {'date': last_day + dt.timedelta(days=index + 1), 'price': forecast}
        for index, forecast in enumerate(predictions)
    ]
