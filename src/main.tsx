import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BrowserRouter } from 'react-router-dom'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
    <BrowserRouter>
        <App />
    </BrowserRouter>
)
