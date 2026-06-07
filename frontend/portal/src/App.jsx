import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Layout from './pages/Layout';
import Home from './pages/Home';
import AppointmentList from './pages/appointment/AppointmentList';
import AppointmentDetail from './pages/appointment/AppointmentDetail';
import BookAppointment from './pages/appointment/BookAppointment';
import PetList from './pages/pets/PetList';
import PetDetail from './pages/pets/PetDetail';
import PetForm from './pages/pets/PetForm';
import RecordList from './pages/medical/RecordList';
import RecordDetail from './pages/medical/RecordDetail';
import ReportList from './pages/medical/ReportList';
import Profile from './pages/profile/Profile';

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="appointments" element={<AppointmentList />} />
        <Route path="appointments/:id" element={<AppointmentDetail />} />
        <Route path="book" element={<BookAppointment />} />
        <Route path="pets" element={<PetList />} />
        <Route path="pets/new" element={<PetForm />} />
        <Route path="pets/:id" element={<PetDetail />} />
        <Route path="pets/:id/edit" element={<PetForm />} />
        <Route path="records" element={<RecordList />} />
        <Route path="records/:id" element={<RecordDetail />} />
        <Route path="reports" element={<ReportList />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
