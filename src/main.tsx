import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.tsx'
import { GlobalErrorBoundary } from './components/GlobalErrorBoundary'

const TOAST_STYLE = {
  background: '#121821',
  color: '#E7EDF3',
  border: '1px solid #232C38',
  fontSize: '12px',
  fontFamily: "'JetBrains Mono','Fira Code',ui-monospace,monospace",
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GlobalErrorBoundary>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: TOAST_STYLE,
          success: { iconTheme: { primary: '#6EE7B7', secondary: '#0B0F14' } },
          error:   { iconTheme: { primary: '#F2726C', secondary: '#0B0F14' } },
          duration: 3500,
        }}
      />
      <App />
    </GlobalErrorBoundary>
  </StrictMode>,
)
