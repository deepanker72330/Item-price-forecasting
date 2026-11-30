import datetime as dt

from statsmodels.tsa.arima.model import ARIMA


def predictionFunc(train_data):
    """Forecast the next seven days from the tracked price history."""
    if not train_data:
        return []

    history = [float(detail['price']) for detail in train_data]
    last_day = train_data[-1]['date']
    predictions = []

    for _ in range(7):
        model = ARIMA(history, order=(1, 0, 0))
        model_fit = model.fit()
        forecast = float(model_fit.forecast(steps=1)[0])
        predictions.append(forecast)
        history.append(forecast)

    return [
        {'date': last_day + dt.timedelta(days=index + 1), 'price': forecast}
        for index, forecast in enumerate(predictions)
    ]
