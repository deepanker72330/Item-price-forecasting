import React, { useState } from 'react';
import { Modal } from 'antd';
import { Redirect } from 'react-router-dom';
import AddProduct from '../AddProduct/AddProduct';
import Wishlist from '../Whislist/wishlist';
import AppShell from '../Theme/AppShell';

export default function MainPage() {
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  if (!localStorage.getItem('jwt')) return <Redirect to="/login" />;

  const handleAdded = () => {
    setAddProductOpen(false);
    setRefreshKey((value) => value + 1);
  };

  return (
    <>
      <AppShell
        active="wishlist"
        title="My wishlist"
        subtitle="Keep an eye on the things you love. We’ll help you find the right time to buy."
        onAddProduct={() => setAddProductOpen(true)}
      >
        <Wishlist refreshKey={refreshKey} onAddProduct={() => setAddProductOpen(true)} />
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
        <AddProduct onSuccess={handleAdded} />
      </Modal>
    </>
  );
}
