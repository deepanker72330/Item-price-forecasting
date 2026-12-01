import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Input, message } from 'antd';
import { SearchOutlined, HeartOutlined } from '@ant-design/icons';
import Item from '../Item/Item';
import Loader from '../Loader/loader';
import { GET_USER_ENDPOINT, WISHLIST_ENDPOINT } from '../../API';

export default function Wishlist({ refreshKey = 0, onAddProduct }) {
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const jwtToken = localStorage.getItem('jwt');

    axios.post(GET_USER_ENDPOINT, { token: jwtToken })
      .then(({ data }) => axios.get(`${WISHLIST_ENDPOINT}?username=${encodeURIComponent(data[0].username)}`))
      .then(({ data }) => {
        if (!cancelled) setWishlist(data.map((item) => ({ ...item })));
      })
      .catch((error) => {
        if (!cancelled && error.response?.status !== 401) {
          message.error('Could not load your wishlist. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [refreshKey]);

  const filteredWishlist = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return wishlist;
    return wishlist.filter((item) =>
      [item.productName, item.domain, item.details?.brand, item.details?.category]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalizedQuery))
    );
  }, [query, wishlist]);

  const retailersTracked = new Set(wishlist.map((item) => item.domain)).size;

  if (loading) {
    return <div className="wishlist-loading"><Loader /></div>;
  }

  return (
    <section className="wishlist-page">
      <div className="wishlist-overview">
        <div className="overview-card overview-card-primary">
          <span className="overview-icon"><HeartOutlined /></span>
          <div><strong>{wishlist.length}</strong><span>Saved products</span></div>
        </div>
        <div className="overview-card">
          <span className="overview-icon overview-icon-trend">↗</span>
          <div><strong>{retailersTracked}</strong><span>Retailers tracked</span></div>
        </div>
        <div className="overview-tip"><span>✦</span><p>Good timing beats impulse buying. Keep tracking your prices.</p></div>
      </div>

      <div className="wishlist-toolbar">
        <div>
          <h2>Your saved products</h2>
          <p>{wishlist.length ? 'Prices and product details, all in one place.' : 'Start with a product you have your eye on.'}</p>
        </div>
        <Input
          className="wishlist-search"
          prefix={<SearchOutlined />}
          placeholder="Search your wishlist"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          allowClear
          aria-label="Search your wishlist"
        />
      </div>

      {wishlist.length === 0 ? (
        <div className="empty-wishlist">
          <span className="empty-wishlist-icon"><HeartOutlined /></span>
          <h3>Your wishlist is waiting</h3>
          <p>Add a product URL and we’ll start keeping an eye on its price.</p>
          <button type="button" className="primary-action-button" onClick={onAddProduct}>Add your first product</button>
        </div>
      ) : filteredWishlist.length === 0 ? (
        <div className="empty-search"><h3>No matches found</h3><p>Try another product name or retailer.</p></div>
      ) : (
        <div className="wishlist-grid-container">
          {filteredWishlist.map((wishItem) => (
            <Item
              key={wishItem.pid}
              {...wishItem}
              onDelete={() => setWishlist((items) => items.filter((item) => item.pid !== wishItem.pid))}
            />
          ))}
        </div>
      )}
    </section>
  );
}
