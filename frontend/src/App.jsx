import { Route, Routes } from "react-router-dom";
import "./App.css";
import Home from "./pages/home/Home.jsx";
import Login from "./pages/login/Login.jsx";
import ForgotPassword from "./pages/login/ForgotPassword.jsx";
import SignUp from "./pages/signup/SignUp.jsx";
import { Toaster } from "react-hot-toast";
import PrivateRoutes from "./utils/PrivateRoutes.jsx";
import RedirectRoutes from "./utils/RedirectRoutes.jsx";
import ThemeToggle from "./components/common/ThemeToggle.jsx";

function App() {
  return (
    <div className="min-h-screen p-2 sm:p-4 flex items-center justify-center relative">
      <div className="absolute top-3 right-3 z-50">
        <ThemeToggle />
      </div>
      <Routes>
        <Route element={<PrivateRoutes />}>
          <Route path="/" element={<Home />} />
        </Route>
        <Route element={<RedirectRoutes />}>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/signup" element={<SignUp />} />
        </Route>
      </Routes>
      <Toaster />
    </div>
  );
}

export default App;
