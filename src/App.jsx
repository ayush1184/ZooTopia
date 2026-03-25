import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import HeroBanner from './components/HeroBanner'
import ZooHoursBar from './components/ZooHoursBar'
import LiveDisplays from './components/LiveDisplays'
import PromoGrid from './components/PromoGrid'
import Footer from './components/Footer'
import SettingsPage from './pages/SettingsPage'
import AnimalsPage from './pages/AnimalsPage'
import AnimalDetailPage from './pages/AnimalDetailPage'
import EnclosuresPage from './pages/EnclosuresPage'
import EnclosureDetailPage from './pages/EnclosureDetailPage'

function App() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <HeroBanner/>
                <ZooHoursBar/>
                <LiveDisplays/>
                <PromoGrid/>
              </>
            }
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/animals" element={<AnimalsPage />} />
          <Route path="/animals/:id" element={<AnimalDetailPage />} />
          <Route path="/enclosures" element={<EnclosuresPage />} />
          <Route path="/enclosures/:id" element={<EnclosureDetailPage />} />
          <Route path="/enclosure" element={<EnclosuresPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
