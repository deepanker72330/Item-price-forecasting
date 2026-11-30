from django.db import models

# Create your models here.

class product(models.Model):

   username = models.CharField(max_length = 50)
   productName = models.CharField(max_length = 500)
   domain = models.CharField(max_length = 50)
   pid = models.CharField(max_length = 500)
   url = models.CharField(max_length = 10000, default="")
   details = models.JSONField(default=dict, blank=True)

   def __str__(self):
      return self.productName
   
class price(models.Model):

   domain = models.CharField(max_length = 50)
   pid = models.CharField(max_length = 500)
   price = models.DecimalField(max_digits=12, decimal_places=3, default=0)
   date = models.DateField(default = "2000-01-01")

   def __str__(self):
      return self.pid

   class Meta:
      db_table = "price"


class ProductForecast(models.Model):
   pid = models.CharField(max_length=500)
   date = models.DateField()
   predicted_price = models.DecimalField(max_digits=12, decimal_places=3)
   generated_at = models.DateTimeField()
   model_version = models.CharField(max_length=40, default="arima-1-0-0-v1")

   class Meta:
      constraints = [
         models.UniqueConstraint(fields=("pid", "date"), name="unique_product_forecast_date"),
      ]
      indexes = [models.Index(fields=("pid", "date"), name="forecast_pid_date_idx")]

   def __str__(self):
      return f"{self.pid} forecast for {self.date}"
