import React from 'react';
import Helper from './Helper';
import AuthLayout from '../Theme/AuthLayout';

export default function Signup() {
  return (
    <AuthLayout
      heading="Build a wishlist that pays off."
      description="Save products from your favorite stores and get a clearer picture of when to buy."
    >
      <Helper />
    </AuthLayout>
  );
}
