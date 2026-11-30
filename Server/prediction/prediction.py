import datetime as dt


def predictionFunc(train_data):
    """Forecast seven days with a lightweight autoregressive (AR(1)) model."""
    if not train_data:
        return []

    history = [float(detail['price']) for detail in train_data]
    last_day = train_data[-1]['date']
    predictions = []

    for _ in range(7):
        if len(history) < 2:
            forecast = history[-1]
        else:
            previous = history[:-1]
            following = history[1:]
            mean_previous = sum(previous) / len(previous)
            mean_following = sum(following) / len(following)
            variance = sum((value - mean_previous) ** 2 for value in previous)
            covariance = sum(
                (x - mean_previous) * (y - mean_following)
                for x, y in zip(previous, following)
            )
            coefficient = covariance / variance if variance else 0.0
            intercept = mean_following - coefficient * mean_previous
            forecast = max(0.0, intercept + coefficient * history[-1])

        predictions.append(forecast)
        history.append(forecast)

    return [
        {'date': last_day + dt.timedelta(days=index + 1), 'price': forecast}
        for index, forecast in enumerate(predictions)
    ]
