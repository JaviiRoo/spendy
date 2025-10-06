import React, { useEffect, useState } from 'react'
import api from '../api'
import ExpenseItem from '../components/ExpenseItem'
import axios from 'axios'

export default function ExpensesList(){
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)

  // filtros/orden/paginacion
  const [category, setCategory] = useState('')
  const [tag, setTag] = useState('')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')
  const [sort, setSort] = useState('date')
  const [direction, setDirection] = useState('desc')

  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  useEffect(()=>{ fetchExpenses() }, [category, tag, min, max, sort, direction, page, size])

  function buildParams() {
    const params = { page, size, sort, direction }
    if(category) params.category = category
    if(tag) params.tag = tag
    if(min) params.min = min
    if(max) params.max = max
    return params
  }

  function fetchExpenses(){
    setLoading(true)

    api.get('/expenses')
      .then(r => {
        const list = r.data || []
        let filtered = list

        if(category && category.trim() !== '') {
          filtered = filtered.filter(e => e.category && e.category.toLowerCase() === category.toLowerCase())
        }
        if(tag && tag.trim() !== '') {
          filtered = filtered.filter(e => {
            if(!e.tags) return false
            return e.tags.split(',').map(t => t.trim().toLowerCase()).includes(tag.trim().toLowerCase())
          })
        }
        if(min && min !== '') {
          const minV = Number(min)
          filtered = filtered.filter(e => Number(e.amount || 0) >= minV)
        }
        if(max && max !== '') {
          const maxV = Number(max)
          filtered = filtered.filter(e => Number(e.amount || 0) <= maxV)
        }

        // ordenar
        if(sort === 'amount') {
          filtered.sort((a,b) => {
            const av = Number(a.amount || 0)
            const bv = Number(b.amount || 0)
            return direction === 'asc' ? av - bv : bv - av
          })
        } else {
          filtered.sort((a,b) => {
            const ad = a.date ? new Date(a.date) : new Date(0)
            const bd = b.date ? new Date(b.date) : new Date(0)
            return direction === 'asc' ? ad - bd : bd - ad
          })
        }

        // paginación simple en frontend
        const total = filtered.length
        const pSize = Number(size) || 10
        const totalP = Math.max(1, Math.ceil(total / pSize))
        let p = Number(page) || 0
        if(p < 0) p = 0
        if(p >= totalP) p = totalP - 1

        const start = p * pSize
        const end = Math.min(start + pSize, total)
        const pageContent = filtered.slice(start, end)

        const normalized = pageContent.map(x => ({ ...x, amount: x.amount !== undefined && x.amount !== null ? Number(x.amount) : 0 }))
        setExpenses(normalized)
        setPage(p)
        setSize(pSize)
        setTotalPages(totalP)
        setTotalElements(total)
      })
      .catch(err => {
        console.error(err)
        alert('Error cargando gastos (ver consola)')
      })
      .finally(()=>setLoading(false))
  }

  function clearFilters(){
    setCategory(''); setTag(''); setMin(''); setMax(''); setPage(0)
  }

  function goToPage(p) {
    if(p < 0) p = 0
    if(p >= totalPages) p = totalPages - 1
    setPage(p)
  }

  // exportCsv
  function exportCsv(){
    const params = buildParams()
    axios.get(`${api.defaults.baseURL}/expenses/export`, { params, responseType: 'blob' })
      .then(res => {
        const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.setAttribute('download', 'expenses.csv')
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(url)
      })
      .catch(err => {
        console.error('Error exportando CSV', err)
        alert('Error exportando CSV (ver consola)')
      })
  }

  const fileInputRef = React.useRef();

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleFileSelected(e) {
    const f = e.target.files[0];
    if (!f) return;
    const form = new FormData();
    form.append('file', f);
    setLoading(true);
    axios.post(`${api.defaults.baseURL}/expenses/import`, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    .then(res => {
      alert(`Importado: created=${res.data.created} skipped=${res.data.skipped}\nErrores: ${ (res.data.errors || []).join('; ') }`);
      fetchExpenses();
    })
    .catch(err => {
      console.error('Error importando CSV', err);
      alert('Error importando CSV (ver consola)');
    })
    .finally(()=> setLoading(false));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mis Gastos</h1>
          <p className="text-slate-600 mt-1">Gestiona y revisa todos tus gastos</p>
        </div>
        <div className="flex items-center gap-3 mt-4 sm:mt-0">
          <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
            {totalElements} {totalElements === 1 ? 'gasto' : 'gastos'}
          </div>
        </div>
      </div>

      {/* Card Principal */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        {/* Header con Acciones */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button 
                onClick={exportCsv}
                className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-all duration-200"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Exportar CSV
              </button>
              
              <input type="file" accept=".csv,text/csv" onChange={handleFileSelected} ref={fileInputRef} style={{ display: 'none' }} />
              <button 
                onClick={handleImportClick}
                className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-all duration-200"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
                Importar CSV
              </button>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="p-6 border-b border-slate-200 bg-slate-50">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">Categoría</label>
              <input 
                placeholder="Filtrar por categoría" 
                value={category} 
                onChange={e => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">Etiqueta</label>
              <input 
                placeholder="Filtrar por etiqueta" 
                value={tag} 
                onChange={e => setTag(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">Importe Mín.</label>
              <input 
                placeholder="Min €" 
                value={min} 
                onChange={e => setMin(e.target.value)}
                type="number" 
                step="0.01" 
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">Importe Máx.</label>
              <input 
                placeholder="Max €" 
                value={max} 
                onChange={e => setMax(e.target.value)}
                type="number" 
                step="0.01" 
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="block text-xs font-medium text-slate-600">Ordenar por</label>
              <div className="flex gap-2">
                <select 
                  value={sort} 
                  onChange={e => setSort(e.target.value)} 
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                >
                  <option value="date">Fecha</option>
                  <option value="amount">Importe</option>
                </select>
                <select 
                  value={direction} 
                  onChange={e => setDirection(e.target.value)} 
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                >
                  <option value="desc">Desc</option>
                  <option value="asc">Asc</option>
                </select>
                <button 
                  onClick={clearFilters} 
                  className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-all duration-200"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabla de Gastos */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : expenses.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 mx-auto text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <h3 className="text-lg font-medium text-slate-900 mb-2">No hay gastos</h3>
              <p className="text-slate-600 mb-4">
                {totalElements === 0 
                  ? "Comienza registrando tu primer gasto." 
                  : "No hay gastos que coincidan con los filtros aplicados."}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Fecha / Categoría
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Descripción
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Importe
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {expenses.map(e => (
                    <ExpenseItem 
                      key={e.id} 
                      e={e} 
                      onDelete={() => { 
                        if(window.confirm('¿Estás seguro de que quieres eliminar este gasto?')) { 
                          api.delete(`/expenses/${e.id}`).then(fetchExpenses) 
                        } 
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm text-slate-600">
                Mostrando página <span className="font-medium">{page + 1}</span> de <span className="font-medium">{totalPages}</span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => goToPage(0)} 
                  disabled={page === 0}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  « Primero
                </button>
                <button 
                  onClick={() => goToPage(page - 1)} 
                  disabled={page === 0}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  ‹ Anterior
                </button>
                <span className="px-3 py-2 text-slate-600">
                  {page + 1} / {totalPages}
                </span>
                <button 
                  onClick={() => goToPage(page + 1)} 
                  disabled={page >= totalPages - 1}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Siguiente ›
                </button>
                <button 
                  onClick={() => goToPage(totalPages - 1)} 
                  disabled={page >= totalPages - 1}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Último »
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}