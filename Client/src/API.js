import axios from 'axios';

const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

export const LOGIN_ENDPOINT = `${API_BASE_URL}/api/auth/login`;
export const SIGNUP_ENDPOINT = `${API_BASE_URL}/api/auth/register`;
export const PASSWORD_RESET_REQUEST_ENDPOINT = `${API_BASE_URL}/api/auth/password-reset/request`;
export const PASSWORD_RESET_CONFIRM_ENDPOINT = `${API_BASE_URL}/api/auth/password-reset/confirm`;
export const GET_USER_ENDPOINT = `${API_BASE_URL}/api/auth/user`;
export const WISHLIST_ENDPOINT = `${API_BASE_URL}/api/wishlist/`;
export const PREDICTION_ENDPOINT = `${API_BASE_URL}/api/predprices`;
export const PRICE_HISTORY_ENDPOINT = `${API_BASE_URL}/api/trackedprices`;
export const DELETE_WISHLIST_ENDPOINT = `${API_BASE_URL}/api/deleteWishlist`;

// A JWT can be present in localStorage after its one-hour expiry. Treat an
// authenticated API's 401 as a session expiry so every screen responds the
// same way instead of showing a page-specific load error.
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url === LOGIN_ENDPOINT;
    if (
      error.response?.status === 401 &&
      !isLoginRequest &&
      localStorage.getItem('jwt')
    ) {
      localStorage.removeItem('jwt');
      window.dispatchEvent(new Event('auth:session-expired'));
    }
    return Promise.reject(error);
  }
);
