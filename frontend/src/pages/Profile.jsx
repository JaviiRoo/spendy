import React, { useEffect, useState } from 'react'
import api from '../api'

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function Profile(){
  const [users, setUsers] = useState([])
  const [form, setForm] = useState({ name:'', email:'', monthlyBudget:'', file: null })
  const [loading, setLoading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)

  useEffect(()=> {
    fetchUsers()
    return () => { if(previewUrl) URL.revokeObjectURL(previewUrl) }
  }, []) // eslint-disable-line

  async function fetchUsers() {
    try {
      const r = await api.get('/users')
      setUsers(r.data || [])
    } catch (e) {
      console.error('Error cargando usuarios', e)
    }
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  function handleFileChange(e) {
    const f = e.target.files[0]
    setForm(prev => ({ ...prev, file: f }))
    if (f) {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(URL.createObjectURL(f))
    } else {
      if (previewUrl) { URL.revokeObjectURL(previewUrl); setPreviewUrl(null) }
    }
  }

  async function createUser(e) {
    e.preventDefault()
    if (!form.name) { alert('El nombre es obligatorio'); return }
    setLoading(true)
    try {
      const payload = {
        name: form.name,
        email: form.email || null,
        monthlyBudget: form.monthlyBudget ? Number(form.monthlyBudget) : null
      }
      const res = await api.post('/users', payload)
      const saved = res.data

      if (form.file) {
        const dataUrl = await fileToBase64(form.file)
        await api.post(`/users/${saved.id}/avatarBase64`, {
          data: dataUrl,
          filename: form.file.name
        })
      }

      await fetchUsers()
      setForm({ name:'', email:'', monthlyBudget:'', file: null })
      if (previewUrl) { URL.revokeObjectURL(previewUrl); setPreviewUrl(null) }
      alert('Perfil creado correctamente')
    } catch (err) {
      console.error('Error creando perfil', err)
      alert('Error creando perfil (ver consola)')
    } finally {
      setLoading(false)
    }
  }

  async function uploadAvatar(userId, file) {
    if (!file) return
    setLoading(true)
    try {
      const dataUrl = await fileToBase64(file)
      await api.post(`/users/${userId}/avatarBase64`, { data: dataUrl, filename: file.name })
      await fetchUsers()
      alert('Avatar actualizado correctamente')
    } catch (err) {
      console.error('Error subiendo avatar', err)
      alert('Error subiendo avatar (ver consola)')
    } finally {
      setLoading(false)
    }
  }

  function avatarUrl(u) {
    if (!u || !u.avatarFilename) return null
    const base = api.defaults.baseURL.replace('/api','')
    return `${base}/api/users/${u.id}/avatar?t=${u.avatarFilename}`
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-900">Gestión de Perfiles</h1>
        <p className="text-slate-600 mt-2">Administra los perfiles de usuario y sus configuraciones</p>
      </div>

      {/* Formulario de Creación */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Crear Nuevo Perfil</h2>
        
        <form onSubmit={createUser} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Nombre <span className="text-red-500">*</span>
              </label>
              <input 
                name="name" 
                value={form.name} 
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="Nombre del perfil"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Email</label>
              <input 
                name="email" 
                type="email"
                value={form.email} 
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="email@ejemplo.com"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Presupuesto Mensual</label>
              <input 
                name="monthlyBudget" 
                type="number"
                step="0.01"
                value={form.monthlyBudget} 
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Avatar Upload */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Avatar del Perfil</label>
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="flex-1">
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange}
                  className="w-full px-3 py-2 text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition-colors"
                />
                <p className="text-xs text-slate-500 mt-2">
                  Formatos soportados: JPG, PNG, WEBP. Recomendado: 1:1 ratio.
                </p>
              </div>
              
              {previewUrl && (
                <div className="flex-shrink-0">
                  <p className="text-xs text-slate-500 mb-2 font-medium text-center">Vista previa:</p>
                  <div className="relative">
                    <img 
                      src={previewUrl} 
                      alt="Vista previa del avatar" 
                      className="w-20 h-20 rounded-full object-cover border-2 border-blue-200 shadow-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full md:w-auto inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-medium rounded-lg shadow-sm hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Creando Perfil...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Crear Perfil
              </>
            )}
          </button>
        </form>
      </div>

      {/* Lista de Perfiles Existentes */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-slate-900">Perfiles Existentes</h2>
          <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-sm font-medium">
            {users.length} {users.length === 1 ? 'perfil' : 'perfiles'}
          </span>
        </div>

        {users.length === 0 ? (
          <div className="text-center py-8">
            <svg className="w-16 h-16 mx-auto text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <h3 className="text-lg font-medium text-slate-900 mb-2">No hay perfiles</h3>
            <p className="text-slate-600">Crea tu primer perfil para comenzar a gestionar gastos.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {users.map(u => (
              <div key={u.id} className="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors duration-200">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    {u.avatarFilename ? (
                      <img 
                        src={avatarUrl(u)} 
                        alt="Avatar" 
                        className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm"
                        onError={(e)=>{e.target.style.display='none'; e.target.nextSibling.style.display='flex'}}
                      />
                    ) : null}
                    <div className={`w-14 h-14 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center text-white font-semibold text-lg ${u.avatarFilename ? 'hidden' : 'flex'}`}>
                      {u.name ? u.name[0].toUpperCase() : 'U'}
                    </div>
                  </div>
                  
                  <div>
                    <div className="font-semibold text-slate-900">{u.name}</div>
                    <div className="text-sm text-slate-600 flex items-center gap-2 mt-1">
                      {u.email && (
                        <>
                          <span>{u.email}</span>
                          <span>•</span>
                        </>
                      )}
                      <span>
                        {u.monthlyBudget 
                          ? `Presupuesto: ${new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(u.monthlyBudget)}` 
                          : 'Sin presupuesto'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => { 
                      localStorage.setItem('currentUserId', u.id); 
                      window.location.reload(); 
                    }}
                    className="inline-flex items-center px-4 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 hover:border-green-300 transition-all duration-200"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Usar
                  </button>

                  <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 hover:border-blue-300 transition-all duration-200">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Cambiar Avatar
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(ev)=> uploadAvatar(u.id, ev.target.files[0])} 
                      className="hidden"
                    />
                  </label>

                  <button 
                    onClick={() => {
                      if (!confirm('¿Estás seguro de que quieres eliminar este perfil? Esta acción no se puede deshacer.')) return
                      api.delete(`/users/${u.id}`)
                        .then(()=> fetchUsers())
                        .catch(err => { 
                          console.error(err); 
                          alert('Error eliminando el perfil') 
                        })
                    }}
                    className="inline-flex items-center px-4 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-all duration-200"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}