import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import HeroBanner from './components/HeroBanner'
import ZooHoursBar from './components/ZooHoursBar'
import Experiences from './components/Experiences'
import LiveCameras from './components/LiveCameras'
import Explorer from './components/Explorer'
import GettingHere from './components/GettingHere'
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
                <HeroBanner />
                <ZooHoursBar />
                <Experiences />
                <LiveCameras />
                <Explorer />
                <GettingHere />
                <PromoGrid />
              </>
            }
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/animals" element={<AnimalsPage />} />
          <Route path="/animals/:id" element={<AnimalDetailPage />} />
          <Route path="/enclosures" element={<EnclosuresPage />} />
          <Route path="/enclosures/:id" element={<EnclosureDetailPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
