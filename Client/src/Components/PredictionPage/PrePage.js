import React, { useEffect, useMemo, useState } from 'react';
import { Button, Empty, Tabs, message } from 'antd';
import { Link, Redirect, useLocation } from 'react-router-dom';
import axios from 'axios';
import Loader from '../Loader/loader';
import LineChart from '../LineChart/LineChart';
import { GET_USER_ENDPOINT, PREDICTION_ENDPOINT, PRICE_HISTORY_ENDPOINT } from '../../API';

const { TabPane } = Tabs;

export default function PrePage() {
  const location = useLocation();
  const product = location.state;
  const [loading, setLoading] = useState(true);
  const [timeline, setTimeline] = useState([]);
  const [dataset, setDataset] = useState([]);
  const [isPredictionTab, setIsPredictionTab] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!product?.pid) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');

    const loadData = async () => {
      try {
        await axios.post(GET_USER_ENDPOINT, { token: localStorage.getItem('jwt') });
        const endpoint = isPredictionTab ? PREDICTION_ENDPOINT : PRICE_HISTORY_ENDPOINT;
        const { data } = await axios.get(`${endpoint}?pid=${encodeURIComponent(product.pid)}`);
        if (cancelled) return;
        const points = Array.isArray(data) ? data : [];
        setTimeline(points.map((point) => point.date));
        setDataset(points.map((point) => Number(point.price)));
      } catch (requestError) {
        if (!cancelled && requestError.response?.status !== 401) {
          setError(requestError.response?.data?.detail || 'We could not load this price data. Please try again.');
          message.error('Could not load price data. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => { cancelled = true; };
  }, [isPredictionTab, product?.pid]);

  const minIndex = useMemo(() => {
    if (!dataset.length) return 0;
    return dataset.reduce((min, price, index) => price < dataset[min] ? index : min, 0);
  }, [dataset]);
  const currentPrice = Number(product?.currentPrice || dataset[0] || 0);
  const lowPrice = dataset.length ? Math.min(...dataset) : 0;
  const savings = currentPrice > 0 && lowPrice > 0 ? Math.max(0, currentPrice - lowPrice) : 0;
  const formatPrice = (price) => price > 0
    ? `₹${price.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
    : '—';

  if (!localStorage.getItem('jwt')) return <Redirect to="/login" />;
  if (!product?.pid) return <Redirect to="/" />;

  return (
    <section className="forecast-page">
      <div className="forecast-product-card">
        <div className="forecast-product-main">
          {product.imageUrl ? <img src={product.imageUrl} alt="" /> : <div className="forecast-product-placeholder">W</div>}
          <div>
            <span className="eyebrow">{product.domain || 'TRACKED PRODUCT'}</span>
            <h2>{product.productName || 'Your tracked product'}</h2>
            <span className="forecast-current-price">Current price <strong>{formatPrice(currentPrice)}</strong></span>
          </div>
        </div>
        <Button className="secondary-action">
          <a href={product.url} target="_blank" rel="noreferrer">View retailer page</a>
        </Button>
      </div>

      {loading ? (
        <div className="forecast-loading"><Loader /></div>
      ) : error ? (
        <div className="forecast-empty"><Empty description={error} /><Link to="/">Back to wishlist</Link></div>
      ) : dataset.length === 0 ? (
        <div className="forecast-empty"><Empty description="There isn’t enough price data to show a forecast yet." /><Link to="/">Back to wishlist</Link></div>
      ) : (
        <>
          <div className="forecast-metrics">
            <article className="metric-card">
              <span>Current price</span><strong>{formatPrice(currentPrice)}</strong><small>Latest tracked price</small>
            </article>
            <article className="metric-card metric-card-accent">
              <span>Forecast low</span><strong>{formatPrice(lowPrice)}</strong><small>Estimated lowest point</small>
            </article>
            <article className="metric-card">
              <span>Potential savings</span><strong>{savings > 0 ? formatPrice(savings) : '—'}</strong><small>Compared with today</small>
            </article>
          </div>

          <div className="forecast-content-grid">
            <section className="forecast-chart-card">
              <div className="forecast-chart-heading">
                <div><h3>Price trend</h3><p>{isPredictionTab ? 'Historical prices and predicted movement' : 'Recorded price changes over time'}</p></div>
                <Tabs activeKey={isPredictionTab ? 'forecast' : 'history'} onChange={(key) => setIsPredictionTab(key === 'forecast')}>
                  <TabPane tab="Forecast" key="forecast" />
                  <TabPane tab="History" key="history" />
                </Tabs>
              </div>
              <div className="forecast-chart-area">
                <LineChart
                  dataSet={dataset}
                  legend={isPredictionTab ? 'Predicted price' : 'Recorded price'}
                  timeLine={timeline}
                  width={780}
                  height={330}
                />
              </div>
            </section>
            <aside className="buy-insight-card">
              <span className="insight-orb">✦</span>
              <span className="eyebrow">WISHIMART INSIGHT</span>
              <h3>{minIndex === 0 ? 'Looks like a good time.' : 'A little patience could pay off.'}</h3>
              <p>{minIndex === 0
                ? 'The forecast starts near its lowest point. If the price feels right, this may be a good moment to buy.'
                : `The lowest forecast point is around ${minIndex} days into the outlook. Keep tracking before you decide.`}</p>
              {savings > 0 && <div className="insight-savings">Potential savings <strong>{formatPrice(savings)}</strong></div>}
              <Link to="/" className="insight-back-link">Back to your wishlist</Link>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
