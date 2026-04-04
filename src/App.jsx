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
import SupportPage from './pages/SupportPage'
import VisitPage from './pages/VisitPage'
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
import MembershipPage from './pages/MembershipPage'
import DonatePage from './pages/DonatePage'
import ContactPage from './pages/ContactPage'
import Membershipdetailspage from './pages/Membershipdetailspage'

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
                <LiveDisplays />
                <PromoGrid />
              </>
            }
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/animals" element={<AnimalsPage />} />
          <Route path="/animals/:id" element={<AnimalDetailPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:event_id" element={<EventDetailPage />} />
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
          <Route path="/support" element={<SupportPage />} />
          <Route path="/visit" element={<VisitPage />} />
          <Route path="/vet-dashboard" element={<VetDashboard />} />
          <Route path="/membership" element={<MembershipPage />} />
          <Route path="/donate" element={<DonatePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/membership/:id" element={<Membershipdetailspage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App

