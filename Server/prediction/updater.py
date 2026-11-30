import logging

from django.utils import timezone
from prediction.models import price, product
from core.tracker import parseProductPage

logger = logging.getLogger(__name__)


def updatePrice():
    today = timezone.localdate()
    seen_pids = set()
    updated = 0
    failed = 0

    for item in product.objects.all().iterator():
        if item.pid in seen_pids:
            continue
        seen_pids.add(item.pid)
        try:
            details = parseProductPage(item.url)
            price.objects.update_or_create(
                pid=item.pid,
                date=today,
                defaults={'domain': item.domain, 'price': details['price']},
            )
            updated += 1
        except Exception:
            # Keep one retailer failure from preventing updates for other products.
            logger.exception('Price refresh failed for product ID %s', item.pid)
            failed += 1

    return {'updated': updated, 'failed': failed}
