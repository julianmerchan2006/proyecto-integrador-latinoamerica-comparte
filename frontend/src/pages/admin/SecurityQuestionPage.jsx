import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';

export default function SecurityQuestionPage() {
  const { setSecurityQuestion, getMySecurityQuestion } = useAuth();

  const [form, setForm] = useState({
    pregunta: '',
    respuesta: ''
  });

  const [currentQuestion, setCurrentQuestion] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadCurrentQuestion() {
      try {
        const data = await getMySecurityQuestion();
        setCurrentQuestion(data?.pregunta_seguridad || '');
      } catch (err) {
        console.error(err.response?.data?.error || err.message);
      }
    }
    loadCurrentQuestion();
  }, [getMySecurityQuestion]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    try {
      await setSecurityQuestion(form.pregunta, form.respuesta);
      setCurrentQuestion(form.pregunta);
      setMessage('Pregunta de seguridad configurada correctamente');
      setForm({ pregunta: '', respuesta: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Error al configurar pregunta');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="dashboard-wrapper">
      {/* Mensajes flash */}
      {message && (
        <div className="alert alert-success alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {message}
          <button type="button" className="btn-close" onClick={() => setMessage('')} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      {/* Hero / Header */}
      <div className="dashboard-hero mb-4">
        <div>
          <span className="dashboard-label">🔐 Seguridad</span>
          <h1>Pregunta de seguridad</h1>
          <p>Configura una pregunta secreta para recuperar tu contraseña en caso de olvido.</p>
        </div>
        <div className="dashboard-hero-icon">
          <i className="bi bi-question-circle" />
        </div>
      </div>

      {/* Estado actual */}
      <div className="card border-0 mb-4">
        <div className="card-body">
          {currentQuestion ? (
            <div className="alert alert-info mb-0">
              <i className="bi bi-info-circle-fill me-2" />
              <strong>Pregunta actual:</strong>
              <br />
              {currentQuestion}
            </div>
          ) : (
            <div className="alert alert-warning mb-0">
              <i className="bi bi-exclamation-triangle-fill me-2" />
              No tienes una pregunta de seguridad configurada.
            </div>
          )}
        </div>
      </div>

      {/* Formulario */}
      <div className="card border-0">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">Nueva pregunta</label>
              <input
                className="form-control"
                name="pregunta"
                value={form.pregunta}
                onChange={handleChange}
                placeholder="¿Cuál es el nombre de tu primera mascota?"
                required
              />
              <small className="form-hint">Elige una pregunta cuya respuesta solo tú conozcas.</small>
            </div>

            <div className="mb-3">
              <label className="form-label">Nueva respuesta</label>
              <input
                className="form-control"
                name="respuesta"
                value={form.respuesta}
                onChange={handleChange}
                placeholder="Respuesta secreta"
                required
              />
              <small className="form-hint">La respuesta no distingue entre mayúsculas y minúsculas.</small>
            </div>

            <div className="mt-4">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <i className="bi bi-save me-2" />
                    Guardar pregunta
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}