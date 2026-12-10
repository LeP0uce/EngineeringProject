import { Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Import from './pages/Import.jsx'
import LinkedinGuide from './pages/LinkedinGuide.jsx'
import Contacts from './pages/Contacts.jsx'
import Tagging from './pages/Tagging.jsx'
import Communities from './pages/Communities.jsx'
import Integrations from './pages/Integrations.jsx'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="import" element={<Import />} />
        <Route path="import/guide-linkedin" element={<LinkedinGuide />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="tagging" element={<Tagging />} />
        <Route path="communautes" element={<Communities />} />
        <Route path="integrations" element={<Integrations />} />
      </Route>
    </Routes>
  )
}

export default App
