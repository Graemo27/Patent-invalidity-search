'use client'

import React, { useState } from 'react'
import './PatentInvaliditySearch.css'
import Topbar from '../components/Topbar'
import SearchRow from '../components/SearchRow'
import Footer from '../components/Footer'

export default function PatentInvaliditySearch(): React.ReactElement {
  const [patentInput, setPatentInput] = useState('')

  const handleSearch = (): void => {
    console.log('Search:', patentInput)
  }

  return (
    <div className="patent-page">
      <Topbar />

      <main className="main">
        <div className="main-content">
          <h1 className="main-title">Patent Invalidity Search</h1>
          <p className="main-description">
            Upload a patent or enter a valid application number from uspto.gov. Receive an industry-grade invalidity search table.
          </p>
        </div>
        <SearchRow
          value={patentInput}
          onChange={setPatentInput}
          onSearch={handleSearch}
        />
      </main>

      <Footer />
    </div>
  )
}
