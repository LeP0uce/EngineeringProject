import { useEffect, useState } from 'react'

function App() {
  const [status, setStatus] = useState('…')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('injoignable'))
  }, [])

  return (
    <main style={{ padding: '2rem' }}>
      <h1>EngineeringProject</h1>
      <p>Backend : {status}</p>
    </main>
  )
}

export default App
