from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('prediction', '0007_product_details'),
    ]

    operations = [
        migrations.CreateModel(
            name='ProductForecast',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('pid', models.CharField(max_length=500)),
                ('date', models.DateField()),
                ('predicted_price', models.DecimalField(decimal_places=3, max_digits=12)),
                ('generated_at', models.DateTimeField()),
                ('model_version', models.CharField(default='arima-1-0-0-v1', max_length=40)),
            ],
        ),
        migrations.AddConstraint(
            model_name='productforecast',
            constraint=models.UniqueConstraint(fields=('pid', 'date'), name='unique_product_forecast_date'),
        ),
        migrations.AddIndex(
            model_name='productforecast',
            index=models.Index(fields=['pid', 'date'], name='forecast_pid_date_idx'),
        ),
    ]
