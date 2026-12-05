import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { authService } from "./authService.js";
import { loginStarted, loginSucceeded, loginFailed } from "./authSlice.js";
import { Button } from "../../components/Button/Button.jsx";
import { Input } from "../../components/Input/Input.jsx";
import { ErrorMessage } from "../../components/ErrorMessage/ErrorMessage.jsx";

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
    <main className="grid min-h-screen place-items-center bg-[linear-gradient(135deg,#eef3f0,#dfe8e3)] p-6" id="main-content">
      <section className="grid w-full max-w-[420px] gap-[18px] rounded-[14px] border border-[#d7dfda] bg-white p-[clamp(24px,6vw,40px)] shadow-[0_16px_40px_rgba(20,61,43,0.12)]" aria-labelledby="login-title">
        <div className="text-center text-lg font-black tracking-[0.12em] text-[#174d38]">MY BANK</div>
        <h1 className="m-0 text-center text-2xl font-bold text-[#173226]" id="login-title">Customer login</h1>
        <form className="grid gap-4" onSubmit={submit} noValidate>
          <Input id="customerId" label="Customer ID" placeholder="Enter your Customer ID" autoComplete="username" value={customerId} error={validation.customerId}
            onChange={(event) => setCustomerId(event.target.value)} />
          <div className="grid gap-1.5">
            <Input id="password" label="Password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} error={validation.password}
              onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className="justify-self-start cursor-pointer border-0 bg-transparent px-0 py-1 text-[#174d38] underline" aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? "Hide" : "Show"} password
            </button>
          </div>
          <ErrorMessage>{error}</ErrorMessage>
          <Button type="submit" loading={loading}>Log in</Button>
        </form>
        <p className="m-0 text-[#45554c]">New to My Bank? <Link className="font-bold text-[#174d38]" to="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
