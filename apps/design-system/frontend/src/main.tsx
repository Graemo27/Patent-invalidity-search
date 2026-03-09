import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import DesignSystemPage from '@youcom/design-system/docs/DesignSystemPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DesignSystemPage />
  </StrictMode>,
)
