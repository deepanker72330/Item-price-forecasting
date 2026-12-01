import React, { useEffect, useState } from "react";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import Typography from "@material-ui/core/Typography";
import { Link, Redirect, useHistory } from "react-router-dom";
import { Formik } from "formik";
import * as yup from "yup";
import axios from "axios";
import Loader from "../Loader/loader";
import { message } from 'antd';
import { SIGNUP_ENDPOINT } from '../../API';

const schema = yup.object().shape({
  username: yup.string().trim().email("Please enter a valid email").required("Email is required"),
  password: yup.string().min(8, "Use at least 8 characters").max(128, "Password is too long").required("Password is required"),
  password2: yup
    .string()
    .oneOf([yup.ref("password"), null], "Passwords must be same")
    .required(),
});

export default function Helper() {
  const history = useHistory();
  const [jwt, setjwt] = useState(false);
  const [load, setload] = useState(true);
  const gettoken = () => {
    let jwt = localStorage.getItem("jwt");
    setjwt(jwt);
  }
  useEffect(() => {
    gettoken();
    setload(false);
  }, []);
  if (load) {
    return (
      <div
        style={{
          alignItems: "center",
          justifyContent: "center",
          display: "flex",
          height: "100vh",
        }}
      >
        <Loader />
      </div>
    );
  } else {
    if (jwt) {
      return <Redirect to="/" />;
    } else {
      return (
        <div className="auth-form">
          <div className="auth-form-heading">
            <span className="auth-form-kicker">START SAVING SMARTER</span>
            <Typography variant="h4">Create your account</Typography>
            <p>Your wishlist and price insights, all in one place.</p>
          </div>
          <Formik
            initialValues={{ username: "", password: "", password2: "" }}
            onSubmit={async (values, { setFieldError }) => {
              try {
                await axios.post(SIGNUP_ENDPOINT, {
                  username: values.username.trim().toLowerCase(),
                  password: values.password,
                });
                message.success("Account created. Please sign in.");
                history.push("/login");
              } catch (error) {
                const data = error.response?.data;
                if (data?.username) {
                  setFieldError("username", Array.isArray(data.username) ? data.username[0] : data.username);
                  message.error("An account with this email already exists.");
                } else if (data?.password) {
                  setFieldError("password", Array.isArray(data.password) ? data.password.join(" ") : data.password);
                } else if (!error.response) {
                  message.error("Unable to reach the server. Check your connection and try again.");
                } else {
                  message.error(data?.detail || "Sign up failed. Please try again.");
                }
              }
            }}
            validationSchema={schema}
          >
            {(props) => (
              <form onSubmit={props.handleSubmit}>
                <TextField
                  variant="outlined"
                  margin="none"
                  required
                  fullWidth
                  value={props.values.username}
                  onChange={props.handleChange}
                  onBlur={props.handleBlur}
                  error={Boolean(props.touched.username && props.errors.username)}
                  id="username"
                  label="Email Address"
                  name="username"
                  autoComplete="email"
                  autoFocus
                />
                <Typography className="form-field-error">
                  {props.touched.username && props.errors.username}
                </Typography>
                <TextField
                  variant="outlined"
                  margin="none"
                  required
                  fullWidth
                  value={props.values.password}
                  onChange={props.handleChange}
                  onBlur={props.handleBlur}
                  error={Boolean(props.touched.password && props.errors.password)}
                  name="password"
                  label="Password"
                  type="password"
                  id="password"
                  autoComplete="current-password"
                />
                <Typography className="form-field-error">
                  {props.touched.password && props.errors.password}
                </Typography>
                <TextField
                  variant="outlined"
                  margin="none"
                  required
                  fullWidth
                  value={props.values.password2}
                  onChange={props.handleChange}
                  onBlur={props.handleBlur}
                  error={Boolean(props.touched.password2 && props.errors.password2)}
                  name="password2"
                  label="Confirm Password"
                  type="password"
                  id="password2"
                  autoComplete="current-password"
                />
                <Typography className="form-field-error">
                  {props.touched.password2 && props.errors.password2}
                </Typography>
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  color="primary"
                  disabled={props.isSubmitting}
                >
                  {props.isSubmitting ? "Creating account…" : "Sign Up"}
                </Button>
                <Typography variant="h4" style={{ fontSize: 15, marginTop: 5 }}>
                  Already have an account?{' '}
                  <Link to="/login" className="auth-link">
                    Sign in
                  </Link>
                </Typography>
              </form>
            )}
          </Formik>
        </div>
      );
    }
  }
}
