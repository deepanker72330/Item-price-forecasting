from django.shortcuts import render
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from core.tracker import parseProductPage
import requests
import jwt
import datetime
import logging
import re
from urllib.parse import urlsplit
from . models import product, price
from . serializers import PriceSerializer, ProductSerializer
from django.core import serializers
from django.utils.crypto import constant_time_compare
from django.utils import timezone
from django.db import transaction
from . prediction import predictionFunc
import os

logger = logging.getLogger(__name__)

# Create your views here.
class ProductView(APIView):
    queryset = product.objects.all()

    serializer_class = ProductSerializer

    def get(self, request):
        products = list(product.objects.filter(username=request.GET.get('username')))
        latest_prices = {}
        for row in price.objects.filter(pid__in=[item.pid for item in products]).order_by('pid', '-date'):
            latest_prices.setdefault(row.pid, float(row.price))
        mydetail = [{
            "username": item.username,
            "productName": item.productName,
            "domain": item.domain,
            "pid": item.pid,
            "url": item.url,
            "details": item.details or {},
            "currentPrice": latest_prices.get(item.pid),
        } for item in products]
        return Response(mydetail)

    def post(self, request):
        reqdata = request.data
        url = str(reqdata['url'])
        username = reqdata['username']
        try:
            trackerObj = parseProductPage(url)
        except requests.HTTPError as error:
            error_message = str(error)
            status_match = re.search(r"\b([1-5]\d{2})\b", error_message)
            response = getattr(error, "response", None)
            retailer_status = (
                response.status_code if response is not None
                else status_match.group(1) if status_match
                else None
            )
            error_reason = error_message.split(" for url:", 1)[0][:120]
            logger.warning(
                "%s HTTP error for host=%s status=%s reason=%s",
                "Scraping provider" if getattr(error, "scraper_provider", False) else "Retailer",
                urlsplit(url).hostname,
                retailer_status or "unavailable",
                error_reason,
            )
            if getattr(error, "scraper_provider", False):
                detail = "The scraping service could not fetch this product page (HTTP {}).".format(retailer_status or "unknown")
            elif retailer_status == 429:
                detail = "The retailer is rate-limiting requests from Vercel. Configure ZENROWS_API_KEY in the backend environment to fetch through a scraping relay."
            elif retailer_status:
                detail = "The retailer rejected the product-page request (HTTP {}).".format(retailer_status)
            else:
                detail = "The retailer request failed before an HTTP status was available."
            return Response(
                {"detail": detail},
                status=(status.HTTP_503_SERVICE_UNAVAILABLE if retailer_status == 429 and not getattr(error, "scraper_provider", False) else status.HTTP_502_BAD_GATEWAY),
            )
        except requests.RequestException:
            return Response(
                {"detail": "Could not reach the retailer product page."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except ValueError as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        data = {
            "username": username,
            "productName": trackerObj['productName'].replace("\n", "").replace("\t", ""),
            "domain": trackerObj['domain'],
            "pid": trackerObj['pid'],
            "url": url,
            "details": trackerObj.get('details', {}),
        }
        if len(product.objects.filter(username=data['username']).filter(pid=data['pid'])) > 0:
            return Response("Product Already in wishlist", status=status.HTTP_409_CONFLICT)

        serializer = ProductSerializer(data=data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            serializer.save()
            price.objects.update_or_create(
                pid=data['pid'],
                date=timezone.localdate(),
                defaults={'domain': data['domain'], 'price': trackerObj['price']},
            )
        response_data = dict(serializer.data)
        response_data['currentPrice'] = float(trackerObj['price'])
        return Response(response_data, status=status.HTTP_201_CREATED)


class DeleteView(APIView):
    queryset = product.objects.all()

    serializer_class = ProductSerializer

    def post(self, request):
        reqdata = request.data
        print(reqdata)
        username = reqdata['username']
        pid = reqdata['pid']
        product.objects.filter(pid=pid).filter(username=username).delete()

        if (len(product.objects.filter(pid=pid)) == 0):
            price.objects.filter(pid=pid).delete()

        return Response("test response")


def makeDateArray():
    import datetime

    today = datetime.datetime.now()
    today += datetime.timedelta(1)
    d2 = today.strftime("%B %d")


class TrackedPriceView(APIView):
    queryset = price.objects.all()

    serializer_class = PriceSerializer

    def get(self, request):
        mydetail = [{"date": detail.date, "price": detail.price}
                    for detail in price.objects.filter(pid=(request.GET.get('pid')))]
        return Response(mydetail)


class PredictedPriceView(APIView):
    queryset = price.objects.all()

    serializer_class = PriceSerializer

    def get(self, request):
        mydetail = [{"date": detail.date, "price": detail.price}
                    for detail in price.objects.filter(pid=(request.GET.get('pid')))]
        collectedPrices = []
        for priceObj in mydetail:
            collectedPrices.append(priceObj["price"])
        predictedPrices = predictionFunc(mydetail)
        # predObj = [ {"price": detail.price}
        # for detail in predictedPrices]
        return Response(predictedPrices)


class CronUpdatePricesView(APIView):
    authentication_classes = []
    permission_classes = []

    def get(self, request):
        expected_secret = os.getenv('CRON_SECRET', '')
        authorization = request.headers.get('Authorization', '')
        supplied_secret = authorization.removeprefix('Bearer ').strip()
        if not expected_secret or not constant_time_compare(supplied_secret, expected_secret):
            return Response({'detail': 'Unauthorized'}, status=status.HTTP_401_UNAUTHORIZED)

        from .updater import updatePrice
        return Response(updatePrice())
