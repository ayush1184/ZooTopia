import Header from './components/Header'
import AnnouncementBar from './components/AnnouncementBar'
import HeroBanner from './components/HeroBanner'
import ZooHoursBar from './components/ZooHoursBar'
import Experiences from './components/Experiences'
import LiveCameras from './components/LiveCameras'
import Explorer from './components/Explorer'
import GettingHere from './components/GettingHere'
import PromoGrid from './components/PromoGrid'
import Footer from './components/Footer'

function App() {
  return (
    <div className="min-h-screen bg-background">
      <AnnouncementBar />
      <Header />
      <main>
        <HeroBanner />
        <ZooHoursBar />
        <Experiences />
        <LiveCameras />
        <Explorer />
        <GettingHere />
        <PromoGrid />
      </main>
      <Footer />
    </div>
  )
}

export default App
