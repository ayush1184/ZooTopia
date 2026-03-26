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
<<<<<<< HEAD
import SupportPage from './pages/SupportPage'
import VisitPage from './pages/VisitPage'
=======
import EnclosureDetailPage from './pages/EnclosureDetailPage'
import GiftShopPage from './pages/GiftShopPage'
import FoodStandPage from './pages/FoodStandPage'
import TransactionsPage from './pages/TransactionsPage'
import WorkerTransactionsPage from './pages/WorkerTransactionsPage'
>>>>>>> b1de388e4b4f3dc18640f962830231fd581f46bf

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
<<<<<<< HEAD
          <Route path="/support" element={<SupportPage />} />
          <Route path="/visit" element={<VisitPage />} />
=======
          <Route path="/enclosures/:id" element={<EnclosureDetailPage />} />
          <Route path="/enclosure" element={<EnclosuresPage />} />
          <Route path="/giftshops" element={<GiftShopPage />} />
          <Route path="/giftshop" element={<GiftShopPage />} />
          <Route path="/foodstands" element={<FoodStandPage />} />
          <Route path="/foodstand" element={<FoodStandPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/transaction" element={<TransactionsPage />} />
          <Route path="/worker-transactions" element={<WorkerTransactionsPage />} />
          <Route path="/worker-transaction" element={<WorkerTransactionsPage />} />
>>>>>>> b1de388e4b4f3dc18640f962830231fd581f46bf
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App
