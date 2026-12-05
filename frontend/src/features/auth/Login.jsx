import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { authService } from "./authService.js";
import { loginStarted, loginSucceeded, loginFailed } from "./authSlice.js";
import { Button } from "../../components/Button/Button.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";
import styles from "./Login.module.css";

export function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);
  const [customerId, setCustomerId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [validation, setValidation] = useState({});

  const submit = async (event) => {
    event.preventDefault();
    const nextValidation = {};
    if (!customerId.trim()) nextValidation.customerId = "Customer ID is required";
    if (!password) nextValidation.password = "Password is required";
    setValidation(nextValidation);
    if (Object.keys(nextValidation).length) return;

    dispatch(loginStarted());
    try {
      const response = await authService.login(customerId, password);
      dispatch(loginSucceeded(response.data.data));
      navigate("/accounts", { replace: true });
    } catch (requestError) {
      dispatch(loginFailed(requestError.message));
    } finally {
      setPassword("");
    }
  };

  return (
    <main className={styles.page} id="main-content">
      <section className={styles.card} aria-labelledby="login-title">
        <div className={styles.brand}>MY BANK</div>
        <h1 id="login-title">Customer login</h1>
        <form onSubmit={submit} noValidate>
          <Input id="customerId" label="Customer ID" autoComplete="username" value={customerId} error={validation.customerId}
            onChange={(event) => setCustomerId(event.target.value)} />
          <div className={styles.passwordRow}>
            <Input id="password" label="Password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} error={validation.password}
              onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className={styles.toggle} aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? "Hide" : "Show"} password
            </button>
          </div>
          <ErrorMessage>{error}</ErrorMessage>
          <Button type="submit" loading={loading}>Log in</Button>
        </form>
        <p className={styles.footer}>New to My Bank? <Link to="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
