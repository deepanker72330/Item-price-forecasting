import React from 'react';
import Helper from './Helper';
import AuthLayout from '../Theme/AuthLayout';

export default function Login() {
  return (
    <AuthLayout
      heading="Your next great deal starts here."
      description="Keep the products you love in one place, follow their prices, and buy when the moment feels right."
    >
      <Helper />
    </AuthLayout>
  );
}
