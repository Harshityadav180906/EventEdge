import React, { useState } from "react";
import { supabase } from "../../config/supabaseClient";
import "./Login.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    // Verify these are strings and not empty
    console.log("Attempting login with:", email, password);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email, // Ensure 'email' is the variable holding the user's input
      password: password, // Ensure 'password' is the variable holding the user's input
    });

    if (error) {
      console.error("Login failed:", error.message);
      alert(error.message);
    } else {
      console.log("Login successful:", data);
    }
  };

  return (
    <div className="login-container">
      <form className="login-card" onSubmit={handleLogin}>
        <h2>EventEdge Login</h2>
        {error && <p className="error-msg">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button disabled={loading}>
          {loading ? "Logging in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
};

export default Login;
