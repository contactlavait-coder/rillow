import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import CompareBar from './components/CompareBar';
import Toast from './components/Toast';
import Home from './pages/Home';

const Search = lazy(() => import('./pages/Search'));
const Listing = lazy(() => import('./pages/Listing'));
const Sell = lazy(() => import('./pages/Sell'));
const Rent = lazy(() => import('./pages/Rent'));
const Mortgage = lazy(() => import('./pages/Mortgage'));
const Specialists = lazy(() => import('./pages/Specialists'));
const About = lazy(() => import('./pages/About'));
const Journal = lazy(() => import('./pages/Journal'));
const Article = lazy(() => import('./pages/Article'));
const Saved = lazy(() => import('./pages/Saved'));
const Compare = lazy(() => import('./pages/Compare'));
const Auth = lazy(() => import('./pages/Auth'));
const Account = lazy(() => import('./pages/Account'));
const CreateListing = lazy(() => import('./pages/CreateListing'));
const Admin = lazy(() => import('./pages/Admin'));
const Contact = lazy(() => import('./pages/Contact'));
const Credits = lazy(() => import('./pages/Credits'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** Scroll to top on navigation, except on the search page where the URL
 *  changes constantly as filters move. */
function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname === '/search') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);
  return null;
}

function Loading() {
  return (
    <div className="container-r py-24">
      <div className="skel mx-auto h-8 w-56" />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skel h-72" />)}
      </div>
    </div>
  );
}

export default function App() {
  const loc = useLocation();
  const noFooter = loc.pathname === '/search' || loc.pathname === '/login' || loc.pathname === '/signup';

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollTop />
      <Header />
      <main className="flex-1">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/listing/:slug" element={<Listing />} />
            <Route path="/sell" element={<Sell />} />
            <Route path="/rent" element={<Rent />} />
            <Route path="/mortgage" element={<Mortgage />} />
            <Route path="/specialists" element={<Specialists />} />
            <Route path="/about" element={<About />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/journal/:slug" element={<Article />} />
            <Route path="/saved" element={<Saved />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/login" element={<Auth mode="signin" />} />
            <Route path="/signup" element={<Auth mode="signup" />} />
            <Route path="/account" element={<Account />} />
            <Route path="/create" element={<CreateListing />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/credits" element={<Credits />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!noFooter && <Footer />}
      <CompareBar />
      <Toast />
    </div>
  );
}
