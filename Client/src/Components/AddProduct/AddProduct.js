import React from 'react';
import { Formik, ErrorMessage, Field, Form } from 'formik';
import * as Yup from 'yup';
import axios from 'axios';
import { Button, message, Tag } from 'antd';
import { LinkOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { GET_USER_ENDPOINT, WISHLIST_ENDPOINT } from '../../API';

const validationSchema = Yup.object({
  link: Yup.string().trim().required('Paste a product link to continue.').url('Enter a valid product URL.'),
});

const supportedRetailers = ['Amazon', 'Flipkart', 'Bewakoof', 'Snapdeal', 'Alibaba'];

export default function AddProduct({ onSuccess }) {
  const formSubmitHandler = async (values, { setSubmitting, resetForm }) => {
    try {
      const { data: users } = await axios.post(GET_USER_ENDPOINT, { token: localStorage.getItem('jwt') });
      await axios.post(WISHLIST_ENDPOINT, {
        url: values.link.trim(),
        username: users[0].username,
      });
      message.success('Product added to your wishlist.');
      resetForm();
      if (onSuccess) onSuccess();
    } catch (error) {
      if (error.response?.status === 401) return;
      if (error.response?.status === 409) {
        message.info('This product is already in your wishlist.');
      } else {
        message.error(error.response?.data?.detail || 'Could not add this product. Please check the link and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="add-product-content">
      <div className="add-product-modal-heading">
        <span className="modal-heading-icon"><LinkOutlined /></span>
        <div>
          <span className="auth-form-kicker">PRICE TRACKING</span>
          <h2>Add a product</h2>
          <p>Paste a product page link. We’ll collect its details and start tracking the price.</p>
        </div>
      </div>
      <Formik initialValues={{ link: '' }} onSubmit={formSubmitHandler} validationSchema={validationSchema}>
        {({ isSubmitting }) => (
          <Form className="add-product-form">
            <label htmlFor="product-link">Product URL</label>
            <div className="product-url-field">
              <LinkOutlined />
              <Field id="product-link" name="link" type="url" placeholder="https://www.amazon.in/product…" autoFocus />
            </div>
            <ErrorMessage name="link" component="div" className="product-url-error" />
            <div className="supported-retailers">
              <span>Supported stores</span>
              <div>{supportedRetailers.map((retailer) => <Tag key={retailer}>{retailer}</Tag>)}</div>
            </div>
            <div className="privacy-note"><SafetyCertificateOutlined /> Your wishlist is private to your account.</div>
            <Button type="primary" htmlType="submit" className="primary-action full-width-action" loading={isSubmitting}>
              {isSubmitting ? 'Checking product…' : 'Add to wishlist'}
            </Button>
          </Form>
        )}
      </Formik>
    </div>
  );
}
