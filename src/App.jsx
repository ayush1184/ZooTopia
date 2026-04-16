import { Routes, Route, Navigate } from 'react-router-dom'
import Header from './components/Header'
import HeroBanner from './components/HeroBanner'
import ZooHoursBar from './components/ZooHoursBar'
import LiveDisplays from './components/LiveDisplays'
import PromoGrid from './components/PromoGrid'
import Footer from './components/Footer'
import SettingsPage from './pages/SettingsPage'
import VisitPage from './pages/VisitPage'
import AnimalsPage from './pages/AnimalsPage'
import FeaturedSpeciesPage from './pages/FeaturedSpeciesPage'
import AnimalEncountersPage from './pages/AnimalEncountersPage'
import AnimalDetailPage from './pages/AnimalDetailPage'
import EnclosuresPage from './pages/EnclosuresPage'
import EnclosureDetailPage from './pages/EnclosureDetailPage'
import EventsPage from './pages/EventsPage'
import EventDetailPage from './pages/EventDetailPage'
import TicketsPage from './pages/TicketsPage'
import TicketDetailPage from './pages/TicketDetailPage'
import GiftShopPage from './pages/GiftShopPage'
import GiftShopDetailPage from './pages/GiftShopDetailPage'
import FoodStandPage from './pages/FoodStandPage'
import TransactionsPage from './pages/TransactionsPage'
import WorkerTransactionsPage from './pages/WorkerTransactionsPage'
import VetDashboard from './pages/VetDashboard'
import AdminReportsPage from './pages/AdminReportsPage'
import MembershipPage from './pages/MembershipPage'
import SupportPage from './pages/SupportPage'
import MapPage from './pages/MapPage'

function App() {
  const homeElement = (
    <>
      <HeroBanner/>
      <ZooHoursBar/>
      <LiveDisplays/>
      <PromoGrid/>
    </>
  )

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Routes>
          <Route path="/" element={homeElement} />
          <Route path="/signin" element={homeElement} />
          <Route path="/signup" element={homeElement} />
          <Route path="/visit" element={<VisitPage />} />
          <Route path="/maps" element={<MapPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/donate" element={<Navigate to="/support" replace />} />
          <Route path="/contact" element={<Navigate to="/visit#contact" replace />} />
          <Route path="/membership" element={<MembershipPage />} />
          <Route path="/settings" element={<SettingsPage section="index" />} />
          <Route path="/settings-profile" element={<SettingsPage section="profile" />} />
          <Route path="/settings-tickets" element={<SettingsPage section="tickets" />} />
          <Route path="/settings-membership" element={<SettingsPage section="membership" />} />
          <Route path="/settings-transactions" element={<SettingsPage section="transactions" />} />
          <Route path="/settings-health" element={<SettingsPage section="health" />} />
          <Route path="/settings-notifications" element={<SettingsPage section="notifications" />} />
          <Route path="/settings-danger-zone" element={<Navigate to="/settings-profile" replace />} />
          <Route path="/animals/featured" element={<FeaturedSpeciesPage />} />
          <Route path="/animals/encounters" element={<AnimalEncountersPage />} />
          <Route path="/animals" element={<AnimalsPage />} />
          <Route path="/animals/:id" element={<AnimalDetailPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
          <Route path="/giftshops" element={<GiftShopPage />} />
          <Route path="/giftshops/:id" element={<GiftShopDetailPage />} />
          <Route path="/enclosures" element={<EnclosuresPage />} />
          <Route path="/enclosures/:id" element={<EnclosureDetailPage />} />
          <Route path="/enclosure" element={<EnclosuresPage />} />
          <Route path="/giftshop" element={<GiftShopPage />} />
          <Route path="/foodstands" element={<FoodStandPage />} />
          <Route path="/foodstand" element={<FoodStandPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/transaction" element={<TransactionsPage />} />
          <Route path="/worker-transactions" element={<WorkerTransactionsPage />} />
          <Route path="/worker-transaction" element={<WorkerTransactionsPage />} />
          <Route path="/vet-dashboard" element={<VetDashboard />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App

