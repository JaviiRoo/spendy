import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'

export default function ExpenseForm(){
  const { id } = useParams()
  const navigate = useNavigate()
  const [expense, setExpense] = useState({
    description: '',
    amount: '',
    date: new Date().toISOString().slice(0,10),
    category: '',
    tags: ''
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)

  useEffect(()=>{
    if(id){
      setLoading(true)
      api.get(`/expenses/${id}`)
        .then(r => {
          const data = r.data
          setExpense({
            description: data.description || '',
            amount: data.amount !== undefined && data.amount !== null ? String(data.amount) : '',
            date: data.date || new Date().toISOString().slice(0,10),
            category: data.category || '',
            tags: data.tags || ''
          })
          if(data.receiptFilename){
            setPreviewUrl(`${api.defaults.baseURL.replace('/api','')}/api/receipts/${data.receiptFilename}`)
          }
        })
        .catch(err => {
          console.error(err)
          alert('Error cargando gasto')
        })
        .finally(()=>setLoading(false))
    }
  }, [id])

  function handleChange(e){
    const { name, value } = e.target
    setExpense(prev => ({ ...prev, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: undefined }))
  }

  function handleFileChange(e){
    const f = e.target.files[0]
    setFile(f)
    if(f){
      const url = URL.createObjectURL(f)
      setPreviewUrl(url)
    } else {
      setPreviewUrl(null)
    }
  }

  async function uploadReceipt(expenseId){
    if(!file) return
    const form = new FormData()
    form.append('file', file)
    try {
      await api.post(`/expenses/${expenseId}/receipt`, form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
    } catch(err) {
      console.error('Error subiendo recibo', err)
      alert('Error subiendo recibo (ver consola)')
    }
  }

  function handleSubmit(e){
    e.preventDefault()
    setErrors({})

    if(!expense.description || !expense.amount || !expense.date){
      const newErr = {}
      if(!expense.description) newErr.description = 'La descripción es obligatoria'
      if(!expense.amount) newErr.amount = 'El importe es obligatorio'
      if(!expense.date) newErr.date = 'La fecha es obligatoria'
      setErrors(newErr)
      return
    }

    const payload = {
      description: expense.description,
      amount: Number(expense.amount),
      date: expense.date,
      category: expense.category,
      tags: expense.tags
    }

    setLoading(true)
    const req = id ? api.put(`/expenses/${id}`, payload) : api.post('/expenses', payload)

    req.then(async (res) => {
      const saved = res.data
      if(file){
        await uploadReceipt(saved.id)
      }
      navigate('/expenses')
    })
    .catch(err => {
      console.error(err)
      if(err.response && err.response.status === 400 && err.response.data){
        setErrors(err.response.data)
      } else {
        alert('Error en el servidor (ver consola)')
      }
    })
    .finally(()=>setLoading(false))
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          {id ? 'Editar Gasto' : 'Nuevo Gasto'}
        </h1>
        <p className="text-slate-600 mt-1">
          {id ? 'Actualiza la información del gasto' : 'Registra un nuevo gasto en tu cuenta'}
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Descripción */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Descripción <span className="text-red-500">*</span>
              </label>
              <input 
                name="description" 
                value={expense.description} 
                onChange={handleChange}
                className={`w-full px-4 py-3 rounded-lg border ${
                  errors.description ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300'
                } focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors`}
                placeholder="Ej. Compra en el supermercado, Gasolina, Restaurante..."
              />
              {errors.description && (
                <p className="text-red-600 text-sm flex items-center gap-1">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  {errors.description}
                </p>
              )}
            </div>

            {/* Importe y Fecha en fila */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Importe (€) <span className="text-red-500">*</span>
                </label>
                <input 
                  name="amount" 
                  type="number" 
                  step="0.01" 
                  value={expense.amount} 
                  onChange={handleChange}
                  className={`w-full px-4 py-3 rounded-lg border ${
                    errors.amount ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300'
                  } focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors`}
                  placeholder="0.00"
                />
                {errors.amount && (
                  <p className="text-red-600 text-sm flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    {errors.amount}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Fecha <span className="text-red-500">*</span>
                </label>
                <input 
                  name="date" 
                  type="date" 
                  value={expense.date} 
                  onChange={handleChange}
                  className={`w-full px-4 py-3 rounded-lg border ${
                    errors.date ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300'
                  } focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors`}
                />
                {errors.date && (
                  <p className="text-red-600 text-sm flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    {errors.date}
                  </p>
                )}
              </div>
            </div>

            {/* Categoría y Etiquetas en fila */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Categoría</label>
                <input 
                  name="category" 
                  value={expense.category} 
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Ej. Comida, Transporte, Ocio..."
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Etiquetas</label>
                <input 
                  name="tags" 
                  value={expense.tags} 
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 hover:border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="comida, ahorro, trabajo, viaje..."
                />
                <p className="text-xs text-slate-500">Separa las etiquetas con comas</p>
              </div>
            </div>

            {/* Recibo/Imagen */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Recibo o comprobante
              </label>
              
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="flex-1">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileChange}
                    className="w-full px-3 py-2 text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition-colors"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Formatos soportados: JPG, PNG, WEBP. Máx. 5MB.
                  </p>
                </div>
                
                {previewUrl && (
                  <div className="flex-shrink-0">
                    <p className="text-xs text-slate-500 mb-2 font-medium">Vista previa:</p>
                    <div className="relative group">
                      <img 
                        src={previewUrl} 
                        alt="Vista previa del recibo" 
                        className="w-32 h-32 rounded-lg object-cover border border-slate-200 shadow-sm"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all duration-200"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Botones de acción */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200">
              <button 
                type="submit" 
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-medium rounded-lg shadow-sm hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {id ? 'Actualizando...' : 'Creando...'}
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {id ? 'Actualizar Gasto' : 'Crear Gasto'}
                  </>
                )}
              </button>
              
              <button 
                type="button" 
                onClick={() => navigate('/expenses')}
                className="flex-1 inline-flex items-center justify-center px-6 py-3 bg-white border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-all duration-200"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}