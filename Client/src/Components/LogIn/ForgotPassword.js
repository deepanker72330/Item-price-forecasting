import React, { useState } from "react";
import Box from "@material-ui/core/Box";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import Typography from "@material-ui/core/Typography";
import { Link, useHistory } from "react-router-dom";
import { Formik } from "formik";
import * as yup from "yup";
import axios from "axios";
import { message } from "antd";
import { makeStyles } from "@material-ui/core/styles";
import {
  PASSWORD_RESET_CONFIRM_ENDPOINT,
  PASSWORD_RESET_REQUEST_ENDPOINT,
} from "../../API";

const requestSchema = yup.object({
  email: yup.string().email("Enter a valid email address").required("Email is required"),
});

const confirmSchema = yup.object({
  email: yup.string().email().required(),
  code: yup.string().matches(/^\d{6}$/, "Enter the 6-digit code").required("Code is required"),
  new_password: yup.string().min(8, "Use at least 8 characters").max(128, "Password is too long").required("New password is required"),
  confirm_password: yup.string().oneOf([yup.ref("new_password")], "Passwords must match").required("Confirm your password"),
});

const useStyles = makeStyles((theme) => ({
  container: {
    width: "min(100% - 32px, 480px)",
    padding: theme.spacing(4),
    margin: "auto",
    marginTop: theme.spacing(14),
    boxSizing: "border-box",
  },
  title: { textAlign: "center", fontWeight: "bold", marginBottom: theme.spacing(1) },
  helper: { textAlign: "center", color: "#52616b", marginBottom: theme.spacing(2) },
  link: { display: "block", textAlign: "center", marginTop: theme.spacing(2) },
}));

export default function ForgotPassword() {
  const classes = useStyles();
  const history = useHistory();
  const [step, setStep] = useState("request");

  return (
    <Box boxShadow={5} className={classes.container}>
      <Typography variant="h5" className={classes.title}>Reset your password</Typography>
      <Typography className={classes.helper}>
        {step === "request"
          ? "We’ll email a one-time code if an account exists for that address."
          : "Enter the 6-digit code from your email and choose a new password."}
      </Typography>
      <Formik
        initialValues={{ email: "", code: "", new_password: "", confirm_password: "" }}
        validationSchema={step === "request" ? requestSchema : confirmSchema}
        onSubmit={async (values, { setFieldError }) => {
          try {
            if (step === "request") {
              const response = await axios.post(PASSWORD_RESET_REQUEST_ENDPOINT, {
                email: values.email.trim().toLowerCase(),
              });
              setStep("confirm");
              message.info(response.data?.detail || "If an account exists, a code has been sent.");
              return;
            }

            await axios.post(PASSWORD_RESET_CONFIRM_ENDPOINT, {
              email: values.email.trim().toLowerCase(),
              code: values.code,
              new_password: values.new_password,
            });
            localStorage.removeItem("jwt");
            message.success("Password reset. Please sign in with your new password.");
            history.push("/login");
          } catch (error) {
            const data = error.response?.data;
            if (data?.new_password) {
              setFieldError("new_password", Array.isArray(data.new_password) ? data.new_password.join(" ") : data.new_password);
            } else {
              message.error(data?.detail || "Password reset failed. Please try again.");
            }
          }
        }}
      >
        {(form) => (
          <form onSubmit={form.handleSubmit}>
            <TextField
              fullWidth required margin="normal" variant="outlined" type="email"
              id="email" name="email" label="Email address" autoComplete="email"
              value={form.values.email} onChange={form.handleChange} onBlur={form.handleBlur}
              disabled={step === "confirm"}
              error={Boolean(form.touched.email && form.errors.email)}
              helperText={form.touched.email && form.errors.email}
            />
            {step === "confirm" && <>
              <TextField
                fullWidth required margin="normal" variant="outlined" id="code" name="code"
                label="6-digit code" autoComplete="one-time-code" inputProps={{ maxLength: 6, inputMode: "numeric" }}
                value={form.values.code} onChange={form.handleChange} onBlur={form.handleBlur}
                error={Boolean(form.touched.code && form.errors.code)}
                helperText={form.touched.code && form.errors.code}
              />
              <TextField
                fullWidth required margin="normal" variant="outlined" type="password"
                id="new_password" name="new_password" label="New password" autoComplete="new-password"
                value={form.values.new_password} onChange={form.handleChange} onBlur={form.handleBlur}
                error={Boolean(form.touched.new_password && form.errors.new_password)}
                helperText={form.touched.new_password && form.errors.new_password}
              />
              <TextField
                fullWidth required margin="normal" variant="outlined" type="password"
                id="confirm_password" name="confirm_password" label="Confirm new password" autoComplete="new-password"
                value={form.values.confirm_password} onChange={form.handleChange} onBlur={form.handleBlur}
                error={Boolean(form.touched.confirm_password && form.errors.confirm_password)}
                helperText={form.touched.confirm_password && form.errors.confirm_password}
              />
            </>}
            <Button type="submit" fullWidth variant="contained" color="primary" disabled={form.isSubmitting}>
              {form.isSubmitting ? "Please wait…" : step === "request" ? "Send code" : "Reset password"}
            </Button>
            <Link to="/login" className={classes.link}>Back to sign in</Link>
          </form>
        )}
      </Formik>
    </Box>
  );
}
