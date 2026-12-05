import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/Button/Button.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { authService } from "./authService.js";
import styles from "./Registration.module.css";

export function Registration() {
  const [values, setValues] = useState({ firstName: "", lastName: "", email: "", password: "", confirmPassword: "" });
  const [validation, setValidation] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [customer, setCustomer] = useState(null);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextValidation = {};
    if (!values.firstName.trim()) nextValidation.firstName = "First name is required";
    if (!values.lastName.trim()) nextValidation.lastName = "Last name is required";
    if (!values.email.trim()) nextValidation.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextValidation.email = "Enter a valid email address";
    if (values.password.length < 12) nextValidation.password = "Password must be at least 12 characters";
    if (values.password.length > 128) nextValidation.password = "Password must be 128 characters or fewer";
    if (!values.confirmPassword) nextValidation.confirmPassword = "Please confirm your password";
    else if (values.confirmPassword !== values.password) nextValidation.confirmPassword = "Passwords do not match";
    setValidation(nextValidation);
    setError("");
    if (Object.keys(nextValidation).length) return;

    setLoading(true);
    try {
      const response = await authService.register({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email.trim(),
        password: values.password
      });
      setCustomer(response.data.data);
      setValues({ firstName: "", lastName: "", email: "", password: "", confirmPassword: "" });
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.page} id="main-content">
      <section className={styles.card} aria-labelledby="registration-title">
        <div className={styles.brand}>MY BANK</div>
        {customer ? (
          <div className={styles.success} role="status">
            <h1 id="registration-title">Account created</h1>
            <p>Your Customer ID is <strong>{customer.customerId}</strong>. Keep it safe; you’ll need it to log in.</p>
            <Link to="/login">Go to login</Link>
          </div>
        ) : (
          <>
            <h1 id="registration-title">Create your account</h1>
            <form onSubmit={submit} noValidate>
              <Input id="firstName" label="First name" autoComplete="given-name" maxLength={50} value={values.firstName} error={validation.firstName} onChange={update("firstName")} />
              <Input id="lastName" label="Last name" autoComplete="family-name" maxLength={50} value={values.lastName} error={validation.lastName} onChange={update("lastName")} />
              <Input id="email" label="Email" type="email" autoComplete="email" maxLength={254} value={values.email} error={validation.email} onChange={update("email")} />
              <Input id="registrationPassword" label="Password" type="password" autoComplete="new-password" hint="Use at least 12 characters." value={values.password} error={validation.password} onChange={update("password")} />
              <Input id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" value={values.confirmPassword} error={validation.confirmPassword} onChange={update("confirmPassword")} />
              <ErrorMessage>{error}</ErrorMessage>
              <Button type="submit" loading={loading}>Create account</Button>
            </form>
            <p className={styles.footer}>Already have an account? <Link to="/login">Log in</Link></p>
          </>
        )}
      </section>
    </main>
  );
}
