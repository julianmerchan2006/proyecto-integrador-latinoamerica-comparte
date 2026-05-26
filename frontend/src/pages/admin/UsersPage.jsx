import { Link } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  deactivateUser,
  deleteUserPermanently,
  getUsers
} from '../../services/userService';

const ITEMS_PER_PAGE = 5;

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (value === 0) return;
    let start = 0;
    const step = Math.ceil(value / (800 / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{display}</span>;
}

export default function UsersPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.rol === 'superadmin';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModal, setDeleteModal] = useState({ show: false, user: null, type: '' });

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getUsers();
      setUsers(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUsers();
  }, [loadUsers]);

  const rolesDisponibles = useMemo(() => {
    const map = new Map();
    users.forEach(u => { if (u.rol?.id) map.set(u.rol.id, u.rol); });
    return Array.from(map.values());
  }, [users]);

  const paisesDisponibles = useMemo(() => {
    const map = new Map();
    users.forEach(u => { if (u.pais?.id) map.set(u.pais.id, u.pais); });
    return Array.from(map.values());
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const q = search.toLowerCase().trim();
      const matchesSearch = !q ||
        u.nombre?.toLowerCase().includes(q) ||
        u.apellido?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.username?.toLowerCase().includes(q);
      const matchesRole = !roleFilter || Number(u.rol?.id) === Number(roleFilter);
      const matchesCountry = !countryFilter || Number(u.pais?.id) === Number(countryFilter);
      const matchesEstado = !estadoFilter || u.estado === estadoFilter;
      return matchesSearch && matchesRole && matchesCountry && matchesEstado;
    });
  }, [users, search, roleFilter, countryFilter, estadoFilter]);

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, currentPage]);

  const totalActivos = users.filter(u => u.estado === 'activo').length;
  const totalInactivos = users.filter(u => u.estado === 'inactivo').length;
  const totalSuperadmin = users.filter(u => u.rol?.nombre === 'superadmin').length;

  function clearFilters() {
    setSearch('');
    setRoleFilter('');
    setCountryFilter('');
    setEstadoFilter('');
    setCurrentPage(1);
  }

  function getEstadoBadge(estado) {
    return estado === 'activo' ? 'status-badge status-published' : 'status-badge status-unpublished';
  }

  function openDeleteModal(user, type) {
    setDeleteModal({ show: true, user, type });
  }

  async function confirmAction() {
    if (!deleteModal.user) return;
    setMessage('');
    setError('');
    try {
      if (deleteModal.type === 'deactivate') {
        await deactivateUser(deleteModal.user.id);
        setMessage('Usuario desactivado correctamente');
      } else if (deleteModal.type === 'permanent') {
        await deleteUserPermanently(deleteModal.user.id);
        setMessage('Usuario eliminado definitivamente');
      }
      setDeleteModal({ show: false, user: null, type: '' });
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al procesar usuario');
    }
  }

  const metricCards = [
    { label: 'Total usuarios', value: users.length, icon: 'bi-people-fill', color: 'purple', sub: 'Registrados' },
    { label: 'Activos', value: totalActivos, icon: 'bi-check-circle-fill', color: 'green', sub: 'Con acceso' },
    { label: 'Inactivos', value: totalInactivos, icon: 'bi-person-x-fill', color: 'orange', sub: 'Deshabilitados' },
    { label: 'Superadmin', value: totalSuperadmin, icon: 'bi-shield-lock-fill', color: 'blue', sub: 'Máximo privilegio' }
  ];

  if (loading) {
    return (
      <div className="dashboard-wrapper">
        <div className="dashboard-loading">
          <div className="system-spinner" />
          <span className="dashboard-loading-text">Cargando usuarios...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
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

      <div className="dashboard-hero mb-4">
        <div>
          <span className="dashboard-label">👥 Gestión</span>
          <h1>Usuarios</h1>
          <p>Administra usuarios, roles, países y estados del CMS.</p>
        </div>
        <div className="dashboard-hero-icon">
          <i className="bi bi-people" />
        </div>
      </div>

      {isSuperAdmin && (
        <div className="mb-3 text-end">
          <Link to="/admin/users/create" className="btn btn-primary">
            <i className="bi bi-person-plus-fill me-2" /> Nuevo usuario
          </Link>
        </div>
      )}

      <div className="row g-3 mb-4">
        {metricCards.map((card, i) => (
          <div key={i} className="col-md-3">
            <div className="dashboard-metric-link">
              <div className="dashboard-card">
                <div className={`dashboard-card-icon ${card.color}`}>
                  <i className={`bi ${card.icon}`} />
                </div>
                <small>{card.label}</small>
                <h3><AnimatedNumber value={card.value} /></h3>
                <span>{card.sub}</span>
                <div className="dashboard-card-arrow">
                  <i className="bi bi-arrow-right" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card border-0 mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label">Buscar</label>
              <input
                className="form-control"
                value={search}
                onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                placeholder="Nombre, usuario o correo..."
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Rol</label>
              <select
                className="form-select"
                value={roleFilter}
                onChange={e => { setRoleFilter(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Todos</option>
                {rolesDisponibles.map(rol => (
                  <option key={rol.id} value={rol.id}>{rol.nombre}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">País</label>
              <select
                className="form-select"
                value={countryFilter}
                onChange={e => { setCountryFilter(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Todos</option>
                {paisesDisponibles.map(pais => (
                  <option key={pais.id} value={pais.id}>{pais.nombre}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">Estado</label>
              <select
                className="form-select"
                value={estadoFilter}
                onChange={e => { setEstadoFilter(e.target.value); setCurrentPage(1); }}
              >
                <option value="">Todos</option>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </div>
            <div className="col-md-1">
              <button className="btn btn-outline-secondary w-100" onClick={clearFilters} title="Limpiar filtros">
                <i className="bi bi-x-circle" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <span className="table-info-text">
              Mostrando <strong>{paginatedUsers.length}</strong> de <strong>{filteredUsers.length}</strong> resultado(s)
            </span>
            <span className="table-info-text">
              Página {currentPage} de {totalPages}
            </span>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><i className="bi bi-people" /></div>
              <h5 className="empty-state-title">Sin resultados</h5>
              <p className="empty-state-text">No hay usuarios que coincidan con los filtros.</p>
              <button className="btn btn-outline-secondary btn-sm" onClick={clearFilters}>Limpiar filtros</button>
            </div>
          ) : (
            <>
              <div className="modern-table-wrapper">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Usuario</th>
                      <th>Correo</th>
                      <th>Rol</th>
                      <th>País</th>
                      <th>Estado</th>
                      <th className="text-end">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedUsers.map(user => (
                      <tr key={user.id}>
                        <td>
                          <div className="news-title">#{user.id} {user.nombre} {user.apellido}</div>
                          <div className="news-slug">{user.username}</div>
                        </td>
                        <td>{user.email}</td>
                        <td><span className="country-pill">{user.rol?.nombre || 'Sin rol'}</span></td>
                        <td><span className="text-muted small">{user.pais?.nombre || 'Global'}</span></td>
                        <td><span className={getEstadoBadge(user.estado)}>{user.estado === 'activo' ? 'Activo' : 'Inactivo'}</span></td>
                        <td className="text-end">
                          <div className="table-actions">
                            <Link to={`/admin/users/${user.id}/edit`} className="btn btn-sm btn-outline-primary table-action-btn" title="Editar">
                              <i className="bi bi-pencil-square" />
                            </Link>
                            {isSuperAdmin && user.estado !== 'inactivo' && (
                              <button
                                className="btn btn-sm btn-outline-secondary table-action-btn"
                                onClick={() => openDeleteModal(user, 'deactivate')}
                                title="Desactivar"
                              >
                                <i className="bi bi-person-dash" />
                              </button>
                            )}
                            {isSuperAdmin && user.rol?.nombre !== 'superadmin' && (
                              <button
                                className="btn btn-sm btn-outline-danger table-action-btn"
                                onClick={() => openDeleteModal(user, 'permanent')}
                                title="Eliminar permanentemente"
                              >
                                <i className="bi bi-trash" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-center mt-4">
                <nav>
                  <ul className="pagination">
                    <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => setCurrentPage(p => p - 1)}>
                        <i className="bi bi-chevron-left" /> Anterior
                      </button>
                    </li>
                    {Array.from({ length: totalPages }, (_, i) => (
                      <li key={i + 1} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                        <button className="page-link" onClick={() => setCurrentPage(i + 1)}>{i + 1}</button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                      <button className="page-link" onClick={() => setCurrentPage(p => p + 1)}>
                        Siguiente <i className="bi bi-chevron-right" />
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal de confirmación */}
      {deleteModal.show && (
        <div className="custom-modal-backdrop">
          <div className="custom-modal">
            <div className="custom-modal-icon danger">
              <i className="bi bi-exclamation-triangle" />
            </div>
            <h5>
              {deleteModal.type === 'deactivate' ? 'Desactivar usuario' : 'Eliminar usuario'}
            </h5>
            <p>
              ¿Seguro que deseas {deleteModal.type === 'deactivate' ? 'desactivar' : 'eliminar definitivamente'} el usuario{' '}
              <strong>{deleteModal.user?.username}</strong>?
              {deleteModal.type === 'deactivate' && (
                <span className="d-block mt-2 small">El usuario podrá ser reactivado posteriormente.</span>
              )}
              {deleteModal.type === 'permanent' && (
                <span className="d-block mt-2 small text-danger">Esta acción no se puede deshacer.</span>
              )}
            </p>
            <div className="d-flex justify-content-end gap-2">
              <button className="btn btn-outline-secondary" onClick={() => setDeleteModal({ show: false, user: null, type: '' })}>
                Cancelar
              </button>
              <button className="btn btn-danger" onClick={confirmAction}>
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}