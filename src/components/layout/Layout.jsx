import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-white transition-colors duration-200">
      <Navbar />
      {/* pt: navbar is fixed h-14 — keep content from sitting under it */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-20 pb-4 sm:pb-6">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
