import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    console.error('App crashed', error, info)
  }
  render() {
    if (this.state.error) {
      const err = this.state.error
      return (
        <div style={{padding:24,fontFamily:'Segoe UI, Tahoma, sans-serif',color:'#1f2a37'}}>
          <h2 style={{marginTop:0}}>App error</h2>
          <div style={{marginBottom:10,color:'#b42318',fontWeight:600}}>{String(err?.message || err)}</div>
          <pre style={{whiteSpace:'pre-wrap',background:'#f7f7f8',padding:12,border:'1px solid #ddd',borderRadius:8}}>{String(err?.stack || err)}</pre>
          <button onClick={() => { localStorage.clear(); sessionStorage.clear(); location.reload(); }} style={{padding:'10px 14px',border:'1px solid #ccc',borderRadius:8,background:'#fff',cursor:'pointer'}}>Clear local data and reload</button>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
