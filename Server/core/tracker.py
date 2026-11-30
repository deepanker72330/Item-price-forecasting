# import required files and modules

import requests
from bs4 import BeautifulSoup
import json
import re
import os
from url_parser import parse_url, get_url, get_base_url


def getJsonLdProduct(soup):
    """Return the first Product name and offer price from JSON-LD, if present."""
    scripts = soup.find_all("script", type="application/ld+json")
    for script in scripts:
        try:
            payload = json.loads(script.string or script.get_text())
        except (TypeError, ValueError):
            continue

        pending = payload if isinstance(payload, list) else [payload]
        while pending:
            item = pending.pop(0)
            if isinstance(item, list):
                pending.extend(item)
                continue
            if not isinstance(item, dict):
                continue

            item_type = item.get("@type", [])
            if isinstance(item_type, str):
                item_type = [item_type]
            if "Product" in item_type:
                offers = item.get("offers", {})
                if isinstance(offers, list):
                    offers = offers[0] if offers else {}
                if isinstance(offers, dict):
                    offer_price = offers.get("price")
                    if offer_price is None:
                        price_spec = offers.get("priceSpecification", {})
                        if isinstance(price_spec, dict):
                            offer_price = price_spec.get("price")
                    if item.get("name") and offer_price is not None:
                        return item["name"], offer_price

            graph = item.get("@graph", [])
            if isinstance(graph, (list, dict)):
                pending.extend(graph if isinstance(graph, list) else [graph])

    return None


def _iter_json_ld_products(soup):
    """Yield Product objects from JSON-LD blocks, including @graph entries."""
    for script in soup.find_all("script", type="application/ld+json"):
        try:
            payload = json.loads(script.string or script.get_text())
        except (TypeError, ValueError):
            continue

        pending = payload if isinstance(payload, list) else [payload]
        while pending:
            item = pending.pop(0)
            if isinstance(item, list):
                pending.extend(item)
                continue
            if not isinstance(item, dict):
                continue
            item_type = item.get("@type", [])
            if isinstance(item_type, str):
                item_type = [item_type]
            if "Product" in item_type:
                yield item
            graph = item.get("@graph", [])
            if isinstance(graph, (list, dict)):
                pending.extend(graph if isinstance(graph, list) else [graph])


def _text(value):
    if isinstance(value, dict):
        value = value.get("name") or value.get("value") or value.get("url") or ""
    if isinstance(value, list):
        value = ", ".join(filter(None, (_text(item) for item in value)))
    return re.sub(r"\s+", " ", str(value or "")).strip()


def getProductDetails(soup):
    """Extract safe, display-ready product metadata and specifications."""
    details = {"description": "", "brand": "", "category": "", "imageUrl": "", "specifications": []}
    product_data = next(_iter_json_ld_products(soup), {})
    details["description"] = _text(product_data.get("description"))[:1200]
    details["brand"] = _text(product_data.get("brand"))[:120]
    details["category"] = _text(product_data.get("category"))[:160]
    image = product_data.get("image")
    if isinstance(image, list):
        image = image[0] if image else ""
    details["imageUrl"] = _text(image)[:1000]

    if not details["description"]:
        for selector, attribute in (("meta[property='og:description']", "content"), ("meta[name='description']", "content")):
            tag = soup.select_one(selector)
            if tag and tag.get(attribute):
                details["description"] = _text(tag.get(attribute))[:1200]
                break
    detail_sections = soup.select(
        "[data-testid='pdp-details-section'], #productDescription, "
        "#productDescription_feature_div, [class*='product-detail'], [id*='product-detail']"
    )
    if not details["description"] and detail_sections:
        details["description"] = _text(detail_sections[0].get_text(" ", strip=True))[:1200]
    if not details["imageUrl"]:
        image_tag = soup.select_one("meta[property='og:image']")
        if image_tag:
            details["imageUrl"] = _text(image_tag.get("content"))[:1000]
    if not details["brand"]:
        brand_tag = soup.select_one("[itemprop='brand'], [data-testid*='brand']")
        if brand_tag:
            details["brand"] = _text(brand_tag.get("content") or brand_tag.get_text(" ", strip=True))[:120]

    specs = []
    additional_properties = product_data.get("additionalProperty", []) or []
    if isinstance(additional_properties, dict):
        additional_properties = [additional_properties]
    for property_item in additional_properties:
        if isinstance(property_item, dict):
            name = _text(property_item.get("name"))
            value = _text(property_item.get("value"))
            if name and value:
                specs.append((name, value))

    spec_selectors = (
        "#productDetails_techSpec_section_1 tr",
        "#productDetails_detailBullets_sections1 tr",
        "#technicalSpecifications_section_1 tr",
        "#productOverview_feature_div tr",
        "table._14cfVK tr",
        "[class*='specification'] tr",
        "[id*='specification'] tr",
        "[data-testid*='specification'] tr",
        "[data-testid*='detail'] tr",
    )
    for row in soup.select(",".join(spec_selectors)):
        cells = row.find_all(["th", "td"], recursive=False)
        if len(cells) >= 2:
            name, value = _text(cells[0].get_text(" ", strip=True)), _text(cells[1].get_text(" ", strip=True))
            if name and value and len(name) <= 100:
                specs.append((name, value))

    for section in detail_sections:
        terms = section.find_all("dt")
        for term in terms:
            definition = term.find_next_sibling("dd")
            if definition:
                name, value = _text(term.get_text(" ", strip=True)), _text(definition.get_text(" ", strip=True))
                if name and value:
                    specs.append((name, value))
        for row in section.select("li, p"):
            text = _text(row.get_text(" ", strip=True))
            if ":" in text:
                name, value = (_text(part) for part in text.split(":", 1))
                if name and value and len(name) <= 80:
                    specs.append((name, value))

    for list_item in soup.select("#detailBullets_feature_div li, [class*='specification'] li, [data-testid*='specification'] li"):
        parts = [_text(part.get_text(" ", strip=True)) for part in list_item.find_all(["span", "strong", "b"], recursive=True)]
        parts = [part for part in parts if part]
        if len(parts) >= 2:
            specs.append((parts[0].rstrip(":"), parts[-1]))

    seen = set()
    for name, value in specs:
        key = name.casefold()
        if key not in seen and name != value:
            seen.add(key)
            details["specifications"].append({"name": name[:100], "value": value[:240]})
        if len(details["specifications"]) >= 16:
            break
    return details


def parsePrice(price_text):
    match = re.search(r"\d[\d,]*(?:\.\d+)?", str(price_text or ""))
    if not match:
        raise ValueError("Could not find a numeric product price")
    return float(match.group(0).replace(",", ""))


def getFlipkartProduct(soup, url_object):
    product_data = getJsonLdProduct(soup)
    if product_data:
        pname, price = product_data
    else:
        price_obj = soup.select_one("._30jeq3._16Jk6d")
        name_obj = soup.select_one("span.B_NuCI") or soup.find("h1")
        if price_obj is None or name_obj is None:
            raise ValueError("Could not find Flipkart product details in the page")
        pname = name_obj.get_text(" ", strip=True)
        price = price_obj.get_text(" ", strip=True)

    val = {
        "price": parsePrice(price),
        "pid": url_object.query.get("pid", url_object.file),
        "productName": pname.strip(),
    }
    return val


def getBewakoofProduct(soup, url_object):
    title_obj = (
        soup.find(id="testProName")
        or soup.select_one('[data-testid="product-name"]')
        or soup.select_one('[data-testid="product-title"]')
        or soup.select_one('span[class~="lg:w-full"]')
        or soup.find("h1")
    )
    if title_obj is None:
        title_meta = soup.find("meta", property="og:title")
        title = title_meta.get("content", "").strip() if title_meta else ""
    else:
        title = title_obj.get_text(" ", strip=True)

    price_obj = (
        soup.select_one('[data-testid="current-price"]')
        or soup.find(id="testNetProdPrice")
    )
    price_text = price_obj.get_text(" ", strip=True) if price_obj else ""
    price_match = re.search(r"\d[\d,]*(?:\.\d+)?", price_text)

    if not title:
        raise ValueError("Could not find the product name on the Bewakoof page")
    if not price_match:
        raise ValueError("Could not find the current price on the Bewakoof page")

    price = float(price_match.group(0).replace(",", ""))
    val = {"price": price, "pid": title, "productName": title}
    return val


def getAlibabaProduct(soup, url_object):
    price = soup.find("span", {"class": "pre-inquiry-price"}).get_text()
    name = soup.find("h1", {"class": "module-pdp-title"}).get_text()
    val = {"price": float(price[1:]), "pid": name, "productName": name}
    return val


def getSnapdealProduct(soup, url_object):
    pid = url_object.file
    name = soup.find("h1", {"class": "pdp-e-i-head"}).get_text()
    price = soup.find("span", {"class": "payBlkBig"}).get_text()
    val = {"price": float(price), "pid": pid, "productName": name}
    return val


def getAmazonProduct(soup, url_object):
    product_data = getJsonLdProduct(soup)
    if product_data:
        name, price = product_data
    else:
        name_obj = soup.find(id="productTitle") or soup.select_one("h1#title")
        price_obj = (
            soup.select_one("#corePriceDisplay_desktop_feature_div .a-offscreen")
            or soup.find(id="priceblock_dealprice")
            or soup.find(id="priceblock_ourprice")
            or soup.find(id="price_inside_buybox")
            or soup.select_one(".a-price .a-offscreen")
        )
        if name_obj is None or price_obj is None:
            raise ValueError(
                "Amazon did not return product details; its validation page may be blocking this request"
            )
        name = name_obj.get_text(" ", strip=True)
        price = price_obj.get_text(" ", strip=True)

    val = {
        "price": parsePrice(price),
        "pid": url_object.dir,
        "productName": name.strip(),
    }
    return val


def fetchProductPage(URL, headers):
    """Fetch a product page directly, or through ZenRows when configured."""
    zenrows_api_key = os.getenv("ZENROWS_API_KEY")
    if zenrows_api_key:
        response = requests.get(
            "https://api.zenrows.com/v1/",
            params={
                "apikey": zenrows_api_key,
                "url": URL,
                "mode": "auto",
                "proxy_country": "in",
            },
            timeout=(5, 25),
        )
        try:
            response.raise_for_status()
        except requests.HTTPError as error:
            # Let the API distinguish a provider error from a retailer block.
            error.scraper_provider = True
            raise
        return response

    response = requests.get(URL, headers=headers, timeout=(5, 20))
    response.raise_for_status()
    return response


def parseProductPage(URL):
    headers = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-IN,en;q=0.9',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
    }
    page = fetchProductPage(URL, headers)

    URL_OBJECT = get_url(URL)
    domain = URL_OBJECT.domain
    soup = BeautifulSoup(page.content, 'html.parser')

    if(domain == 'flipkart'):
        ret = getFlipkartProduct(soup, URL_OBJECT)
        ret['domain'] = domain
        ret['details'] = getProductDetails(soup)
        return ret

    elif(domain == 'bewakoof'):
        ret = getBewakoofProduct(soup, URL_OBJECT)
        ret['domain'] = domain
        ret['details'] = getProductDetails(soup)
        return ret

    elif(domain == 'alibaba'):
        ret = getAlibabaProduct(soup, URL_OBJECT)
        ret['domain'] = domain
        ret['details'] = getProductDetails(soup)
        return ret

    elif(domain == 'snapdeal'):
        ret = getSnapdealProduct(soup, URL_OBJECT)
        ret['domain'] = domain
        ret['details'] = getProductDetails(soup)
        return ret

    elif(domain == 'amazon'):
        ret = getAmazonProduct(soup, URL_OBJECT)
        ret['domain'] = domain
        ret['details'] = getProductDetails(soup)
        return ret

    else:
        raise ValueError("This retailer is not supported yet")
