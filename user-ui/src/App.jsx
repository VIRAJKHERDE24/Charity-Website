// src/App.jsx

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout        from './components/layout/Layout';
import Home          from './pages/Home';
import Projects      from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Donate        from './pages/Donate';
import Beneficiaries from './pages/Beneficiaries';
import Volunteers    from './pages/Volunteers';
import About         from './pages/About';
import Contact       from './pages/Contact';
import Login         from './pages/auth/Login';
import Register      from './pages/auth/Register';
import Profile       from './pages/profile/Profile';
import DonationReceipt from './pages/profile/DonationReceipt';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            fontFamily: 'var(--font-body)',
            fontSize: 14,
            borderRadius: 8,
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index              element={<Home />}          />
          <Route path="projects"    element={<Projects />}      />
          <Route path="projects/:id"element={<ProjectDetail />} />
          <Route path="donate"      element={<Donate />}        />
          <Route path="beneficiaries" element={<Beneficiaries />} />
          <Route path="volunteers"  element={<Volunteers />}    />
          <Route path="about"       element={<About />}         />
          <Route path="contact"     element={<Contact />}       />
          <Route path="profile"     element={<Profile />}       />
          <Route path="login"       element={<Login />}         />
          <Route path="register"    element={<Register />}      />
          <Route path="donations/:id/receipt" element={<DonationReceipt />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}