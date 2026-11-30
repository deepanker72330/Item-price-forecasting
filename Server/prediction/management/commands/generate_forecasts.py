import logging
from decimal import Decimal, InvalidOperation

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from prediction.models import ProductForecast, price, product
from prediction.prediction import predictionFunc


logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Generate and store seven-day ARIMA forecasts for tracked products.'

    def handle(self, *args, **options):
        pids = product.objects.order_by().values_list('pid', flat=True).distinct()
        generated = 0
        skipped = 0
        failed = 0

        for pid in pids.iterator():
            history = list(
                price.objects.filter(pid=pid)
                .order_by('date', 'id')
                .values('date', 'price')
            )
            if not history:
                skipped += 1
                continue

            try:
                predictions = predictionFunc(history)
                generated_at = timezone.now()
                forecast_rows = []
                for item in predictions:
                    value = Decimal(str(item['price'])).quantize(Decimal('0.001'))
                    if not value.is_finite():
                        raise ValueError('Forecast contains a non-finite price')
                    forecast_rows.append(ProductForecast(
                        pid=pid,
                        date=item['date'],
                        predicted_price=max(Decimal('0'), value),
                        generated_at=generated_at,
                    ))

                if len(forecast_rows) != 7:
                    raise ValueError(f'Expected 7 forecast rows, received {len(forecast_rows)}')

                with transaction.atomic():
                    ProductForecast.objects.filter(pid=pid).delete()
                    ProductForecast.objects.bulk_create(forecast_rows)
                generated += 1
            except (ArithmeticError, InvalidOperation, KeyError, TypeError, ValueError):
                logger.exception('Forecast generation failed for product ID %s', pid)
                failed += 1
            except Exception:
                # Isolate model or database problems for this product, so the rest
                # of the wishlist still receives forecasts.
                logger.exception('Unexpected forecast failure for product ID %s', pid)
                failed += 1

        summary = f'Forecasts generated: {generated}; skipped: {skipped}; failed: {failed}.'
        self.stdout.write(self.style.SUCCESS(summary) if not failed else self.style.WARNING(summary))
        if failed:
            raise SystemExit(1)
