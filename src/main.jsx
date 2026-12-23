import './i18n/index.js'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles.css'
createRoot(document.getElementById('root')).render(<HashRouter><App /></HashRouter>)
