import { useState } from 'react';
import api from '../../services/api';
import './login.css';
import logo from '../../assets/logo-punto-electric.jpg';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const { data } = await api.post('/login', { email, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('usuario', JSON.stringify(data.usuario));
      onLogin(data.usuario);
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo iniciar sesión');
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="lg-page">
      <section className="lg-brand">
        <svg className="lg-arcs" viewBox="0 0 600 800" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
          <g fill="none" stroke="#fff" strokeWidth="1">
            <circle cx="620" cy="820" r="180" />
            <circle cx="620" cy="820" r="280" />
            <circle cx="620" cy="820" r="380" />
            <circle cx="620" cy="820" r="480" />
            <circle cx="620" cy="820" r="580" />
            <circle cx="620" cy="820" r="680" />
          </g>
        </svg>

        <div className="lg-brand-body">
          <h1>Hola, bienvenido al Sistema de Punto Electric</h1>
          <p>
            Controla tu stock, registra cada entrada y salida, 
            registra tus ventas y mantén tu informacion segura en un solo lugar.
          </p>
        </div>
      </section>

      <section className="lg-side">
        <form className="lg-form" onSubmit={handleSubmit}>
          <img src={logo} alt="Punto Electric" className="lg-logo" />

          <h2>Bienvenido de nuevo</h2>
          <p className="lg-sub">Ingresa con tu cuenta para continuar</p>

          {error && (
            <div className="lg-error" role="alert">
              {error}
            </div>
          )}

          <label className="lg-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </label>

          <label className="lg-field">
            <span>Contraseña</span>
            <input
              type={mostrar ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <label className="lg-check">
            <input
              type="checkbox"
              checked={mostrar}
              onChange={(e) => setMostrar(e.target.checked)}
            />
            Mostrar contraseña
          </label>

          <button type="submit" className="lg-btn" disabled={cargando}>
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </section>
    </main>
  );
}