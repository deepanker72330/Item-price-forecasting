import React, { useEffect, useState } from "react";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import Typography from "@material-ui/core/Typography";
import { Link, Redirect } from "react-router-dom";
import axios from "axios";
import { Formik } from "formik";
import * as yup from "yup";
import Loader from "../Loader/loader";
import { message } from "antd";
import { LOGIN_ENDPOINT } from "../../API";

const schema = yup.object().shape({
  username: yup.string().email("Enter a valid email address").required("Email is required"),
  password: yup.string().required("Password is required"),
});

function loginError(error) {
  if (!error.response) return "Unable to reach the server. Check your connection and try again.";
  if (error.response.status === 401) return "Invalid email or password.";
  if (error.response.status === 400) return "Enter your email and password.";
  return error.response.data?.detail || "Sign in failed. Please try again.";
}

export default function Helper() {
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setToken(localStorage.getItem("jwt"));
    setLoading(false);
  }, []);

  if (loading) {
    return <div style={{ alignItems: "center", justifyContent: "center", display: "flex", height: "100vh" }}><Loader /></div>;
  }
  if (token) return <Redirect to="/" />;

  return (
    <div className="auth-form">
      <div className="auth-form-heading">
        <span className="auth-form-kicker">WELCOME BACK</span>
        <Typography variant="h4">Sign in</Typography>
        <p>Pick up right where your wishlist left off.</p>
      </div>
      <Formik
        initialValues={{ username: "", password: "" }}
        validationSchema={schema}
        onSubmit={async (values) => {
          try {
            const response = await axios.post(LOGIN_ENDPOINT, {
              username: values.username.trim().toLowerCase(),
              password: values.password,
            });
            localStorage.setItem("jwt", response.data);
            setToken(response.data);
          } catch (error) {
            message.error(loginError(error));
          }
        }}
      >
        {(props) => (
          <form onSubmit={props.handleSubmit}>
            <TextField
              variant="outlined" margin="normal" required fullWidth
              value={props.values.username} onChange={props.handleChange} onBlur={props.handleBlur}
              id="username" label="Email Address" name="username" autoComplete="email" autoFocus
              error={Boolean(props.touched.username && props.errors.username)}
              helperText={props.touched.username && props.errors.username}
            />
            <TextField
              variant="outlined" margin="normal" required fullWidth
              value={props.values.password} onChange={props.handleChange} onBlur={props.handleBlur}
              name="password" label="Password" type="password" id="password" autoComplete="current-password"
              error={Boolean(props.touched.password && props.errors.password)}
              helperText={props.touched.password && props.errors.password}
            />
            <Button type="submit" fullWidth variant="contained" color="primary" disabled={props.isSubmitting}>
              {props.isSubmitting ? "Signing in…" : "Sign in"}
            </Button>
            <Typography variant="body2" style={{ fontSize: 14, marginTop: 12, textAlign: "right" }}>
              <Link to="/forgot-password" className="auth-link">Forgot password?</Link>
            </Typography>
            <Typography variant="h4" style={{ fontSize: 15, marginTop: 5 }}>
              Don’t have an account? <Link to="/signup" className="auth-link">Create an account</Link>
            </Typography>
          </form>
        )}
      </Formik>
    </div>
  );
}
