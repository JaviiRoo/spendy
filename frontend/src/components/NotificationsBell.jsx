import React, { useEffect, useState } from 'react'
import api from '../api'

export default function NotificationsBell({ currentUserId }) {
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!currentUserId) return
    fetchList()
    const iv = setInterval(() => fetchCount(), 30_000)
    return () => clearInterval(iv)
  }, [currentUserId])

  function fetchList() {
    api.get(`/notifications/user/${currentUserId}`).then(r => setNotifications(r.data || []))
    fetchCount()
  }

  function fetchCount() {
    api.get(`/notifications/user/${currentUserId}/unreadCount`)
      .then(r => setUnread(r.data || 0))
      .catch(() => setUnread(0))
  }

  function markRead(id) {
    api.post(`/notifications/${id}/read`).then(() => fetchList())
  }

  function markAllAsRead() {
    const unreadNotifications = notifications.filter(n => !n.readFlag)
    if (unreadNotifications.length === 0) return
    
    Promise.all(unreadNotifications.map(n => 
      api.post(`/notifications/${n.id}/read`)
    )).then(() => fetchList())
  }

  if (!currentUserId) return (
    <div className="flex items-center gap-2 text-sm text-slate-500 px-3 py-2">
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
      Sin perfil
    </div>
  )

  return (
    <div className="relative">
      {/* Botón de la campana */}
      <button 
        onClick={() => { 
          setOpen(!open); 
          if (!open) fetchList() 
        }}
        className={`
          relative p-2 rounded-lg transition-all duration-200
          ${open 
            ? 'bg-blue-50 text-blue-600 border border-blue-200' 
            : 'text-slate-600 hover:text-slate-700 hover:bg-slate-100'
          }
        `}
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1" />
        </svg>
        
        {/* Badge de notificaciones no leídas */}
        {unread > 0 && (
          <span className={`
            absolute -top-1 -right-1 rounded-full text-xs font-medium min-w-5 h-5 flex items-center justify-center
            ${unread > 9 ? 'px-1' : 'px-1.5'}
            ${open 
              ? 'bg-blue-600 text-white' 
              : 'bg-red-500 text-white'
            }
          `}>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {/* Panel desplegable de notificaciones */}
      {open && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-lg border border-slate-200 z-50 overflow-hidden animate-slide-up">
          {/* Header del panel */}
          <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
            <div>
              <h3 className="font-semibold text-slate-900">Notificaciones</h3>
              <p className="text-sm text-slate-600">
                {unread > 0 ? `${unread} sin leer` : 'Todas leídas'}
              </p>
            </div>
            
            {unread > 0 && (
              <button 
                onClick={markAllAsRead}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          {/* Lista de notificaciones */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-500">
                <svg className="w-12 h-12 mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1" />
                </svg>
                <p className="text-sm">No hay notificaciones</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {notifications.map(n => (
                  <li 
                    key={n.id} 
                    className={`
                      p-4 transition-colors duration-150
                      ${n.readFlag 
                        ? 'bg-white' 
                        : 'bg-blue-50 border-l-4 border-l-blue-500'
                      }
                    `}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1">
                        <p className={`text-sm ${n.readFlag ? 'text-slate-700' : 'text-slate-900 font-medium'}`}>
                          {n.message}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-slate-500">
                            {new Date(n.createdAt).toLocaleString('es-ES', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          
                          {!n.readFlag && (
                            <button 
                              onClick={() => markRead(n.id)}
                              className="text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
                            >
                              Marcar como leída
                            </button>
                          )}
                        </div>
                      </div>
                      
                      {/* Indicador de no leído */}
                      {!n.readFlag && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5"></div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Footer del panel */}
          {notifications.length > 0 && (
            <div className="p-3 border-t border-slate-200 bg-slate-50">
              <p className="text-xs text-slate-600 text-center">
                {notifications.length} notificación{notifications.length !== 1 ? 'es' : ''} en total
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}