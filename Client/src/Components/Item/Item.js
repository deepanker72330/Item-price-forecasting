import React from "react";
import { Button, Tag, message } from "antd";
import { Link } from "react-router-dom";
import alibaba from "../../common/images/ali.png";
import amazon from "../../common/images/ama.png";
import flipkart from "../../common/images/fl.png";
import bewakoof from "../../common/images/bew.png";
import snapdeal from "../../common/images/snap.jpeg";
import { DELETE_WISHLIST_ENDPOINT, GET_USER_ENDPOINT } from "../../API";
import axios from "axios";

const retailerImage = (domain) => ({
  flipkart,
  amazon,
  alibaba,
  bewakoof,
  snapdeal,
}[domain]);

const deleteItemHandler = async (productID, onDelete) => {
  try {
    const { data } = await axios.post(GET_USER_ENDPOINT, { token: localStorage.getItem("jwt") });
    await axios.post(DELETE_WISHLIST_ENDPOINT, { username: data[0].username, pid: productID });
    message.success("Item deleted");
    if (onDelete) onDelete();
  } catch (error) {
    if (error.response?.status !== 401) {
      message.error(error.response?.data?.detail || "Could not delete this product");
    }
  }
};

const formatPrice = (price, domain) => {
  if (price === undefined || price === null || price === "") return null;
  const amount = Number(price).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return domain === "alibaba" ? amount : `₹${amount}`;
};

export default function Item(props) {
  const details = props.details || {};
  const specifications = Array.isArray(details.specifications) ? details.specifications : [];
  const productImage = details.imageUrl || retailerImage(props.domain);
  const currentPrice = formatPrice(props.currentPrice, props.domain);

  return (
    <article className="wish-card">
      <div className="product-card-heading">
        <img
          className="product-card-image"
          src={productImage}
          alt={props.productName}
          onError={(event) => { event.currentTarget.src = retailerImage(props.domain); }}
        />
        <div className="product-card-title">
          <Tag className="retailer-tag">{props.domain}</Tag>
          <div className="productname">{props.productName}</div>
          {currentPrice && <div className="product-current-price"><span>Current price</span><strong>{currentPrice}</strong></div>}
        </div>
      </div>

      {(details.brand || details.category) && (
        <div className="product-card-tags">
          {details.brand && <Tag>{details.brand}</Tag>}
          {details.category && <Tag>{details.category}</Tag>}
        </div>
      )}

      {details.description && <p className="product-description">{details.description}</p>}

      {specifications.length > 0 && (
        <section className="product-spec-section">
          <h4>Product specifications</h4>
          <div className="product-spec-grid">
            {specifications.slice(0, 8).map((specification, index) => (
              <div className="product-spec-tile" key={`${specification.name}-${index}`}>
                <span>{specification.name}</span>
                <strong>{specification.value}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="product-card-actions">
        <Button className="secondary-action">
          <a href={props.url} target="_blank" rel="noreferrer">Go to retailer</a>
        </Button>
        <Button type="primary" className="primary-action">
          <Link to={{ pathname: "/predict", state: {
            pid: props.pid,
            url: props.url,
            productName: props.productName,
            currentPrice: props.currentPrice,
            domain: props.domain,
            imageUrl: details.imageUrl,
          } }}>
            Predict price
          </Link>
        </Button>
        <Button className="quiet-action" onClick={() => deleteItemHandler(props.pid, props.onDelete)}>
          Remove
        </Button>
      </div>
    </article>
  );
}
