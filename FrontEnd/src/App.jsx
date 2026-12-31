import { Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage.jsx";
import Homepage from "./pages/Homepage.jsx";
import Login from "./pages/Login.jsx"
import Signup from "./pages/Signup.jsx"
import ForgotPassword from "./pages/ForgotPassword.jsx"
import ResetPassword from "./pages/ResetPassword.jsx"
import { useSelector, useDispatch } from "react-redux";
import { useEffect } from "react";
import { useAuth, useClerk, AuthenticateWithRedirectCallback } from "@clerk/react";
import { checkAuth, clearAuthState } from "./Redux/authSlice.js";
import { setAuthTokenGetter, setClerkSignOut } from "./utils/axiosClient.js";
import AdminPanel from "./pages/adminPanel.jsx"
import CreateProblem from "./pages/CreateProblem.jsx"
import UpdateProblem from "./pages/UpdateProblem.jsx"
import DeleteProblem from "./pages/DeleteProblem.jsx"
import ProblemPage from "./pages/ProblemPage.jsx"
import VerifyEmail from "./pages/VerifyEmail.jsx"
import Profile from "./pages/Profile.jsx"
import Leaderboard from "./pages/Leaderboard.jsx"
import PracticePage from "./pages/PracticePage.jsx"
import ContestsPage from "./pages/ContestsPage.jsx"
import SubmissionsPage from "./pages/SubmissionsPage.jsx"
import SubmissionDetailsPage from "./pages/SubmissionDetailsPage.jsx"
import ErrorToast from "./components/ErrorToast.jsx"
import AppLayout from "./components/AppLayout.jsx"

function App() {
  const { isAuthenticated, authChecked, user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();

  useEffect(() => {
    setAuthTokenGetter(getToken);
    setClerkSignOut(signOut);
  }, [getToken, signOut]);

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      dispatch(checkAuth());
    } else {
      dispatch(clearAuthState());
    }
  }, [isLoaded, isSignedIn, dispatch]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#f3f4f7] dark:bg-[#111114] flex justify-center items-center">
        <span className="loading loading-spinner loading-lg text-emerald-500"></span>
      </div>
    );
  }

  return (
    <>
    <ErrorToast />
    <Routes>
      <Route path="/" element={<LandingPage/>}></Route>
      <Route element={isAuthenticated ? <AppLayout /> : <Navigate to="/login" />}>
        <Route path="/problems" element={<Homepage/>} />
        <Route path="/profile" element={<Profile/>} />
        <Route path="/leaderboard" element={<Leaderboard/>} />
        <Route path="/practice" element={<PracticePage/>} />
        <Route path="/contests" element={<ContestsPage/>} />
        <Route path="/submissions" element={<SubmissionsPage/>} />
        <Route path="/submissions/:id" element={<SubmissionDetailsPage/>} />
        <Route path="/submission/:id" element={<SubmissionDetailsPage/>} />
      </Route>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/problems"/> : <Login/>}></Route>
      <Route path="/signup" element={isAuthenticated ? <Navigate to="/problems"/> : <Signup/>}></Route>
      <Route path="/forgot-password" element={<ForgotPassword/>}></Route>
      <Route path="/reset-password" element={<ResetPassword/>}></Route>
      <Route path="/verify-email" element={<VerifyEmail/>}></Route>
      <Route path="/sso-callback" element={<AuthenticateWithRedirectCallback />}></Route>


      <Route path="/admin" element={
        isAuthenticated && user?.role === "admin" ? (
          <AdminPanel />
        ) : (
          <Navigate to="/" />
        )
      }></Route>
      <Route path="/admin/create" element={
        isAuthenticated && user?.role === "admin"?
        <CreateProblem/> : <Navigate to="/"/>
      }></Route>
      <Route path="/admin/update" element={
        isAuthenticated && user?.role === "admin"?
        <UpdateProblem/> : <Navigate to="/"/>
      }></Route>
      <Route path="/admin/delete" element={
        isAuthenticated && user?.role === "admin"?
        <DeleteProblem/> : <Navigate to="/"/>
      }></Route>


      <Route path="/problem/:id" element={<ProblemPage/>}></Route>
      <Route path="/health" element={
        <div className="min-h-screen flex items-center justify-center font-mono text-sm">
          {JSON.stringify({ status: "ok", service: "kunaicode-frontend" })}
        </div>
      }></Route>
    </Routes>
     
    </>
  )
}

export default App
