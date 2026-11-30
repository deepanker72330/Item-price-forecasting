import React, { useEffect, useState } from "react";
import Box from "@material-ui/core/Box";
import Avatar from "@material-ui/core/Avatar";
import LockOutlinedIcon from "@material-ui/icons/LockOutlined";
import { makeStyles } from "@material-ui/core/styles";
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

const useStyles = makeStyles((theme) => ({
  avatarClass: { margin: "auto", backgroundColor: "#3f50b5" },
  signintext: {
    textAlign: "center", textTransform: "capitalize", fontWeight: "bold",
    fontSize: theme.spacing(3), margin: theme.spacing(2),
  },
  lastintext: { color: "blue", fontSize: theme.spacing(1.9), textDecoration: "underline" },
  maincontainer: {
    width: theme.spacing(60), padding: theme.spacing(5), margin: "auto",
    marginTop: theme.spacing(25), justifyContent: "center", alignItems: "center",
  },
}));

function loginError(error) {
  if (!error.response) return "Unable to reach the server. Check your connection and try again.";
  if (error.response.status === 401) return "Invalid email or password.";
  if (error.response.status === 400) return "Enter your email and password.";
  return error.response.data?.detail || "Sign in failed. Please try again.";
}

export default function Helper() {
  const classes = useStyles();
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
    <Box boxShadow={5} className={classes.maincontainer}>
      <Avatar className={classes.avatarClass}><LockOutlinedIcon /></Avatar>
      <Typography variant="h4" className={classes.signintext}>Sign in</Typography>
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
              <Link to="/forgot-password" className={classes.lastintext}>Forgot password?</Link>
            </Typography>
            <Typography variant="h4" style={{ fontSize: 15, marginTop: 5 }}>
              Don't have an account? <Link to="/signup" className={classes.lastintext}>Sign up</Link>
            </Typography>
          </form>
        )}
      </Formik>
    </Box>
  );
}
