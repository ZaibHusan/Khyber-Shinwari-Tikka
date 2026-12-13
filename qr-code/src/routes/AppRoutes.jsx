import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import TablePage from '../pages/TablePage';

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/t/:tableId" element={<TablePage />} />
        <Route path="/" element={<TablePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
