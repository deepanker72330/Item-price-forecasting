import React, { useState } from 'react';
import { Modal } from 'antd';
import { Redirect, useHistory } from 'react-router-dom';
import AddProduct from '../AddProduct/AddProduct';
import AppShell from '../Theme/AppShell';
import PrePage from './PrePage';

export default function PredictionPage() {
  const [addProductOpen, setAddProductOpen] = useState(false);
  const history = useHistory();

  if (!localStorage.getItem('jwt')) return <Redirect to="/login" />;

  return (
    <>
      <AppShell
        active="prediction"
        title="Price forecast"
        subtitle="Use the price trend to decide whether to buy now or wait."
        onAddProduct={() => setAddProductOpen(true)}
      >
        <PrePage />
      </AppShell>
      <Modal
        visible={addProductOpen}
        onCancel={() => setAddProductOpen(false)}
        footer={null}
        title={null}
        width={560}
        destroyOnClose
        className="add-product-modal"
      >
        <AddProduct onSuccess={() => history.replace('/')} />
      </Modal>
    </>
  );
}
