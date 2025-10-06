import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'

export default function ExpenseItem({ e, onDelete, view = 'table' }) {
  const formatCurrency = (value) => {
    const num = Number(value || 0)
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(num)
  }

  const [editingTags, setEditingTags] = useState(false)
  const [tags, setTags] = useState(e.tags ? e.tags.split(',').map(t => t.trim()).filter(Boolean) : [])
  const [newTag, setNewTag] = useState('')
  const [saving, setSaving] = useState(false)

  function removeTag(t) {
    setTags(prev => prev.filter(x => x !== t))
  }

  function addTag() {
    const nt = newTag.trim()
    if (!nt) return
    if (tags.includes(nt)) { setNewTag(''); return }
    setTags(prev => [...prev, nt])
    setNewTag('')
  }

  async function saveTags() {
    setSaving(true)
    const payload = {
      description: e.description,
      amount: e.amount,
      date: e.date,
      category: e.category,
      tags: tags.join(',')
    }
    try {
      await api.put(`/expenses/${e.id}`, payload)
      setEditingTags(false)
    } catch(err) {
      console.error('Error guardando tags', err)
      alert('Error guardando tags (ver consola)')
    } finally {
      setSaving(false)
    }
  }

  const receiptUrl = e.receiptFilename ? `${api.defaults.baseURL.replace('/api','')}/api/receipts/${e.receiptFilename}` : null

  // **Vista Card (para dashboard)**
  if (view === 'card') {
    return (
      <div className="bg-white p-5 rounded-xl border border-slate-200 hover:shadow-md transition-all duration-200">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <div className="font-semibold text-slate-900 mb-1">{e.description}</div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>{e.date}</span>
              {e.category && (
                <>
                  <span>•</span>
                  <span className="bg-slate-100 px-2 py-0.5 rounded-full text-xs">{e.category}</span>
                </>
              )}
            </div>
          </div>
          <div className="text-right">
            <div className="font-bold text-lg text-slate-900">{formatCurrency(e.amount)}</div>
            <div className="text-xs text-slate-400">Gasto</div>
          </div>
        </div>

        {/* Recibo */}
        {receiptUrl && (
          <div className="mb-3">
            <a 
              href={receiptUrl} 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 transition-colors"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Ver recibo
            </a>
          </div>
        )}

        {/* Etiquetas */}
        <div className="mb-4">
          {!editingTags ? (
            <div className="flex flex-wrap items-center gap-2">
              {tags.length === 0 ? (
                <div className="text-xs text-slate-400 italic">Sin etiquetas</div>
              ) : (
                tags.map(t => (
                  <span 
                    key={t} 
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200"
                  >
                    {t}
                  </span>
                ))
              )}
              <button 
                onClick={() => setEditingTags(true)}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                Editar
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {tags.map(t => (
                  <div key={t} className="inline-flex items-center gap-1 bg-blue-50 rounded-full pl-2.5 pr-1 py-1 border border-blue-200">
                    <span className="text-xs text-blue-800 font-medium">{t}</span>
                    <button 
                      onClick={() => removeTag(t)}
                      className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-blue-200 transition-colors"
                    >
                      <svg className="w-3 h-3 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-2">
                <input 
                  value={newTag} 
                  onChange={ev => setNewTag(ev.target.value)}
                  placeholder="Nueva etiqueta..."
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  onKeyPress={(e) => e.key === 'Enter' && addTag()}
                />
                <div className="flex gap-2">
                  <button 
                    onClick={addTag}
                    className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                  >
                    Añadir
                  </button>
                  <button 
                    onClick={saveTags} 
                    disabled={saving}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {saving ? (
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin"></div>
                        Guardando...
                      </div>
                    ) : 'Guardar'}
                  </button>
                  <button 
                    onClick={() => { 
                      setEditingTags(false); 
                      setTags(e.tags ? e.tags.split(',').map(t => t.trim()).filter(Boolean) : []) 
                    }}
                    className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Acciones */}
        <div className="flex gap-2 pt-3 border-t border-slate-200">
          <Link 
            to={`/edit/${e.id}`}
            className="flex-1 inline-flex items-center justify-center px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm hover:bg-slate-50 transition-colors"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Editar
          </Link>
          <button 
            onClick={() => onDelete(e.id)}
            className="flex-1 inline-flex items-center justify-center px-3 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm hover:bg-red-100 hover:border-red-300 transition-colors"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Borrar
          </button>
        </div>
      </div>
    )
  }

  // **Vista Tabla (default)**
  return (
    <tr className="border-b border-slate-200 hover:bg-slate-50 transition-colors duration-150">
      {/* Fecha y Categoría */}
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm font-medium text-slate-900">{e.date}</div>
        {e.category && (
          <div className="text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-full inline-block mt-1">
            {e.category}
          </div>
        )}
      </td>

      {/* Descripción y Detalles */}
      <td className="px-6 py-4">
        <div className="flex flex-col gap-2">
          <div>
            <div className="font-medium text-slate-900">{e.description}</div>
            <div className="text-xs text-slate-500 mt-1">ID: {e.id}</div>
          </div>

          {/* Recibo */}
          {receiptUrl && (
            <a 
              href={receiptUrl} 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 transition-colors"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Ver recibo
            </a>
          )}

          {/* Etiquetas */}
          <div className="mt-2">
            {!editingTags ? (
              <div className="flex flex-wrap items-center gap-2">
                {tags.length === 0 ? (
                  <div className="text-xs text-slate-400 italic">Sin etiquetas</div>
                ) : (
                  tags.map(t => (
                    <span 
                      key={t} 
                      className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200"
                    >
                      {t}
                    </span>
                  ))
                )}
                <button 
                  onClick={() => setEditingTags(true)}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  Editar etiquetas
                </button>
              </div>
            ) : (
              <div className="space-y-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex flex-wrap gap-2">
                  {tags.map(t => (
                    <div key={t} className="inline-flex items-center gap-1 bg-blue-50 rounded-full pl-2.5 pr-1 py-1 border border-blue-200">
                      <span className="text-xs text-blue-800 font-medium">{t}</span>
                      <button 
                        onClick={() => removeTag(t)}
                        className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-blue-200 transition-colors"
                      >
                        <svg className="w-3 h-3 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
                
                <div className="flex flex-col sm:flex-row gap-2">
                  <input 
                    value={newTag} 
                    onChange={ev => setNewTag(ev.target.value)}
                    placeholder="Nueva etiqueta..."
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    onKeyPress={(e) => e.key === 'Enter' && addTag()}
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={addTag}
                      className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                    >
                      Añadir
                    </button>
                    <button 
                      onClick={saveTags} 
                      disabled={saving}
                      className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {saving ? (
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin"></div>
                          Guardando...
                        </div>
                      ) : 'Guardar'}
                    </button>
                    <button 
                      onClick={() => { 
                        setEditingTags(false); 
                        setTags(e.tags ? e.tags.split(',').map(t => t.trim()).filter(Boolean) : []) 
                      }}
                      className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </td>

      {/* Importe */}
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-right">
          <div className="text-lg font-semibold text-slate-900">{formatCurrency(e.amount)}</div>
          <div className="text-xs text-slate-500">EUR</div>
        </div>
      </td>

      {/* Acciones */}
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <Link 
            to={`/edit/${e.id}`}
            className="inline-flex items-center px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm hover:bg-slate-50 transition-colors"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Editar
          </Link>
          <button 
            onClick={() => onDelete(e.id)}
            className="inline-flex items-center px-3 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm hover:bg-red-100 hover:border-red-300 transition-colors"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Borrar
          </button>
        </div>
      </td>
    </tr>
  )
}