import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './pages/Layout'
import Dashboard from './pages/Dashboard'
import AppointmentList from './pages/appointment/AppointmentList'
import AppointmentForm from './pages/appointment/AppointmentForm'
import ScheduleList from './pages/appointment/ScheduleList'
import ScheduleForm from './pages/appointment/ScheduleForm'
import Checkin from './pages/calling/Checkin'
import QueueDisplay from './pages/calling/QueueDisplay'
import DoctorCalling from './pages/calling/DoctorCalling'
import RecordList from './pages/medical/RecordList'
import RecordForm from './pages/medical/RecordForm'
import PetProfile from './pages/medical/PetProfile'
import PriceItemList from './pages/billing/PriceItemList'
import BillList from './pages/billing/BillList'
import BillForm from './pages/billing/BillForm'
import PaymentPage from './pages/billing/PaymentPage'
import OwnerList from './pages/owners/OwnerList'
import OwnerForm from './pages/owners/OwnerForm'
import DepartmentDoctor from './pages/owners/DepartmentDoctor'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="appointment">
          <Route index element={<AppointmentList />} />
          <Route path="new" element={<AppointmentForm />} />
          <Route path="edit/:id" element={<AppointmentForm />} />
          <Route path="schedule" element={<ScheduleList />} />
          <Route path="schedule/new" element={<ScheduleForm />} />
          <Route path="schedule/edit/:id" element={<ScheduleForm />} />
        </Route>
        <Route path="calling">
          <Route path="checkin" element={<Checkin />} />
          <Route path="queue" element={<QueueDisplay />} />
          <Route path="doctor" element={<DoctorCalling />} />
        </Route>
        <Route path="medical">
          <Route index element={<RecordList />} />
          <Route path="record/new" element={<RecordForm />} />
          <Route path="record/edit/:id" element={<RecordForm />} />
          <Route path="pet/:id" element={<PetProfile />} />
        </Route>
        <Route path="billing">
          <Route path="price" element={<PriceItemList />} />
          <Route index element={<BillList />} />
          <Route path="new" element={<BillForm />} />
          <Route path="edit/:id" element={<BillForm />} />
          <Route path="payment/:id" element={<PaymentPage />} />
        </Route>
        <Route path="owners">
          <Route index element={<OwnerList />} />
          <Route path="new" element={<OwnerForm />} />
          <Route path="edit/:id" element={<OwnerForm />} />
          <Route path="department" element={<DepartmentDoctor />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
