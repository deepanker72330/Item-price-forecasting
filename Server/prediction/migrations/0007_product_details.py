from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('prediction', '0006_merge_20210423_1853'),
    ]

    operations = [
        migrations.AddField(
            model_name='product',
            name='details',
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
