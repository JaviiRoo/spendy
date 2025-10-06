import React, { useEffect, useRef, useState } from 'react'
import api from '../api'
import { Link } from 'react-router-dom'

export default function UserSelector({ onChange }) {
  const [users, setUsers] = useState([])
  const [current, setCurrent] = useState(() => {
    const s = localStorage.getItem('currentUserId')
    return s ? Number(s) : null
  })
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    fetchUsers()
    const onDocClick = (e) => {
      if (!e.target.closest('.user-dropdown') && !e.target.closest('.user-trigger')) setOpen(false)
    }
    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, []) // eslint-disable-line

  async function fetchUsers() {
    try {
      const r = await api.get('/users')
      setUsers(r.data || [])
    } catch (err) {
      console.error('No se pudieron cargar usuarios', err)
    }
  }

  function setCurrentAndNotify(id) {
    setCurrent(id)
    localStorage.setItem('currentUserId', id)
    if (onChange) onChange(id)
  }

  function handleSelectChange(e) {
    const id = e.target.value ? Number(e.target.value) : null
    setCurrentAndNotify(id)
  }

  function avatarUrl(u) {
    if (!u || !u.avatarFilename) return null
    const base = api.defaults.baseURL.replace('/api','')
    return `${base}/api/users/${u.id}/avatar?t=${u.avatarFilename}`
  }

  async function handleUse(userId) {
    setCurrentAndNotify(userId)
    setOpen(false)
  }

  async function onChangeFile(e) {
    const f = e.target.files[0]
    const uid = e.target.dataset?.userid || fileRef.current?.dataset?.userid
    e.target.value = null
    if (!f || !uid) return
    setLoading(true)
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(f)
      })
      await api.post(`/users/${uid}/avatarBase64`, { data: dataUrl, filename: f.name })
      await fetchUsers()
      setTimeout(() => setCurrent(prev => prev), 200)
    } catch (err) {
      console.error('Error subiendo avatar', err)
      alert('Error subiendo avatar (ver consola)')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(userId) {
    if (!window.confirm('¿Eliminar este perfil? Se eliminarán sus datos (esto no borra gastos).')) return
    try {
      await api.delete(`/users/${userId}`)
      const cur = Number(localStorage.getItem('currentUserId'))
      if (cur === userId) {
        localStorage.removeItem('currentUserId')
        if (onChange) onChange(null)
        setCurrent(null)
      }
      await fetchUsers()
      setOpen(false)
    } catch (err) {
      console.error('Error eliminando usuario', err)
      alert('Error eliminando perfil (ver consola)')
    }
  }

  const currentUser = users.find(u => u.id === current)

  return (
    <div className="relative flex items-center">
      {/* Trigger del selector */}
      <button
        className="user-trigger flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors duration-200 border border-transparent hover:border-slate-200"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        {/* Avatar */}
        <div className="relative">
          {currentUser && currentUser.avatarFilename ? (
            <img 
              src={avatarUrl(currentUser)} 
              alt={currentUser.name} 
              className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
              onError={(e) => { e.target.style.display = 'none' }} 
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center text-white font-semibold text-lg border-2 border-white shadow-sm">
              {currentUser ? currentUser.name[0].toUpperCase() : 'U'}
            </div>
          )}
          
          {/* Indicador de estado */}
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
        </div>

        {/* Información del usuario - Solo en desktop */}
        <div className="hidden md:flex flex-col text-left">
          <span className="text-sm font-semibold text-slate-900">
            {currentUser ? currentUser.name : 'Sin perfil'}
          </span>
          <span className="text-xs text-slate-500">
            {currentUser ? (currentUser.email || 'Sin email') : 'Selecciona perfil'}
          </span>
        </div>

        {/* Icono de flecha */}
        <svg 
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Selector móvil (oculto en desktop) */}
      <select 
        value={current || ''} 
        onChange={handleSelectChange} 
        className="block md:hidden border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ml-2"
      >
        <option value="">Seleccionar perfil</option>
        {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>

      {/* Panel desplegable */}
      {open && (
        <div className="user-dropdown absolute right-0 top-14 w-80 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden animate-slide-up">
          {/* Header con usuario actual */}
          <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-cyan-50">
            <div className="flex items-center gap-3">
              {currentUser && currentUser.avatarFilename ? (
                <img 
                  src={avatarUrl(currentUser)} 
                  alt="avatar" 
                  className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm"
                  onError={(e) => { e.target.style.display = 'none' }}
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center text-white font-semibold text-xl border-2 border-white shadow-sm">
                  {currentUser ? currentUser.name[0].toUpperCase() : 'U'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-slate-900 truncate">
                  {currentUser ? currentUser.name : 'Sin perfil seleccionado'}
                </div>
                <div className="text-sm text-slate-600 truncate">
                  {currentUser ? (currentUser.email || 'Sin email') : 'Selecciona o crea un perfil'}
                </div>
              </div>
            </div>
          </div>

          {/* Lista de usuarios */}
          <div className="max-h-64 overflow-y-auto p-2">
            {users.length === 0 ? (
              <div className="text-center py-6 text-slate-500">
                <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <p className="text-sm">No hay perfiles disponibles</p>
              </div>
            ) : (
              users.map(u => (
                <div 
                  key={u.id} 
                  className={`
                    flex items-center justify-between p-3 rounded-lg transition-colors duration-150
                    ${u.id === current 
                      ? 'bg-blue-50 border border-blue-200' 
                      : 'hover:bg-slate-50'
                    }
                  `}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {u.avatarFilename ? (
                      <img 
                        src={avatarUrl(u)} 
                        alt={u.name} 
                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                        onError={(e) => { e.target.style.display = 'none' }}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-r from-slate-400 to-slate-500 flex items-center justify-center text-white font-semibold text-sm border border-slate-200">
                        {u.name ? u.name[0].toUpperCase() : 'U'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-slate-900 truncate">{u.name}</div>
                      <div className="text-xs text-slate-500 truncate">{u.email || 'Sin email'}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button 
                      onClick={() => handleUse(u.id)}
                      className={`
                        px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                        ${u.id === current
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                        }
                      `}
                    >
                      {u.id === current ? 'Actual' : 'Usar'}
                    </button>
                    
                    <button 
                      onClick={() => {
                        if (fileRef.current) {
                          fileRef.current.dataset.userid = u.id
                          fileRef.current.click()
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Cambiar avatar"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Acciones */}
          <div className="p-4 border-t border-slate-200 bg-slate-50">
            <div className="flex flex-col sm:flex-row gap-3">
              <Link 
                to="/profile" 
                className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Gestionar perfiles
              </Link>

              {currentUser && (
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      if (fileRef.current) {
                        fileRef.current.dataset.userid = currentUser.id
                        fileRef.current.click()
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Avatar
                  </button>
                  <button 
                    onClick={() => handleDelete(currentUser.id)}
                    className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Eliminar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Input oculto para subir archivos */}
      <input 
        ref={fileRef} 
        type="file" 
        accept="image/*" 
        style={{ display: 'none' }} 
        onChange={onChangeFile} 
      />
    </div>
  )
}