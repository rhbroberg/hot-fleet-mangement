import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/auth/login', {
      method: 'POST',
      body: new URLSearchParams({ username, password }),
    });
    if (resp.ok) navigate('/');
    else alert('login failed');
  };

  return (
    <div className="login">
      <h2>Login</h2>
      <form onSubmit={submit}>
        <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="username" />
        <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="password" />
        <button type="submit">Login</button>
      </form>
      <p>
        <a href="/auth/google">Sign in with Google</a>
      </p>
    </div>
  );
}
